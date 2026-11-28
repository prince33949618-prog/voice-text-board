import { describe, expect, it } from "vitest";
import { assess, canCelebrate, normalizeDetections } from "@/lib/analysis";
import cases from "../test-cases.json";

describe("AI 판독 결과 검증 (AI_ANALYSIS_RULES.md)", () => {
  for (const c of cases.recognition) {
    it(c.name, () => {
      const [det] = normalizeDetections({ coins: [c.input] });
      expect(assess(det).state).toBe(c.expectState);
      if ("expectCelebrate" in c) expect(canCelebrate(det)).toBe(c.expectCelebrate);
    });
  }

  it("모델이 가격을 출력해도 무시한다", () => {
    const [det] = normalizeDetections({ coins: [{ denomination: 100, year: 1970, price: 999999, confidence: { denomination: 1, year: 1 } }] });
    expect(det).not.toHaveProperty("price");
  });

  it("최대 30개까지만 인식한다", () => {
    expect(normalizeDetections({ coins: Array.from({ length: 40 }, () => ({})) })).toHaveLength(30);
  });

  it("잘못된 형식은 판독 불가로 처리한다", () => {
    const [det] = normalizeDetections({ coins: [{ denomination: 200, year: "abc" }] });
    expect(det.denomination).toBeNull();
    expect(det.year).toBeNull();
    expect(assess(det).state).toBe("retake");
  });
});
