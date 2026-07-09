import {
  getCalendarEvents,
  getPendingEntries,
  getAttendanceRecords,
  getUsers,
} from "./storage";
import { User } from "./types";
import {
  calcNetWorkHoursFromTimes,
  resolveEmergencyHours,
  STANDARD_WORK_HOURS,
} from "./emergency-hours";

export interface WorkDetail {
  date: string;
  site: string;
  emergencyHours: number;
  /** 當日有出工但淨工時未滿 8 小時（僅供標示，不影響計薪） */
  isUnderFullDay: boolean;
}

export function findUserByScheduleName(name: string): User | undefined {
  return getUsers().find((u) => u.name === name);
}

function buildDailyHoursMap(
  scheduleEvents: ReturnType<typeof getCalendarEvents>,
  attendance: ReturnType<typeof getAttendanceRecords>
): Map<string, number> {
  const hoursByDate = new Map<string, number>();

  attendance.forEach((r) => {
    if (r.hours > 0) hoursByDate.set(r.date, r.hours);
  });

  // 行事曆起迄時間（已扣午休）優先，避免出勤紀錄毛工時誤算成滿日
  scheduleEvents.forEach((e) => {
    if (e.startTime && e.endTime) {
      hoursByDate.set(
        e.date,
        calcNetWorkHoursFromTimes(e.startTime, e.endTime)
      );
    }
  });

  return hoursByDate;
}

function isWeekday(date: string): boolean {
  const dow = new Date(`${date}T12:00:00`).getDay();
  return dow !== 0 && dow !== 6;
}

function computeDayStats(hoursByDate: Map<string, number>) {
  let fullDays = 0;
  let partialDayCount = 0;
  let weekdayWorkDays = 0;

  hoursByDate.forEach((hours, date) => {
    if (hours <= 0) return;
    if (hours >= STANDARD_WORK_HOURS) {
      fullDays += 1;
    } else {
      partialDayCount += 1;
    }
    if (isWeekday(date)) weekdayWorkDays += 1;
  });

  const workDays = fullDays + partialDayCount;

  return { workDays, fullDays, partialDayCount, weekdayWorkDays };
}

export function getWorkStats(userName: string, year: number, month: number) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const user = getUsers().find((u) => u.name === userName);

  const scheduleEvents = getCalendarEvents().filter(
    (e) =>
      e.type === "personnel" &&
      e.date.startsWith(prefix) &&
      (e.label === userName || (user && e.userId === user.id))
  );

  const attendance = getAttendanceRecords().filter(
    (r) => r.userName === userName && r.date.startsWith(prefix)
  );

  const hoursByDate = buildDailyHoursMap(scheduleEvents, attendance);
  const { workDays, fullDays, partialDayCount, weekdayWorkDays } =
    computeDayStats(hoursByDate);

  const approvedEmergency = getPendingEntries().filter(
    (e) =>
      e.status === "approved" &&
      e.date.startsWith(prefix) &&
      e.personnel === userName
  );

  const emergencyHours = approvedEmergency.reduce((sum, entry) => {
    const pe = scheduleEvents.find((e) => e.date === entry.date);
    const startTime = pe?.startTime ?? entry.startTime;
    const endTime = pe?.endTime ?? entry.endTime;
    const netHours =
      startTime && endTime
        ? calcNetWorkHoursFromTimes(startTime, endTime)
        : 0;
    return sum + resolveEmergencyHours(netHours, entry).hours;
  }, 0);
  const nightMealDays = approvedEmergency.filter((e) => {
    const pe = scheduleEvents.find((ev) => ev.date === e.date);
    const startTime = pe?.startTime ?? e.startTime;
    const endTime = pe?.endTime ?? e.endTime;
    const netHours =
      startTime && endTime
        ? calcNetWorkHoursFromTimes(startTime, endTime)
        : 0;
    return resolveEmergencyHours(netHours, e).hours >= 3;
  }).length;

  return {
    workDays,
    fullDays,
    partialDayCount,
    weekdayWorkDays,
    emergencyHours,
    nightMealDays,
  };
}

export function getWorkDetails(
  userName: string,
  year: number,
  month: number
): WorkDetail[] {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const user = getUsers().find((u) => u.name === userName);
  const allEvents = getCalendarEvents();

  const personnelEvents = allEvents.filter(
    (e) =>
      e.type === "personnel" &&
      e.date.startsWith(prefix) &&
      (e.label === userName || (user && e.userId === user.id))
  );

  const attendance = getAttendanceRecords().filter(
    (r) => r.userName === userName && r.date.startsWith(prefix)
  );
  const hoursByDate = buildDailyHoursMap(personnelEvents, attendance);

  const emergencyMap = new Map<string, number>();
  getPendingEntries()
    .filter(
      (e) =>
        e.status === "approved" &&
        e.personnel === userName &&
        e.date.startsWith(prefix)
    )
    .forEach((e) => {
      const pe = personnelEvents.find((ev) => ev.date === e.date);
      const startTime = pe?.startTime ?? e.startTime;
      const endTime = pe?.endTime ?? e.endTime;
      const netHours =
        startTime && endTime
          ? calcNetWorkHoursFromTimes(startTime, endTime)
          : 0;
      const hours = resolveEmergencyHours(netHours, e).hours;
      emergencyMap.set(e.date, (emergencyMap.get(e.date) || 0) + hours);
    });

  return personnelEvents
    .map((pe) => {
      const loc = allEvents.find(
        (e) =>
          e.type === "location" &&
          e.date === pe.date &&
          e.scheduleGroupId === pe.scheduleGroupId
      );
      const hours = hoursByDate.get(pe.date) ?? 0;
      return {
        date: pe.date,
        site: loc?.label || "—",
        emergencyHours: emergencyMap.get(pe.date) || 0,
        isUnderFullDay: hours > 0 && hours < STANDARD_WORK_HOURS,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getEmployeesWithSchedule(year: number, month: number) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const users = getUsers();
  const events = getCalendarEvents().filter(
    (e) => e.type === "personnel" && e.date.startsWith(prefix)
  );

  const scheduledNames = new Set(events.map((e) => e.label));
  const scheduledUserIds = new Set(
    events.filter((e) => e.userId).map((e) => e.userId!)
  );

  return users.filter(
    (u) => scheduledNames.has(u.name) || scheduledUserIds.has(u.id)
  );
}

export function hasWorkRecord(
  userName: string,
  year: number,
  month: number
): boolean {
  const s = getWorkStats(userName, year, month);
  return s.workDays > 0 || s.emergencyHours > 0;
}

/** 有出工排程或出勤紀錄的使用者（含管理層） */
export function getUsersWithWorkOrSchedule(
  year: number,
  month: number
): User[] {
  const withSchedule = getEmployeesWithSchedule(year, month);
  const withWork = getUsers().filter((u) => hasWorkRecord(u.name, year, month));
  const seen = new Set<string>();
  const combined: User[] = [];
  for (const u of [...withSchedule, ...withWork]) {
    if (!seen.has(u.id)) {
      seen.add(u.id);
      combined.push(u);
    }
  }
  return combined.sort((a, b) => a.name.localeCompare(b.name, "zh-TW"));
}
