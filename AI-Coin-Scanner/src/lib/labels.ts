import type { Condition, Rarity, Dealer } from "./types";

export const CONDITION_LABEL: Record<Condition, string> = {
  worn: "마모가 심한 동전",
  used: "일반 사용 동전",
  fine: "보존 상태가 양호한 동전",
  unc: "미사용 추정 동전",
};
export const CONDITION_SHORT: Record<Condition, string> = { worn: "마모 심함", used: "일반 사용품", fine: "양호한 사용품", unc: "미사용 추정품" };
export const CONDITION_DESC: Record<Condition, string> = {
  worn: "글자 마모, 부식, 긁힘, 심한 변색 등이 있는 동전",
  used: "일상적인 사용 흔적이 있고 연도와 문양을 확인할 수 있는 동전",
  fine: "마모가 적고 문양이 비교적 선명한 동전",
  unc: "유통 흔적이 거의 없는 것으로 추정되는 동전. 전문 확인 필요",
};

export const RARITY_LABEL: Record<Rarity, string> = { S: "매우 희귀", A: "희귀", B: "수집 가치 있음", C: "관심 동전", D: "일반 동전" };
export const RARITY_DESC: Record<Rarity, string> = {
  S: "전문 감정 및 고가 거래 검토 대상",
  A: "수집 가치가 높은 동전",
  B: "액면가 이상의 거래 사례가 있는 동전",
  C: "보존 상태에 따라 가치가 달라지는 동전",
  D: "통상 액면가 중심의 동전",
};
/** 배지 색 (PRD 6-F) */
export const RARITY_TONE: Record<Rarity, string> = {
  S: "bg-gold text-navy ring-2 ring-gold/50 shadow-[0_0_18px_rgba(212,175,55,.55)]",
  A: "bg-gold text-navy",
  B: "bg-emerald text-white",
  C: "bg-sky-600 text-white",
  D: "bg-slate-300 text-slate-800",
};

export const DEALER_TYPE_LABEL: Record<Dealer["type"], string> = {
  bank: "은행 교환",
  dealer: "전문 매입업체",
  auction: "전문 경매",
  collector: "개인 수집가 거래",
  marketplace: "중고 거래 플랫폼",
};

export const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
export const coinTitle = (c: { year: number; denomination: number; variant?: string; variant_name?: string }) =>
  `${c.year}년 ${c.denomination}원${c.variant === "red" ? " (적동)" : c.variant === "brass" && c.denomination === 10 && c.year === 1970 ? " (황동)" : ""}`;
