"use client";
import { useState } from "react";
import { DENOMINATIONS, type Condition, type Denomination } from "@/lib/types";
import { findCoins, yearsFor } from "@/lib/catalog";
import { ConditionPicker } from "./ConditionPicker";

export interface EditValue { denomination: Denomination | null; year: number | null; condition: Condition; variant: string | null }

/** UI10 연도 및 상태 수정 */
export function EditSheet({ initial, onSave, onClose }: { initial: EditValue; onSave: (v: EditValue) => void; onClose: () => void }) {
  const [v, setV] = useState<EditValue>(initial);
  const years = v.denomination ? yearsFor(v.denomination) : [];
  const variants = v.denomination && v.year ? findCoins(v.denomination, v.year) : [];
  const set = (p: Partial<EditValue>) => setV((o) => ({ ...o, ...p }));

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={onClose}>
      <div className="mx-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-ivory p-5 pb-[calc(env(safe-area-inset-bottom)+20px)]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-navy/15" />
        <h2 className="text-lg font-bold">액면가 · 연도 · 상태 수정</h2>
        <p className="mt-1 text-sm text-navy/50">AI가 잘못 읽었다면 직접 선택해 주세요.</p>

        <p className="label mt-5 mb-2">액면가</p>
        <div className="grid grid-cols-6 gap-2">
          {DENOMINATIONS.map((d) => (
            <button key={d} className="chip px-0" aria-pressed={v.denomination === d}
              onClick={() => set({ denomination: d, year: v.year && yearsFor(d).includes(v.year) ? v.year : null, variant: null })}>{d}원</button>
          ))}
        </div>

        <p className="label mt-5 mb-2">발행 연도</p>
        <select className="h-12 w-full rounded-xl border border-navy/15 bg-white px-3 text-base" disabled={!v.denomination}
          value={v.year ?? ""} onChange={(e) => set({ year: e.target.value ? Number(e.target.value) : null, variant: null })}>
          <option value="">{v.denomination ? "연도 선택" : "액면가를 먼저 선택하세요"}</option>
          {years.map((y) => <option key={y} value={y}>{y}년</option>)}
        </select>

        {variants.length > 1 && (
          <>
            <p className="label mt-5 mb-2">발행 유형 (색상·재질로 구분)</p>
            <div className="flex flex-wrap gap-2">
              {variants.map((c) => <button key={c.variant} className="chip" aria-pressed={v.variant === c.variant} onClick={() => set({ variant: c.variant })}>{c.variant_name} ({c.material})</button>)}
            </div>
          </>
        )}

        <p className="label mt-5 mb-2">보존 상태</p>
        <ConditionPicker value={v.condition} onChange={(c) => set({ condition: c })} />

        <div className="mt-5 flex gap-2">
          <button className="btn-ghost flex-1" onClick={onClose}>취소</button>
          <button className="btn-primary flex-[2]" disabled={!v.denomination || !v.year || (variants.length > 1 && !v.variant)} onClick={() => onSave(v)}>적용</button>
        </div>
      </div>
    </div>
  );
}
