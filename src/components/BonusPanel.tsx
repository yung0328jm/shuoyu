"use client";

import { useCallback, useEffect, useState } from "react";
import { User } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { getUsers } from "@/lib/storage";
import {
  getUsersWithWorkOrSchedule,
  hasWorkRecord,
  getWorkStats,
} from "@/lib/remuneration-stats";
import {
  calculateBonusStatus,
  formatBonusMoney,
  BONUS_MILESTONE_DAYS,
  WEEKDAY_OVERTIME_THRESHOLD,
  BonusStatus,
} from "@/lib/bonus-calc";
import {
  getBonusRules,
  saveBonusRules,
  DEFAULT_BONUS_RULES,
} from "@/lib/bonus-settings";
import { useDataSyncVersion } from "@/hooks/useDataSyncVersion";
import { formatMonthYear } from "@/lib/utils";

const textareaClass =
  "w-full rounded border border-[#2a3548] bg-[#0d1117] px-3 py-2 text-sm text-[#c8cdd5] focus:border-[#34d399] focus:outline-none";

export function BonusPanel() {
  const { user } = useAuth();
  const today = new Date();
  const isAdmin = user?.role === "admin";

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [employees, setEmployees] = useState<User[]>([]);
  const [rulesText, setRulesText] = useState(DEFAULT_BONUS_RULES.description);
  const [editingRules, setEditingRules] = useState(false);
  const [draftRules, setDraftRules] = useState(DEFAULT_BONUS_RULES.description);

  const syncVersion = useDataSyncVersion();

  const refresh = useCallback(() => {
    const rules = getBonusRules();
    setRulesText(rules.description);

    if (isAdmin) {
      setEmployees(getUsersWithWorkOrSchedule(year, month));
    } else if (user) {
      const self = getUsers().find((e) => e.id === user.id);
      if (self && hasWorkRecord(self.name, year, month)) {
        setEmployees([self]);
      } else {
        setEmployees([]);
      }
    } else {
      setEmployees([]);
    }
  }, [user, isAdmin, syncVersion, year, month]);

  useEffect(() => {
    refresh();
  }, [refresh, year, month]);

  const prevMonth = () => {
    if (month === 0) {
      setYear(year - 1);
      setMonth(11);
    } else {
      setMonth(month - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setYear(year + 1);
      setMonth(0);
    } else {
      setMonth(month + 1);
    }
  };

  const handleSaveRules = () => {
    saveBonusRules({ description: draftRules });
    setRulesText(draftRules);
    setEditingRules(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded border border-[#2a3548] bg-[#111827] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-medium text-[#f0c040]">獎金制度說明</h2>
          {isAdmin && !editingRules && (
            <button
              onClick={() => {
                setDraftRules(rulesText);
                setEditingRules(true);
              }}
              className="rounded border border-[#2a3548] px-2 py-0.5 text-xs text-[#8b95a5] hover:text-white"
            >
              編輯
            </button>
          )}
        </div>
        {editingRules ? (
          <div className="space-y-3">
            <textarea
              className={`${textareaClass} min-h-[140px]`}
              value={draftRules}
              onChange={(e) => setDraftRules(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveRules}
                className="rounded bg-[#34d399] px-3 py-1.5 text-xs font-medium text-[#0a0e17]"
              >
                儲存
              </button>
              <button
                onClick={() => setEditingRules(false)}
                className="rounded border border-[#2a3548] px-3 py-1.5 text-xs text-[#8b95a5]"
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed text-[#c8cdd5]">
            {rulesText}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-[#8b95a5]">
          {isAdmin ? "管理員可查看所有員工獎金狀態" : "以下為您的獎金累積進度"}
        </p>
        <div className="flex items-center gap-4">
          <button
            onClick={prevMonth}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#2a3548] text-[#c8cdd5] hover:bg-[#1a2234]"
          >
            ‹
          </button>
          <span className="text-sm font-medium text-[#f0c040]">
            {formatMonthYear(year, month)}
          </span>
          <button
            onClick={nextMonth}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#2a3548] text-[#c8cdd5] hover:bg-[#1a2234]"
          >
            ›
          </button>
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="rounded border border-[#2a3548] bg-[#111827] px-6 py-16 text-center">
          <p className="text-[#8b95a5]">尚無可顯示的獎金資料</p>
        </div>
      ) : (
        <div className="space-y-4">
          {employees.map((emp) => {
            const stats = getWorkStats(emp.name, year, month);
            const bonus = calculateBonusStatus({
              workDays: stats.workDays,
              weekdayWorkDays: stats.weekdayWorkDays,
              emergencyHours: stats.emergencyHours,
            });
            return (
              <BonusCard
                key={emp.id}
                employee={emp}
                bonus={bonus}
                showName={isAdmin}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function BonusCard({
  employee,
  bonus,
  showName,
}: {
  employee: User;
  bonus: BonusStatus;
  showName: boolean;
}) {
  return (
    <div className="rounded border border-[#2a3548] bg-[#111827] p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          {showName && (
            <h3 className="text-lg font-bold text-white">{employee.name}</h3>
          )}
          {!showName && (
            <h3 className="text-lg font-bold text-white">我的獎金狀態</h3>
          )}
        </div>
        <p className="text-2xl font-bold text-[#34d399]">
          ${formatBonusMoney(bonus.totalBonus)}
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <MiniStat label="出工天" value={`${bonus.workDays} 天`} />
        <MiniStat label="平日出工" value={`${bonus.weekdayWorkDays} 天`} />
        <MiniStat label="加班時數" value={`${bonus.emergencyHours} 小時`} />
      </div>

      <div className="space-y-4">
        <MilestoneBlock bonus={bonus} />
        <OvertimeBonusBlock bonus={bonus} />
      </div>

      <div className="mt-4 flex justify-between border-t border-[#2a3548] pt-3 text-sm">
        <span className="font-medium text-[#34d399]">獎金合計</span>
        <span className="font-bold text-[#34d399]">
          ${formatBonusMoney(bonus.totalBonus)}
        </span>
      </div>
    </div>
  );
}

function MilestoneBlock({ bonus }: { bonus: BonusStatus }) {
  return (
    <div className="rounded border border-[#2a3548] bg-[#0d1117] p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-[#c8cdd5]">
          出工滿 {BONUS_MILESTONE_DAYS} 天獎金
        </span>
        {bonus.milestoneAchieved ? (
          <span className="rounded bg-[#34d399]/20 px-2 py-0.5 text-xs font-medium text-[#34d399]">
            已達成 $5,000
          </span>
        ) : (
          <span className="text-xs text-[#8b95a5]">
            ${formatBonusMoney(bonus.milestoneBonus)}
          </span>
        )}
      </div>
      <div className="mb-1 flex justify-between text-xs text-[#8b95a5]">
        <span>
          {bonus.workDays} / {bonus.milestoneTarget} 天
        </span>
        <span>{Math.round(bonus.milestoneProgress)}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#1a2234]">
        <div
          className={`h-full rounded-full transition-all ${
            bonus.milestoneAchieved ? "bg-[#34d399]" : "bg-[#f0c040]"
          }`}
          style={{ width: `${bonus.milestoneProgress}%` }}
        />
      </div>
    </div>
  );
}

function OvertimeBonusBlock({ bonus }: { bonus: BonusStatus }) {
  const weekdayReady = bonus.weekdayWorkDays >= WEEKDAY_OVERTIME_THRESHOLD;
  const rateLabel =
    bonus.overtimeRate === 150
      ? "滿 28 天 × $150"
      : bonus.overtimeRate === 100
        ? "平日滿 24 天 × $100"
        : "未達門檻";

  return (
    <div className="rounded border border-[#2a3548] bg-[#0d1117] p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm text-[#c8cdd5]">加班時數獎金</span>
        <span className="text-sm font-medium text-white">
          ${formatBonusMoney(bonus.overtimeBonus)}
        </span>
      </div>
      <p className="mb-2 text-xs text-[#8b95a5]">
        {bonus.emergencyHours} 小時 × ${bonus.overtimeRate}（{rateLabel}）
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <ThresholdHint
          label={`平日出工 ${WEEKDAY_OVERTIME_THRESHOLD} 天`}
          current={bonus.weekdayWorkDays}
          target={WEEKDAY_OVERTIME_THRESHOLD}
          active={weekdayReady && bonus.overtimeRate < 150}
        />
        <ThresholdHint
          label={`出工 ${BONUS_MILESTONE_DAYS} 天`}
          current={bonus.workDays}
          target={BONUS_MILESTONE_DAYS}
          active={bonus.overtimeRate === 150}
        />
      </div>
    </div>
  );
}

function ThresholdHint({
  label,
  current,
  target,
  active,
}: {
  label: string;
  current: number;
  target: number;
  active: boolean;
}) {
  const progress = Math.min(100, (current / target) * 100);
  return (
    <div
      className={`rounded border px-2 py-1.5 ${
        active
          ? "border-[#34d399]/40 bg-[#34d399]/10"
          : "border-[#2a3548] bg-[#111827]"
      }`}
    >
      <p className="text-[10px] text-[#8b95a5]">{label}</p>
      <p className="text-xs text-[#c8cdd5]">
        {current} / {target} 天
        {active && <span className="ml-1 text-[#34d399]">✓</span>}
      </p>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#1a2234]">
        <div
          className={`h-full rounded-full ${active ? "bg-[#34d399]" : "bg-[#5a6578]"}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#2a3548] bg-[#0d1117] px-3 py-2 text-center">
      <p className="text-[10px] text-[#8b95a5]">{label}</p>
      <p className="text-sm font-bold text-white">{value}</p>
    </div>
  );
}
