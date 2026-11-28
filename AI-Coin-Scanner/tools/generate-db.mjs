// database/*.json 시드 생성기 (재현 가능한 결정적 출력)
//
// 원칙 (PRD 5-5, 12장):
//  - 동전 스펙·발행량·희귀도는 모두 "검증 전" 상태로 생성합니다. verified_at=null.
//  - 발행량은 공식 자료로 확인하기 전까지 null 로 둡니다. 추정치를 넣지 않습니다.
//  - 거래 사례는 전부 is_demo=true 인 가상 데이터입니다. 운영 모드에서는 가격 산정에서 제외됩니다.
//
// 실행: node tools/generate-db.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "database");
const LAST_YEAR = 2025;

// ── 액면가별 발행 유형(디자인·재질 구간). 스펙은 검증 필요 ──
const VARIANTS = [
  { variant_id: "1-brass", denomination: 1, code: "brass", name: "황동", from: 1966, to: 1967, material: "황동", diameter_mm: null, weight_g: null },
  { variant_id: "1-al", denomination: 1, code: "al", name: "알루미늄", from: 1968, to: LAST_YEAR, material: "알루미늄", diameter_mm: 17.2, weight_g: 0.729 },
  { variant_id: "5-std", denomination: 5, code: "std", name: "거북선", from: 1966, to: LAST_YEAR, material: "황동 계열", diameter_mm: 20.4, weight_g: 2.95 },
  { variant_id: "10-brass", denomination: 10, code: "brass", name: "다보탑 · 황동", from: 1966, to: 1970, material: "황동", diameter_mm: 22.86, weight_g: null },
  { variant_id: "10-red", denomination: 10, code: "red", name: "다보탑 · 적동", from: 1970, to: 1982, material: "적동", diameter_mm: 22.86, weight_g: null },
  { variant_id: "10-new", denomination: 10, code: "new", name: "다보탑 · 신디자인", from: 1983, to: 2006, material: "황동", diameter_mm: 22.86, weight_g: 4.06 },
  { variant_id: "10-cca", denomination: 10, code: "cca", name: "다보탑 · 소형", from: 2006, to: LAST_YEAR, material: "구리 씌움 알루미늄", diameter_mm: 18.0, weight_g: 1.22 },
  { variant_id: "50-old", denomination: 50, code: "old", name: "벼이삭 · 구디자인", from: 1972, to: 1982, material: "백동 계열", diameter_mm: 21.6, weight_g: null },
  { variant_id: "50-std", denomination: 50, code: "std", name: "벼이삭", from: 1983, to: LAST_YEAR, material: "양백", diameter_mm: 21.6, weight_g: 4.16 },
  { variant_id: "100-old", denomination: 100, code: "old", name: "이순신 · 구디자인", from: 1970, to: 1982, material: "백동", diameter_mm: 24.0, weight_g: null },
  { variant_id: "100-std", denomination: 100, code: "std", name: "이순신", from: 1983, to: LAST_YEAR, material: "백동", diameter_mm: 24.0, weight_g: 5.42 },
  { variant_id: "500-std", denomination: 500, code: "std", name: "학", from: 1982, to: LAST_YEAR, material: "백동", diameter_mm: 26.5, weight_g: 7.7 },
];

