"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { ConditionPicker } from "@/components/ConditionPicker";
import { ValuationPanel } from "@/components/ValuationPanel";
import { findCoins, yearsFor } from "@/lib/catalog";
import { DENOMINATIONS, type Condition, type Denomination } from "@/lib/types";

/** UI11 직접 시세 조회 */
export function Lookup() {
  const params = useSearchParams();
  const initD = Number(params.get("d")) as Denomination;
  const [d, setD] = useState<Denomination>(DENOMINATIONS.includes(initD) ? initD : 100);
  const years = yearsFor(d);
  const [year, setYear] = useState<number>(Number(params.get("y")) || (d === 100 ? 1970 : years[0]));
  const [cond, setCond] = useState<Condition>("used");
  const [variant, setVariant] = useState<string | null>(null);
  const [shown, setShown] = useState(false);

  const y = years.includes(year) ? year : years[0];
  const variants = findCoins(d, y);
  const coin = variants.length > 1 ? variants.find((c) => c.variant === variant) ?? null : variants[0];

  return (
    <main className="pb-nav">
      <Header title="직접 시세 조회" back={false} />
      <div className="space-y-5 px-4">
        <div>
          <p className="label mb-2">동전 종류</p>
          <div className="grid grid-cols-6 gap-2">
            {DENOMINATIONS.map((x) => <button key={x} className="chip px-0" aria-pressed={d === x} onClick={() => { setD(x); setShown(false); setVariant(null); }}>{x}원</button>)}
          </div>
        </div>
        <div>
          <p className="label mb-2">발행 연도</p>
          <select className="h-12 w-full rounded-xl border border-navy/15 bg-white px-3 text-base" value={y} onChange={(e) => { setYear(Number(e.target.value)); setShown(false); setVariant(null); }}>
            {years.map((yy) => <option key={yy} value={yy}>{yy}년</option>)}
          </select>
        </div>
        {variants.length > 1 && (
          <div>
            <p className="label mb-2">발행 유형</p>
            <div className="flex flex-wrap gap-2">{variants.map((c) => <button key={c.variant} className="chip" aria-pressed={variant === c.variant} onClick={() => setVariant(c.variant)}>{c.variant_name} ({c.material})</button>)}</div>
          </div>
        )}
        <div>
          <p className="label mb-2">보존 상태</p>
          <ConditionPicker value={cond} onChange={(c) => { setCond(c); }} />
        </div>
        <button className="btn-primary h-14 w-full text-lg" disabled={!coin} onClick={() => setShown(true)}>선택한 동전 시세 조사</button>
        {shown && coin && <ValuationPanel key={`${coin.coin_id}-${cond}`} coin={coin} condition={cond} />}
      </div>
    </main>
  );
}
