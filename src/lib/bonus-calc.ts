export const BONUS_MILESTONE_DAYS = 28;
export const BONUS_MILESTONE_AMOUNT = 5000;
export const WEEKDAY_OVERTIME_THRESHOLD = 24;
export const OVERTIME_BONUS_RATE_24 = 100;
export const OVERTIME_BONUS_RATE_28 = 150;

export interface BonusInput {
  workDays: number;
  weekdayWorkDays: number;
  emergencyHours: number;
}

export interface BonusStatus {
  workDays: number;
  weekdayWorkDays: number;
  emergencyHours: number;
  milestoneTarget: number;
  milestoneProgress: number;
  milestoneAchieved: boolean;
  milestoneBonus: number;
  overtimeRate: number;
  overtimeBonus: number;
  totalBonus: number;
}

export function calculateBonusStatus(input: BonusInput): BonusStatus {
  const { workDays, weekdayWorkDays, emergencyHours } = input;
  const milestoneAchieved = workDays >= BONUS_MILESTONE_DAYS;
  const milestoneBonus = milestoneAchieved ? BONUS_MILESTONE_AMOUNT : 0;
  const milestoneProgress = Math.min(
    100,
    (workDays / BONUS_MILESTONE_DAYS) * 100
  );

  let overtimeRate = 0;
  if (workDays >= BONUS_MILESTONE_DAYS) {
    overtimeRate = OVERTIME_BONUS_RATE_28;
  } else if (weekdayWorkDays >= WEEKDAY_OVERTIME_THRESHOLD) {
    overtimeRate = OVERTIME_BONUS_RATE_24;
  }

  const overtimeBonus = emergencyHours * overtimeRate;
  const totalBonus = milestoneBonus + overtimeBonus;

  return {
    workDays,
    weekdayWorkDays,
    emergencyHours,
    milestoneTarget: BONUS_MILESTONE_DAYS,
    milestoneProgress,
    milestoneAchieved,
    milestoneBonus,
    overtimeRate,
    overtimeBonus,
    totalBonus,
  };
}

export function formatBonusMoney(n: number) {
  return n.toLocaleString("zh-TW", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatBonusDetail(bonus: BonusStatus): string {
  const parts: string[] = [];
  if (bonus.milestoneBonus > 0) {
    parts.push(`滿28天 $${formatBonusMoney(bonus.milestoneBonus)}`);
  }
  if (bonus.overtimeBonus > 0) {
    parts.push(
      `加班 ${bonus.emergencyHours}h × $${formatBonusMoney(bonus.overtimeRate)}`
    );
  }
  return parts.join(" + ") || "依獎金制度自動計算";
}
