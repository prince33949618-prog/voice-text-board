import type { Coin, Condition, DealerOffer, Listing, Transaction, Valuation } from "./types";

/**
 * 예상 판매가 산정 (PRD 5-5)
 *  1. 동일 coin_id(액면가·연도·발행 유형) 의 데이터만 사용
 *  2. 보존 상태가 같은 거래 사례만 추출
 *  3. 실제 거래 완료가(transactions) 만 가격 범위에 사용. 호가·매입가는 별도 표시
 *  4. 검증되지 않은 거래 제외 (데모 모드에서는 is_demo 데이터 허용 + 가상 표시)
 *  5. 이상 가격 제외 (중앙값 기준 MAD)
 *  6. 표본이 부족하면 가격 산정 보류
 * AI 판독 결과나 희귀도만으로 가격 배율을 적용하지 않는다.
 */
export const MIN_SAMPLES = 3;

export interface ValuationOptions {
  demo: boolean;
  transactions: Transaction[];
  listings: Listing[];
  offers: DealerOffer[];
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const quantile = (sorted: number[], q: number) => {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo));
};
const roundNice = (n: number) => (n >= 10000 ? Math.round(n / 1000) * 1000 : n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10);

/** 중앙값 절대편차(MAD) 기반 이상치 제거. 표본이 적을 때도 안정적. */
export function removeOutliers(prices: number[]): { kept: number[]; excluded: number[] } {
  if (prices.length < 4) return { kept: prices, excluded: [] };
  const med = median(prices)!;
  const mad = median(prices.map((p) => Math.abs(p - med)))! || med * 0.1;
  const limit = 3.5 * 1.4826 * mad;
  const kept: number[] = [], excluded: number[] = [];
  for (const p of prices) (Math.abs(p - med) <= limit ? kept : excluded).push(p);
  return { kept, excluded };
}

export function estimate(coin: Coin | null, condition: Condition, opt: ValuationOptions): Valuation {
  if (!coin) return { status: "unknown_coin", reason: "동전 DB에서 해당 액면가·연도를 찾을 수 없습니다." };

  const usable = (r: { verified: boolean; is_demo: boolean }) => (opt.demo ? r.verified || r.is_demo : r.verified && !r.is_demo);
  const tx = opt.transactions.filter((t) => t.coin_id === coin.coin_id && t.condition === condition && usable(t));
  const ls = opt.listings.filter((l) => l.coin_id === coin.coin_id && l.condition === condition && usable(l));
  const of = opt.offers.filter((o) => o.coin_id === coin.coin_id && o.condition === condition && o.verified);
  const isDemo = [...tx, ...ls].some((r) => r.is_demo);
  const listingSummary = { count: ls.length, median: median(ls.map((l) => l.asking_price_krw)) };

  if (coin.rarity_level === "D" && tx.length === 0) {
    return {
      status: "face_value", coin_id: coin.coin_id, condition, faceValue: coin.denomination,
      note: condition === "unc"
        ? "일반 연도의 동전입니다. 미사용 상태라면 액면가 이상의 거래가 있을 수 있으나 확인된 거래 사례가 없습니다."
        : "일반 연도의 동전으로 통상 액면가 중심으로 거래됩니다.",
    };
  }

  const { kept, excluded } = removeOutliers(tx.map((t) => t.price_krw));
  if (kept.length < MIN_SAMPLES) {
    return {
      status: "insufficient_data", coin_id: coin.coin_id, condition, sampleCount: kept.length, isDemo,
      listings: listingSummary,
      reason: `같은 보존 상태의 실제 거래 사례가 ${kept.length}건으로 기준(${MIN_SAMPLES}건)에 미달해 가격을 확정하지 않습니다.`,
    };
  }

  const sorted = [...kept].sort((a, b) => a - b);
  const low = roundNice(quantile(sorted, 0.25));
  const high = roundNice(quantile(sorted, 0.75));
  const med = roundNice(median(sorted)!);
  const keptTx = tx.filter((t) => kept.includes(t.price_krw));
  const latestSoldAt = keptTx.map((t) => t.sold_at).sort().at(-1)!;
  const confidence = kept.length >= 10 ? "high" : kept.length >= 5 ? "medium" : "low";

  return {
    status: "estimated", coin_id: coin.coin_id, condition,
    low, median: med, high, sampleCount: kept.length, excludedCount: excluded.length, latestSoldAt, confidence,
    multiplierLow: Math.max(1, Math.round(low / coin.denomination)),
    multiplierHigh: Math.max(1, Math.round(high / coin.denomination)),
    isDemo, listings: listingSummary,
    offers: { count: of.length, median: median(of.map((o) => o.offer_krw)) },
  };
}
