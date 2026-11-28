import { describe, expect, it } from "vitest";
import { estimate, removeOutliers, MIN_SAMPLES } from "@/lib/valuation";
import { coins, dealerOffers, getCoin, listings, transactions } from "@/lib/catalog";
import type { Transaction } from "@/lib/types";

const demo = { demo: true, transactions, listings, offers: dealerOffers };
const prod = { demo: false, transactions, listings, offers: dealerOffers };

describe("가격 산정 원칙 (PRD 5-5)", () => {
  it("운영 모드에서는 검증되지 않은 데모 거래로 가격을 만들지 않는다", () => {
    for (const c of coins.filter((c) => c.rarity_level !== "D")) {
      const v = estimate(c, "used", prod);
      expect(v.status).not.toBe("estimated");
    }
  });

  it("데모 모드 결과에는 가상 데이터 표시가 붙는다", () => {
    const v = estimate(getCoin("KR-100-1970-old"), "used", demo);
    expect(v.status).toBe("estimated");
    if (v.status === "estimated") {
      expect(v.isDemo).toBe(true);
      expect(v.low).toBeLessThanOrEqual(v.median);
      expect(v.median).toBeLessThanOrEqual(v.high);
    }
  });

  it("극단적인 이상 가격은 제외된다", () => {
    const v = estimate(getCoin("KR-100-1970-old"), "used", demo);
    expect(v.status === "estimated" && v.excludedCount).toBeGreaterThanOrEqual(1);
    const { excluded } = removeOutliers([1000, 1100, 900, 1050, 950, 50000]);
    expect(excluded).toEqual([50000]);
  });

  it("판매 호가는 가격 범위에 섞이지 않는다", () => {
    const coin = getCoin("KR-100-1970-old")!;
    const withHugeListings = { ...demo, listings: [...listings, ...Array.from({ length: 50 }, (_, i) => ({ ...listings[0], listing_id: `X${i}`, coin_id: coin.coin_id, condition: "used" as const, asking_price_krw: 9_999_999 }))] };
    const a = estimate(coin, "used", demo), b = estimate(coin, "used", withHugeListings);
    expect(a.status === "estimated" && b.status === "estimated" && a.high === b.high).toBe(true);
  });

  it(`같은 상태의 거래가 ${MIN_SAMPLES}건 미만이면 가격 산정을 보류한다`, () => {
    expect(estimate(getCoin("KR-100-1970-old"), "unc", demo).status).toBe("insufficient_data");
    expect(estimate(getCoin("KR-500-1998-std"), "used", demo).status).toBe("insufficient_data");
  });

  it("다른 보존 상태의 거래는 사용하지 않는다", () => {
    const coin = getCoin("KR-50-1972-old")!;
    const onlyFine: Transaction[] = transactions.filter((t) => t.coin_id === coin.coin_id && t.condition === "fine");
    expect(estimate(coin, "used", { ...demo, transactions: onlyFine }).status).toBe("insufficient_data");
  });

  it("일반 연도 동전은 액면가로 안내한다", () => {
    const v = estimate(getCoin("KR-100-2010-std"), "used", demo);
    expect(v).toMatchObject({ status: "face_value", faceValue: 100 });
  });

  it("DB에 없는 동전은 가격을 만들지 않는다", () => {
    expect(estimate(null, "used", demo).status).toBe("unknown_coin");
  });
});

describe("동전 DB", () => {
  it("액면가별 최초 발행 연도 이전 데이터가 없다", () => {
    const first = { 1: 1966, 5: 1966, 10: 1966, 50: 1972, 100: 1970, 500: 1982 } as const;
    for (const c of coins) expect(c.year).toBeGreaterThanOrEqual(first[c.denomination]);
  });
  it("PRD 1차 희귀 후보 18종이 모두 등록되어 있다", () => {
    expect(coins.filter((c) => c.rarity_status === "candidate")).toHaveLength(18);
  });
  it("발행량은 검증 전까지 비워 둔다", () => {
    expect(coins.every((c) => c.mintage === null || c.verified_at)).toBe(true);
  });
});

import cases from "../test-cases.json";
describe("test-cases.json 시세 케이스", () => {
  for (const c of cases.valuation) {
    it(`${c.coin_id} ${c.condition} demo=${c.demo} → ${c.expectStatus}`, () => {
      expect(estimate(getCoin(c.coin_id), c.condition as "used", c.demo ? demo : prod).status).toBe(c.expectStatus);
    });
  }
});
