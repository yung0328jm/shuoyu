"use client";

import { useEffect, useState } from "react";

type Op = "+" | "-" | "×" | "÷";

interface AmountCalculatorModalProps {
  open: boolean;
  initialValue?: string;
  onClose: () => void;
  onConfirm: (value: number) => void;
}

function applyOp(a: number, b: number, op: Op): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "×":
      return a * b;
    case "÷":
      return b === 0 ? 0 : a / b;
  }
}

function formatDisplay(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return String(Math.round(n * 100) / 100);
}

const opClass = "text-[#f0c040]";
const btnClass =
  "rounded-lg border border-[#2a3548] bg-[#0d1117] py-3 text-lg font-medium text-white transition-colors hover:bg-[#1a2234]";

export function AmountCalculatorModal({
  open,
  initialValue = "",
  onClose,
  onConfirm,
}: AmountCalculatorModalProps) {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Op | null>(null);
  const [freshOperand, setFreshOperand] = useState(true);

  useEffect(() => {
    if (!open) return;
    const parsed = Number(initialValue);
    if (initialValue && Number.isFinite(parsed) && parsed > 0) {
      setDisplay(formatDisplay(parsed));
    } else {
      setDisplay("0");
    }
    setStored(null);
    setPendingOp(null);
    setFreshOperand(true);
  }, [open, initialValue]);

  if (!open) return null;

  const current = () => Number(display) || 0;

  const inputDigit = (digit: string) => {
    if (freshOperand) {
      setDisplay(digit === "." ? "0." : digit);
      setFreshOperand(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    setDisplay(display === "0" && digit !== "." ? digit : display + digit);
  };

  const clearAll = () => {
    setDisplay("0");
    setStored(null);
    setPendingOp(null);
    setFreshOperand(true);
  };

  const backspace = () => {
    if (freshOperand) return;
    if (display.length <= 1) {
      setDisplay("0");
      setFreshOperand(true);
      return;
    }
    setDisplay(display.slice(0, -1));
  };

  const chooseOp = (op: Op) => {
    const value = current();
    if (stored !== null && pendingOp && !freshOperand) {
      const result = applyOp(stored, value, pendingOp);
      setStored(result);
      setDisplay(formatDisplay(result));
    } else {
      setStored(value);
    }
    setPendingOp(op);
    setFreshOperand(true);
  };

  const equals = () => {
    if (stored === null || !pendingOp) return;
    const result = applyOp(stored, current(), pendingOp);
    setDisplay(formatDisplay(result));
    setStored(null);
    setPendingOp(null);
    setFreshOperand(true);
  };

  const handleConfirm = () => {
    let value = current();
    if (stored !== null && pendingOp && !freshOperand) {
      value = applyOp(stored, value, pendingOp);
    }
    if (value > 0) onConfirm(value);
    else onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-xl border border-[#2a3548] bg-[#111827] p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 text-center text-sm font-medium text-[#f0c040]">
          金額計算機
        </h3>

        <div className="mb-3 rounded-lg border border-[#2a3548] bg-[#0d1117] px-4 py-3 text-right">
          {pendingOp && stored !== null && (
            <p className="text-[10px] text-[#5a6578]">
              {formatDisplay(stored)} {pendingOp}
            </p>
          )}
          <p className="truncate text-2xl font-bold text-white">{display}</p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <button type="button" onClick={clearAll} className={`${btnClass} text-red-400`}>C</button>
          <button type="button" onClick={backspace} className={btnClass}>⌫</button>
          <button type="button" onClick={() => chooseOp("÷")} className={`${btnClass} ${opClass}`}>÷</button>
          <button type="button" onClick={() => chooseOp("×")} className={`${btnClass} ${opClass}`}>×</button>

          <button type="button" onClick={() => inputDigit("7")} className={btnClass}>7</button>
          <button type="button" onClick={() => inputDigit("8")} className={btnClass}>8</button>
          <button type="button" onClick={() => inputDigit("9")} className={btnClass}>9</button>
          <button type="button" onClick={() => chooseOp("-")} className={`${btnClass} ${opClass}`}>-</button>

          <button type="button" onClick={() => inputDigit("4")} className={btnClass}>4</button>
          <button type="button" onClick={() => inputDigit("5")} className={btnClass}>5</button>
          <button type="button" onClick={() => inputDigit("6")} className={btnClass}>6</button>
          <button type="button" onClick={() => chooseOp("+")} className={`${btnClass} ${opClass}`}>+</button>

          <button type="button" onClick={() => inputDigit("1")} className={btnClass}>1</button>
          <button type="button" onClick={() => inputDigit("2")} className={btnClass}>2</button>
          <button type="button" onClick={() => inputDigit("3")} className={btnClass}>3</button>
          <button type="button" onClick={equals} className={`${btnClass} row-span-2 bg-[#f0c040]/20 ${opClass}`}>=</button>

          <button type="button" onClick={() => inputDigit("0")} className={`${btnClass} col-span-2`}>0</button>
          <button type="button" onClick={() => inputDigit(".")} className={btnClass}>.</button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded border border-[#2a3548] py-2.5 text-sm text-[#8b95a5] hover:text-white"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 rounded bg-[#f0c040] py-2.5 text-sm font-medium text-[#1a1a1a] hover:bg-[#e0b030]"
          >
            套用金額
          </button>
        </div>
      </div>
    </div>
  );
}
