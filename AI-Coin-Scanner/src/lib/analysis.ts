import { DENOMINATIONS, type Condition, type Denomination, type DetectedCoin } from "./types";
import { isValidYear } from "./catalog";

/** AI_ANALYSIS_RULES.md 의 판독 기준치 */
export const THRESHOLDS = {
  denomination: 0.9, // 이 미만이면 액면가 확인 요청
  year: 0.85,        // 이 미만이면 가격 확정 보류, 재촬영·수동 입력 요청
  celebrate: 0.92,   // 희귀 동전 발견 효과는 두 신뢰도 모두 이 이상일 때만
  maxCoins: 30,
};

export type CoinState = "ok" | "needs_review" | "retake";

/** 판독 결과를 검증해 가격 조회 가능 여부를 결정한다. */
export function assess(c: DetectedCoin): { state: CoinState; reasons: string[] } {
  const reasons: string[] = [];
  if (c.denomination == null) reasons.push("액면가를 읽지 못했습니다.");
  else if (c.confidence.denomination < THRESHOLDS.denomination) reasons.push("액면가 판독 신뢰도가 낮습니다.");
  if (c.year == null) reasons.push("발행 연도가 보이지 않습니다. 연도가 있는 면을 촬영해 주세요.");
  else if (c.confidence.year < THRESHOLDS.year) reasons.push("발행 연도 판독 신뢰도가 낮습니다.");
  if (c.denomination != null && c.year != null && !isValidYear(c.denomination, c.year))
    reasons.push(`${c.year}년에 발행된 ${c.denomination}원 동전 정보가 DB에 없습니다. 연도를 확인해 주세요.`);
  const unreadable = c.denomination == null || c.year == null;
  return { state: reasons.length === 0 ? "ok" : unreadable ? "retake" : "needs_review", reasons: [...reasons, ...c.issues] };
}

export const canCelebrate = (c: DetectedCoin) =>
  c.confidence.denomination >= THRESHOLDS.celebrate && c.confidence.year >= THRESHOLDS.celebrate;

const clamp01 = (n: unknown) => (typeof n === "number" && isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const CONDS: Condition[] = ["worn", "used", "fine", "unc"];

/** 모델 출력(JSON)을 신뢰하지 않고 형식을 강제한다. 가격 필드는 무시한다. */
export function normalizeDetections(raw: unknown): DetectedCoin[] {
  const arr = Array.isArray((raw as { coins?: unknown })?.coins) ? (raw as { coins: unknown[] }).coins : [];
  return arr.slice(0, THRESHOLDS.maxCoins).map((r, i) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const d = Number(o.denomination);
    const y = Number(o.year);
    const bbox = Array.isArray(o.bbox) && o.bbox.length === 4 && o.bbox.every((n) => typeof n === "number")
      ? (o.bbox.map((n) => clamp01(n)) as [number, number, number, number]) : null;
    return {
      index: i + 1,
      bbox,
      denomination: DENOMINATIONS.includes(d as Denomination) ? (d as Denomination) : null,
      year: Number.isInteger(y) && y >= 1959 && y <= new Date().getFullYear() ? y : null,
      variantHint: o.material === "red_copper" ? "red" : null,
      side: o.side === "obverse" || o.side === "reverse" ? o.side : "unknown",
      condition: CONDS.includes(o.condition as Condition) ? (o.condition as Condition) : null,
      confidence: {
        denomination: clamp01((o.confidence as Record<string, unknown>)?.denomination),
        year: clamp01((o.confidence as Record<string, unknown>)?.year),
      },
      issues: Array.isArray(o.issues) ? o.issues.filter((s): s is string => typeof s === "string").slice(0, 3) : [],
    };
  });
}
