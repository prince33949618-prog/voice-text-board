export type Denomination = 1 | 5 | 10 | 50 | 100 | 500;
export const DENOMINATIONS: Denomination[] = [1, 5, 10, 50, 100, 500];

export type Rarity = "S" | "A" | "B" | "C" | "D";
export type Condition = "worn" | "used" | "fine" | "unc";
export const CONDITIONS: Condition[] = ["worn", "used", "fine", "unc"];

export interface Coin {
  coin_id: string;
  country: string;
  denomination: Denomination;
  year: number;
  variant: string;
  variant_name: string;
  mintage: number | null;
  material: string;
  diameter_mm: number | null;
  weight_g: number | null;
  rarity_level: Rarity;
  rarity_status: "default" | "candidate" | "verified";
  description: string;
  obverse_image: string | null;
  reverse_image: string | null;
  source_url: string | null;
  verified_at: string | null;
}

export interface Transaction {
  transaction_id: string;
  coin_id: string;
  condition: Condition;
  price_krw: number;
  sold_at: string;
  channel: string;
  source_id: string;
  verified: boolean;
  is_demo: boolean;
  note?: string;
}

export interface Listing {
  listing_id: string;
  coin_id: string;
  condition: Condition;
  asking_price_krw: number;
  listed_at: string;
  channel: string;
  source_id: string;
  verified: boolean;
  is_demo: boolean;
}

export interface DealerOffer {
  offer_id: string;
  dealer_id: string;
  coin_id: string;
  condition: Condition;
  offer_krw: number;
  checked_at: string;
  verified: boolean;
}

export interface Dealer {
  dealer_id: string;
  type: "bank" | "dealer" | "auction" | "collector" | "marketplace";
  name: string;
  description: string;
  buys_circulated: boolean | null;
  buyable_years: string | null;
  homepage: string | null;
  contact: string | null;
  fee: string | null;
  cautions: string;
  last_checked_at: string | null;
  verified: boolean;
}

export type Confidence = "high" | "medium" | "low";

export type Valuation =
  | {
      status: "estimated";
      coin_id: string;
      condition: Condition;
      low: number;
      median: number;
      high: number;
      sampleCount: number;
      excludedCount: number;
      latestSoldAt: string;
      confidence: Confidence;
      multiplierLow: number;
      multiplierHigh: number;
      isDemo: boolean;
      listings: { count: number; median: number | null };
      offers: { count: number; median: number | null };
    }
  | {
      status: "face_value";
      coin_id: string;
      condition: Condition;
      faceValue: number;
      note: string;
    }
  | {
      status: "insufficient_data";
      coin_id: string;
      condition: Condition;
      sampleCount: number;
      isDemo: boolean;
      listings: { count: number; median: number | null };
      reason: string;
    }
  | { status: "unknown_coin"; reason: string };

/** AI 판독 결과 (이미지 분석). 가격 정보는 절대 포함하지 않는다. */
export interface DetectedCoin {
  index: number;
  bbox: [number, number, number, number] | null; // x, y, w, h (0~1 비율)
  denomination: Denomination | null;
  year: number | null;
  variantHint: string | null; // 예: 'red' (적동)
  side: "obverse" | "reverse" | "unknown";
  condition: Condition | null;
  confidence: { denomination: number; year: number };
  issues: string[];
}

export interface AnalysisResponse {
  mode: "ai" | "manual";
  provider: string | null;
  quality: { ok: boolean; issues: string[] };
  coins: DetectedCoin[];
  message?: string;
  /** manual 모드가 된 이유 */
  reason?: "no_key" | "bad_key" | "quota" | "error";
}