// ── 1차 희귀 후보 18종 (PRD 6-D). 희귀도는 "후보" 단계이며 검증 필요 ──
const RARE = {
  "10-1966-brass": { rarity_level: "A", description: "10원 주화 최초 발행 연도." },
  "10-1970-brass": { rarity_level: "C", description: "1970년은 소재 변경으로 황동·적동이 함께 존재하는 연도입니다. 황동 유형." },
  "10-1970-red": { rarity_level: "A", description: "1970년 소재 변경으로 발행된 적동 유형. 황동 유형과 색상으로 구분합니다." },
  "10-1977-red": { rarity_level: "B", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "10-1981-red": { rarity_level: "B", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "50-1972-old": { rarity_level: "A", description: "50원 주화 최초 발행 연도." },
  "50-1977-old": { rarity_level: "B", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "50-1993-std": { rarity_level: "C", description: "수집가 관심 연도. 보존 상태에 따라 가치가 달라집니다." },
  "50-2014-std": { rarity_level: "C", description: "수집가 관심 연도. 보존 상태에 따라 가치가 달라집니다." },
  "100-1970-old": { rarity_level: "A", description: "100원 주화 최초 발행 연도." },
  "100-1971-old": { rarity_level: "B", description: "초기 발행 연도. 보존 상태에 따라 가치 차이가 큽니다." },
  "100-1972-old": { rarity_level: "B", description: "초기 발행 연도. 보존 상태에 따라 가치 차이가 큽니다." },
  "100-1974-old": { rarity_level: "B", description: "초기 발행 연도. 보존 상태에 따라 가치 차이가 큽니다." },
  "100-1977-old": { rarity_level: "B", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "100-1981-old": { rarity_level: "A", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "100-1998-std": { rarity_level: "C", description: "외환위기 시기로 발행량이 줄어든 연도로 알려져 있습니다 (검증 필요)." },
  "500-1987-std": { rarity_level: "B", description: "발행량이 적은 연도로 알려져 있습니다 (발행량 검증 필요)." },
  "500-1998-std": { rarity_level: "S", description: "외환위기 영향으로 유통용 발행이 거의 없고 기념 세트용으로 소량 발행된 것으로 알려진 연도입니다 (발행량 검증 필요). 위조·변조 사례에 주의하세요." },
};

// ── 데모(가상) 기준가: '일반 사용품' 거래 중앙값. 실제 시세 아님 ──
const DEMO_BASE = {
  "100-1970-old": 15000, "50-1972-old": 8000, "10-1966-brass": 6000, "10-1970-red": 12000,
  "100-1981-old": 10000, "10-1981-red": 2500, "100-1971-old": 3000, "100-1972-old": 2500,
  "100-1974-old": 2000, "100-1977-old": 1500, "50-1977-old": 1500, "10-1977-red": 800,
  "500-1987-std": 3000, "10-1970-brass": 1500, "50-1993-std": 300, "50-2014-std": 300, "100-1998-std": 500,
};
// 1998년 500원은 "거래 표본 부족 → 가격 보류" 흐름을 보여주기 위해 호가만 생성합니다.
const LISTINGS_ONLY = new Set(["500-1998-std"]);
const COND_FACTOR = { worn: 0.4, used: 1, fine: 2.2, unc: 5 };
const COND_SAMPLES = { worn: 4, used: 9, fine: 6, unc: 2 }; // unc 는 의도적으로 표본 부족

// 결정적 난수
let seed = 20261128;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);
const dateBack = (days) => new Date(Date.UTC(2026, 10, 1) - days * 86400000).toISOString().slice(0, 10);

const coins = [];
for (const v of VARIANTS) {
  for (let year = v.from; year <= v.to; year++) {
    const key = `${v.denomination}-${year}-${v.code}`;
    const rare = RARE[key];
    coins.push({
      coin_id: `KR-${key}`,
      country: "KR",
      denomination: v.denomination,
      year,
      variant: v.code,
      variant_name: v.name,
      mintage: null,
      material: v.material,
      diameter_mm: v.diameter_mm,
      weight_g: v.weight_g,
      rarity_level: rare?.rarity_level ?? "D",
      rarity_status: rare ? "candidate" : "default",
      description: rare?.description ?? "통상 액면가 중심의 일반 동전입니다. 미사용 상태이거나 오류 주화인 경우 별도 확인이 필요합니다.",
      obverse_image: null,
      reverse_image: null,
      source_url: null,
      verified_at: null,
    });
  }
}

const transactions = [];
const listings = [];
let tx = 1, ls = 1;
for (const [key, base] of Object.entries({ ...DEMO_BASE, "500-1998-std": 300000 })) {
  const coin_id = `KR-${key}`;
  for (const [condition, factor] of Object.entries(COND_FACTOR)) {
    const median = base * factor;
    if (!LISTINGS_ONLY.has(key)) {
      const n = COND_SAMPLES[condition];
      for (let i = 0; i < n; i++) {
        transactions.push({
          transaction_id: `TX-${String(tx++).padStart(5, "0")}`, coin_id, condition,
          price_krw: round100(median * (0.65 + rand() * 0.7)),
          sold_at: dateBack(Math.floor(rand() * 300)),
          channel: ["auction", "collector", "marketplace"][Math.floor(rand() * 3)],
          source_id: "SRC-DEMO", verified: false, is_demo: true,
        });
      }
      // 이상 가격 1건: 이상치 제거 로직 시연용
      if (condition === "used") {
        transactions.push({
          transaction_id: `TX-${String(tx++).padStart(5, "0")}`, coin_id, condition,
          price_krw: round100(median * 12), sold_at: dateBack(40), channel: "marketplace",
          source_id: "SRC-DEMO", verified: false, is_demo: true, note: "이상 가격 시연용",
        });
      }
    }
    // 판매 호가: 거래가보다 높게 형성되는 경향을 시연
    for (let i = 0; i < 3; i++) {
      listings.push({
        listing_id: `LS-${String(ls++).padStart(5, "0")}`, coin_id, condition,
        asking_price_krw: round100(median * (1.4 + rand() * 1.6)),
        listed_at: dateBack(Math.floor(rand() * 120)),
        channel: "marketplace", source_id: "SRC-DEMO", verified: false, is_demo: true,
      });
    }
  }
}

const dealers = [
  { dealer_id: "DL-BANK", type: "bank", name: "시중 은행 영업점", description: "일반 동전을 액면가로 교환·입금합니다.", buys_circulated: true, buyable_years: "전체", homepage: null, contact: "가까운 영업점 방문", fee: "없음 (은행별 상이)", cautions: "희귀 후보 동전은 교환 전에 먼저 확인하세요.", last_checked_at: null, verified: false },
  { dealer_id: "DL-DEALER", type: "dealer", name: "전문 화폐 매입업체", description: "사진 감정 후 매입가를 제시합니다. 등록된 업체 정보가 아직 없습니다.", buys_circulated: null, buyable_years: null, homepage: null, contact: null, fee: null, cautions: "여러 곳의 견적을 비교하고, 실물 발송 전 매입 조건을 서면으로 확인하세요.", last_checked_at: null, verified: false },
  { dealer_id: "DL-AUCTION", type: "auction", name: "화폐 전문 경매", description: "고가 희귀 동전의 위탁 판매에 적합합니다. 등록된 경매사 정보가 아직 없습니다.", buys_circulated: null, buyable_years: null, homepage: null, contact: null, fee: null, cautions: "낙찰 수수료와 정산 기간을 확인하세요.", last_checked_at: null, verified: false },
  { dealer_id: "DL-COLLECTOR", type: "collector", name: "개인 수집가 거래", description: "수집 커뮤니티 등에서 가격을 협의해 직접 판매합니다.", buys_circulated: true, buyable_years: null, homepage: null, contact: null, fee: "없음", cautions: "선입금 요구, 외부 메신저 유도 등 사기 수법에 주의하세요.", last_checked_at: null, verified: false },
  { dealer_id: "DL-MARKET", type: "marketplace", name: "중고 거래 플랫폼", description: "판매글을 직접 등록합니다. 자동 생성된 판매글을 활용할 수 있습니다.", buys_circulated: true, buyable_years: null, homepage: null, contact: null, fee: "플랫폼별 상이", cautions: "안전결제를 이용하고, 호가는 실제 거래가와 다를 수 있습니다.", last_checked_at: null, verified: false },
];

const data_sources = [
  { source_id: "SRC-DEMO", name: "가상 데모 데이터", kind: "demo", url: null, note: "UI·가격 산정 로직 시연용으로 생성한 데이터입니다. 실제 거래가 아닙니다.", verified_by: null, verified_at: null },
  { source_id: "SRC-BOK", name: "한국은행 화폐 발행 자료", kind: "official", url: null, note: "발행 연도·발행량·스펙 검증 예정 출처. 아직 대조하지 않았습니다.", verified_by: null, verified_at: null },
];

const mintage = coins.filter((c) => c.rarity_status === "candidate").map((c) => ({ coin_id: c.coin_id, year: c.year, mintage: null, source_id: "SRC-BOK", verified: false }));

const write = (name, data) => writeFileSync(path.join(OUT, name), JSON.stringify(data, null, 2) + "\n");
write("coins.json", coins);
write("coin_variants.json", VARIANTS.map(({ from, to, ...v }) => ({ ...v, year_from: from, year_to: to, verified: false })));
write("coin_mintage.json", mintage);
write("market_transactions.json", transactions);
write("market_listings.json", listings);
write("dealer_offers.json", []);
write("dealers.json", dealers);
write("data_sources.json", data_sources);
write("update_logs.json", [{ version: "0.1.0", date: "2026-11-28", summary: "초기 시드 생성 (검증 전, 데모 거래 데이터 포함)" }]);
console.log(`coins=${coins.length} tx=${transactions.length} listings=${listings.length}`);
