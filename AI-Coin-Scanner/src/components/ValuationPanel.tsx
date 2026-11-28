"use client";
import Link from "next/link";
import { valuate } from "@/lib/price";
import { lastPriceUpdate } from "@/lib/catalog";
import { CONDITION_SHORT, RARITY_LABEL, coinTitle, won } from "@/lib/labels";
import type { Coin, Condition } from "@/lib/types";
import { CountUp } from "./CountUp";
import { DemoTag, RarityBadge } from "./Badges";

const CONF_LABEL = { high: "높음", medium: "보통", low: "낮음" } as const;

export function ValuationPanel({ coin, condition, celebrate = false, compact = false }: { coin: Coin; condition: Condition; celebrate?: boolean; compact?: boolean }) {
  const v = valuate(coin.coin_id, condition);
  const rare = coin.rarity_level !== "D";
  const glow = celebrate && rare && v.status !== "unknown_coin";

  return (
    <section className={`card overflow-hidden ${glow ? "ring-2 ring-gold anim-ring" : ""}`}>
      <div className={`relative px-5 pb-5 pt-5 ${rare ? "bg-navy text-white" : "bg-white"}`}>
        {glow && <div className="pointer-events-none absolute inset-0 anim-shine" />}
        <div className="flex items-center justify-between gap-2">
          <RarityBadge level={coin.rarity_level} candidate={coin.rarity_status === "candidate"} />
          {(v.status === "estimated" || v.status === "insufficient_data") && v.isDemo && <DemoTag />}
        </div>
        <h2 className="mt-3 text-2xl font-extrabold">{coinTitle(coin)}</h2>
        <p className={`mt-1 text-sm ${rare ? "text-white/60" : "text-navy/50"}`}>{coin.description}</p>

        <div className="mt-5">
          {v.status === "estimated" && (
            <>
              <p className={`label ${rare ? "!text-gold" : ""}`}>예상 판매 가격 · {CONDITION_SHORT[condition]} 기준</p>
              <p className={`mt-1 text-[34px] font-extrabold leading-tight tracking-tight ${rare ? "text-gold" : ""}`}>
                <CountUp value={v.low} />~<CountUp value={v.high} />원
              </p>
              <p className={`text-xs ${rare ? "text-white/50" : "text-navy/40"}`}>거래 완료가 중앙값 {won(v.median)} · 판매 희망가 아님</p>
            </>
          )}
          {v.status === "face_value" && (
            <>
              <p className="label">예상 가치</p>
              <p className="mt-1 text-[34px] font-extrabold leading-tight">액면가 {won(v.faceValue)}</p>
              <p className="text-xs text-navy/50">{v.note}</p>
            </>
          )}
          {v.status === "insufficient_data" && (
            <div className={`rounded-xl p-4 ${rare ? "bg-white/10" : "bg-navy/5"}`}>
              <p className="text-lg font-bold">시세 데이터 부족 · 가격 산정 보류</p>
              <p className={`mt-1 text-sm ${rare ? "text-white/70" : "text-navy/60"}`}>{v.reason}</p>
              {coin.rarity_level === "S" || coin.rarity_level === "A" ? (
                <p className="mt-2 text-sm font-semibold text-gold">전문 감정을 권장합니다.</p>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-3 divide-x divide-navy/10 border-b border-navy/10 text-center">
          <Fact label="액면가" value={won(coin.denomination)} />
          <Fact label="예상 가치 배율" value={v.status === "estimated" ? `${v.multiplierLow.toLocaleString()}~${v.multiplierHigh.toLocaleString()}배` : v.status === "face_value" ? "1배" : "보류"} />
          <Fact label="희귀도" value={RARITY_LABEL[coin.rarity_level]} />
        </div>
      )}

      {!compact && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-5 text-sm">
          <Row k="보존 상태" v={CONDITION_SHORT[condition]} />
          <Row k="조사일" v={lastPriceUpdate ?? "-"} />
          {v.status === "estimated" && <>
            <Row k="거래 표본 수" v={`${v.sampleCount}건${v.excludedCount ? ` (이상가 ${v.excludedCount}건 제외)` : ""}`} />
            <Row k="최근 거래일" v={v.latestSoldAt} />
            <Row k="시세 신뢰도" v={CONF_LABEL[v.confidence]} />
            <Row k="업체 매입가" v={v.offers.median ? won(v.offers.median) : "확인된 매입가 없음"} />
          </>}
          {v.status === "insufficient_data" && <Row k="거래 표본 수" v={`${v.sampleCount}건`} />}
          <Row k="발행량" v={coin.mintage ? `${coin.mintage.toLocaleString()}개` : "공식 자료 확인 전"} />
          <Row k="재질" v={coin.material} />
          {(v.status === "estimated" || v.status === "insufficient_data") && v.listings.count > 0 && (
            <div className="col-span-2 rounded-xl bg-navy/5 p-3 text-xs text-navy/70">
              참고 · 판매 호가 중앙값 <b>{won(v.listings.median!)}</b> ({v.listings.count}건). 호가는 판매자가 희망하는 가격으로, 실제 거래가가 아니며 감정가에 반영하지 않습니다.
            </div>
          )}
          <p className="col-span-2 text-[11px] leading-relaxed text-navy/40">
            사진과 DB 기반의 참고용 예상가이며 공식 감정이 아닙니다. 실제 매입가는 업체·시점·실물 상태에 따라 달라집니다. 세척하지 마세요.
          </p>
        </dl>
      )}

      {!compact && (
        <div className="flex gap-2 px-5 pb-5">
          <Link href={`/sell?coin=${coin.coin_id}&cond=${condition}`} className="btn-primary flex-1">판매 방법 보기</Link>
          <Link href={`/catalog/${coin.coin_id}`} className="btn-ghost">도감</Link>
        </div>
      )}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2 py-3">
      <p className="label">{label}</p>
      <p className="mt-0.5 font-bold">{value}</p>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="label">{k}</dt>
      <dd className="font-semibold">{v}</dd>
    </div>
  );
}
