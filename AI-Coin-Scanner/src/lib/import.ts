import { coins } from "./catalog";
import { CONDITIONS } from "./types";
import { removeOutliers } from "./valuation";

const CHANNELS = ["auction", "collector", "marketplace", "dealer", "bank"];

export function validateTransactions(rows: Record<string, unknown>[]) {
  const ids = new Set(coins.map((c) => c.coin_id));
  const errors: string[] = [];
  const good: { coin_id: string; condition: string; price: number; row: number }[] = [];
  rows.forEach((r, i) => {
    const n = i + 1, e: string[] = [];
    const price = Number(r.price_krw);
    if (!ids.has(String(r.coin_id))) e.push(`미등록 coin_id '${r.coin_id}'`);
    if (!CONDITIONS.includes(r.condition as never)) e.push(`condition '${r.condition}' 오류`);
    if (!Number.isInteger(price) || price <= 0) e.push("price_krw 는 양의 정수");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.sold_at ?? ""))) e.push("sold_at 형식 YYYY-MM-DD");
    if (!CHANNELS.includes(String(r.channel))) e.push(`channel '${r.channel}' 오류`);
    if (!r.source_id) e.push("source_id 누락 (출처 없는 거래 등록 금지)");
    if (e.length) errors.push(`${n}행: ${e.join(", ")}`);
    else good.push({ coin_id: String(r.coin_id), condition: String(r.condition), price, row: n });
  });
  const outliers: string[] = [];
  const groups = new Map<string, typeof good>();
  for (const g of good) { const k = `${g.coin_id}|${g.condition}`; groups.set(k, [...(groups.get(k) ?? []), g]); }
  for (const [k, list] of groups) {
    const { excluded } = removeOutliers(list.map((x) => x.price));
    for (const x of list.filter((x) => excluded.includes(x.price))) outliers.push(`${x.row}행: ${k} ${x.price.toLocaleString()}원 — 같은 그룹 대비 이상 가격`);
  }
  return { total: rows.length, valid: good.length, errors, outliers };
}
