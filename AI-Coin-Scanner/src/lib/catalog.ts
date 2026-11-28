import coinsJson from "@db/coins.json";
import txJson from "@db/market_transactions.json";
import listingsJson from "@db/market_listings.json";
import offersJson from "@db/dealer_offers.json";
import dealersJson from "@db/dealers.json";
import logsJson from "@db/update_logs.json";
import type { Coin, Dealer, DealerOffer, Denomination, Listing, Transaction } from "./types";

// 현재는 database/*.json 을 번들에 포함해 조회합니다.
// Supabase 연동 시 이 모듈의 함수만 교체하면 됩니다 (schema.sql 참고).
export const coins = coinsJson as Coin[];
export const transactions = txJson as Transaction[];
export const listings = listingsJson as Listing[];
export const dealerOffers = offersJson as DealerOffer[];
export const dealers = dealersJson as Dealer[];
export const updateLogs = logsJson as { version: string; date: string; summary: string }[];

export const lastPriceUpdate = updateLogs[updateLogs.length - 1]?.date ?? null;

export const getCoin = (id: string) => coins.find((c) => c.coin_id === id) ?? null;

/** 액면가+연도(+유형 힌트)로 후보 동전을 찾는다. 1970년 10원처럼 유형이 둘 이상이면 모두 반환. */
export function findCoins(denomination: Denomination, year: number, variantHint?: string | null): Coin[] {
  const all = coins.filter((c) => c.denomination === denomination && c.year === year);
  if (variantHint) {
    const hit = all.filter((c) => c.variant === variantHint);
    if (hit.length) return hit;
  }
  return all;
}

export const yearsFor = (denomination: Denomination) =>
  Array.from(new Set(coins.filter((c) => c.denomination === denomination).map((c) => c.year))).sort((a, b) => a - b);

export const isValidYear = (denomination: Denomination, year: number) => yearsFor(denomination).includes(year);

export const rareCoins = coins
  .filter((c) => c.rarity_level !== "D")
  .sort((a, b) => "SABCD".indexOf(a.rarity_level) - "SABCD".indexOf(b.rarity_level) || a.year - b.year);
