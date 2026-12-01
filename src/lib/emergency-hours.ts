import { PendingEntry } from "./types";
import { getPendingEntries, savePendingEntries } from "./storage";

export const STANDARD_WORK_HOURS = 8;
export const LUNCH_BREAK_HOURS = 1;
/** 毛工時超過此值才扣午休 */
export const LUNCH_DEDUCT_THRESHOLD = 4;

export interface EmergencyHoursResult {
  hours: number;
  exactHours: number;
  partialHourRounded: boolean;
  status: PendingEntry["status"] | null;
}

/** 計算起迄工時；若結束時間 ≤ 開始時間，視為跨日（加班到隔天凌晨） */
export function calcHoursFromTimes(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  return Math.max(0, Math.round((mins / 60) * 10) / 10);
}

/** 結束時間是否跨日（例如 08:00–01:00） */
export function isOvernightShift(start: string, end: string): boolean {
  if (!start || !end || end === "—") return false;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em <= sh * 60 + sm;
}

/** 顯示離廠時間；跨日則標示「次日」 */
export function formatEndTimeLabel(start: string, end: string): string {
  if (!end || end === "—") return end || "—";
  if (isOvernightShift(start, end)) return `次日 ${end}`;
  return end;
}

/** 扣除午休 1 小時後的淨工時 */
export function calcNetWorkHours(grossHours: number): number {
  if (grossHours > LUNCH_DEDUCT_THRESHOLD) {
    return Math.max(
      0,
      Math.round((grossHours - LUNCH_BREAK_HOURS) * 10) / 10
    );
  }
  return grossHours;
}

export function calcNetWorkHoursFromTimes(start: string, end: string): number {
  return calcNetWorkHours(calcHoursFromTimes(start, end));
}

/** 超過 8 小時的部分 = 緊急追加時數（精確值，未進位） */
export function calcEmergencyHours(netHours: number): number {
  if (netHours <= STANDARD_WORK_HOURS) return 0;
  return Math.round((netHours - STANDARD_WORK_HOURS) * 10) / 10;
}

/** 緊急時數進位：滿整小時保留，未滿整小時以 0.5 計 */
export function roundEmergencyHours(exactHours: number): number {
  if (exactHours <= 0) return 0;
  const full = Math.floor(exactHours + 1e-9);
  const remainder = exactHours - full;
  if (remainder < 0.05) return full;
  return full + 0.5;
}

export function hasPartialHourRemainder(exactHours: number): boolean {
  if (exactHours <= 0) return false;
  const remainder = exactHours - Math.floor(exactHours + 1e-9);
  return remainder >= 0.05;
}

export function buildEmergencyHoursResult(
  exactHours: number,
  status: PendingEntry["status"] | null
): EmergencyHoursResult {
  const rounded = roundEmergencyHours(exactHours);
  return {
    hours: rounded,
    exactHours,
    partialHourRounded: hasPartialHourRemainder(exactHours),
    status,
  };
}

export function syncAutoEmergencyEntry(params: {
  date: string;
  personnel: string;
  startTime: string;
  endTime: string;
  applicant: string;
  totalHours?: number;
}): void {
  const netHours =
    params.totalHours ??
    calcNetWorkHoursFromTimes(params.startTime, params.endTime);
  const exactHours = calcEmergencyHours(netHours);
  const roundedHours = roundEmergencyHours(exactHours);
  const all = getPendingEntries();
  const autoIdx = all.findIndex(
    (e) =>
      e.id.startsWith("auto-em-") &&
      e.date === params.date &&
      e.personnel === params.personnel
  );
  const manualIdx = all.findIndex(
    (e) =>
      !e.id.startsWith("auto-em-") &&
      e.date === params.date &&
      e.personnel === params.personnel
  );

  if (exactHours <= 0) {
    if (autoIdx >= 0) {
      savePendingEntries(all.filter((_, i) => i !== autoIdx));
    }
    return;
  }

  if (manualIdx >= 0) return;

  const existing = autoIdx >= 0 ? all[autoIdx] : null;
  const preserveAdminEdit = existing?.hoursAdjustedByAdmin === true;

  const entry: PendingEntry = {
    id: existing?.id ?? `auto-em-${Date.now()}`,
    date: params.date,
    startTime: params.startTime,
    endTime: params.endTime,
    hours: preserveAdminEdit ? existing!.hours : roundedHours,
    exactHours,
    partialHourRounded: preserveAdminEdit
      ? existing!.partialHourRounded
      : hasPartialHourRemainder(exactHours),
    hoursAdjustedByAdmin: preserveAdminEdit,
    applicant: params.applicant,
    personnel: params.personnel,
    status: existing?.status ?? "pending",
  };

  if (autoIdx >= 0) {
    savePendingEntries(all.map((e, i) => (i === autoIdx ? entry : e)));
  } else {
    savePendingEntries([entry, ...all]);
  }
}

export function resolveEmergencyHours(
  netWorkHours: number,
  pending?: PendingEntry | null
): EmergencyHoursResult {
  const exactHours = calcEmergencyHours(netWorkHours);

  if (pending) {
    if (pending.status === "rejected") {
      return buildEmergencyHoursResult(0, "rejected");
    }
    if (pending.hoursAdjustedByAdmin) {
      return {
        hours: pending.hours,
        exactHours: pending.exactHours ?? exactHours,
        partialHourRounded: pending.partialHourRounded ?? false,
        status: pending.status,
      };
    }
    if (pending.id.startsWith("auto-em-")) {
      const result = buildEmergencyHoursResult(exactHours, pending.status);
      if (result.hours <= 0) {
        return { ...result, hours: 0 };
      }
      return result;
    }
    return {
      hours: pending.hours,
      exactHours: pending.exactHours ?? exactHours,
      partialHourRounded: pending.partialHourRounded ?? false,
      status: pending.status,
    };
  }

  const result = buildEmergencyHoursResult(
    exactHours,
    exactHours > 0 ? "pending" : null
  );
  return result;
}

export function updateEmergencyEntryHours(id: string, hours: number): boolean {
  const all = getPendingEntries();
  const idx = all.findIndex((e) => e.id === id);
  if (idx === -1) return false;
  const val = Math.max(0, Math.round(hours * 10) / 10);
  all[idx] = {
    ...all[idx],
    hours: val,
    hoursAdjustedByAdmin: true,
    partialHourRounded: false,
  };
  savePendingEntries(all);
  return true;
}

export function updateEmergencyEntryStatus(
  id: string,
  status: "approved" | "rejected"
): boolean {
  const all = getPendingEntries();
  const idx = all.findIndex((e) => e.id === id);
  if (idx === -1) return false;
  all[idx] = { ...all[idx], status };
  savePendingEntries(all);
  return true;
}

export function findEmergencyEntry(
  date: string,
  personnel: string
): PendingEntry | undefined {
  return getPendingEntries().find(
    (e) => e.date === date && e.personnel === personnel
  );
}
