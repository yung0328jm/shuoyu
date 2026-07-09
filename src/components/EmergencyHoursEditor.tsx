"use client";

import { useState } from "react";
import { updateEmergencyEntryHours } from "@/lib/emergency-hours";

export function EmergencyHoursHint({
  exactHours,
  hours,
  partialHourRounded,
}: {
  exactHours: number;
  hours: number;
  partialHourRounded: boolean;
}) {
  if (hours <= 0) return null;

  if (partialHourRounded) {
    return (
      <p className="mt-1 text-[10px] text-yellow-400">
        系統計算 {exactHours} 小時，未滿整小時暫以 {hours} 小時計，請管理員確認
      </p>
    );
  }

  if (Math.abs(exactHours - hours) > 0.01) {
    return (
      <p className="mt-1 text-[10px] text-[#5a6578]">
        原精算 {exactHours} 小時 → 進位 {hours} 小時
      </p>
    );
  }

  return null;
}

export function EmergencyHoursEditor({
  entryId,
  hours,
  exactHours,
  partialHourRounded,
  onSaved,
}: {
  entryId: string;
  hours: number;
  exactHours: number;
  partialHourRounded: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState(String(hours));

  const handleSave = () => {
    const val = Number(input);
    if (!Number.isFinite(val) || val < 0) return;
    updateEmergencyEntryHours(entryId, val);
    setEditing(false);
    onSaved();
  };

  if (!editing) {
    return (
      <div>
        <EmergencyHoursHint
          exactHours={exactHours}
          hours={hours}
          partialHourRounded={partialHourRounded}
        />
        <button
          type="button"
          onClick={() => {
            setInput(String(hours));
            setEditing(true);
          }}
          className="mt-1 rounded border border-[#2a3548] px-2 py-0.5 text-[10px] text-[#8b95a5] hover:text-white"
        >
          修正時數
        </button>
      </div>
    );
  }

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      <input
        type="number"
        step="0.5"
        min="0"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="w-16 rounded border border-[#2a3548] bg-[#0d1117] px-2 py-0.5 text-xs text-white"
      />
      <span className="text-[10px] text-[#8b95a5]">小時</span>
      <button
        type="button"
        onClick={handleSave}
        className="rounded bg-[#f0c040] px-2 py-0.5 text-[10px] font-medium text-[#1a1a1a]"
      >
        儲存
      </button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        className="rounded border border-[#2a3548] px-2 py-0.5 text-[10px] text-[#8b95a5]"
      >
        取消
      </button>
    </div>
  );
}
