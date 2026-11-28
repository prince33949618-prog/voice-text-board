"use client";
import { CONDITIONS, type Condition } from "@/lib/types";
import { CONDITION_DESC, CONDITION_LABEL } from "@/lib/labels";

export function ConditionPicker({ value, onChange }: { value: Condition; onChange: (c: Condition) => void }) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label="보존 상태">
      {CONDITIONS.map((c, i) => (
        <button key={c} role="radio" aria-checked={value === c} onClick={() => onChange(c)}
          className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${value === c ? "border-navy bg-navy text-white" : "border-navy/10 bg-white"}`}>
          <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${value === c ? "bg-gold text-navy" : "bg-navy/5"}`}>{i + 1}</span>
          <span>
            <span className="block font-semibold">{CONDITION_LABEL[c]}</span>
            <span className={`block text-xs ${value === c ? "text-white/70" : "text-navy/50"}`}>{CONDITION_DESC[c]}</span>
          </span>
        </button>
      ))}
      <p className="text-[11px] text-navy/40">일반 사용자를 위한 자체 외관 분류이며 공식 화폐 감정 등급과 다릅니다.</p>
    </div>
  );
}
