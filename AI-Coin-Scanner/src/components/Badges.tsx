import { RARITY_LABEL, RARITY_TONE } from "@/lib/labels";
import type { Rarity } from "@/lib/types";

export function RarityBadge({ level, candidate }: { level: Rarity; candidate?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${RARITY_TONE[level]}`}>
      {level} · {RARITY_LABEL[level]}{candidate ? " 후보" : ""}
    </span>
  );
}

export function DemoTag({ className = "" }: { className?: string }) {
  return <span className={`rounded-md bg-danger/10 px-2 py-0.5 text-[11px] font-bold text-danger ${className}`}>가상 데이터 · 검증 전</span>;
}

export function Unverified() {
  return <span className="rounded-md bg-navy/5 px-2 py-0.5 text-[11px] font-medium text-navy/60">검증 전 정보</span>;
}
