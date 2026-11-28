"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { dealers, getCoin } from "@/lib/catalog";
import { valuate } from "@/lib/price";
import { CONDITION_SHORT, DEALER_TYPE_LABEL, coinTitle, won } from "@/lib/labels";
import { CONDITIONS, type Coin, type Condition, type Dealer } from "@/lib/types";

/** 희귀도·예상가에 따른 판매처 우선순위 */
export function recommend(coin: Coin, condition: Condition): Dealer["type"][] {
  const v = valuate(coin.coin_id, condition);
  if (coin.rarity_level === "D" || v.status === "face_value") return ["bank", "marketplace"];
  if (coin.rarity_level === "S" || coin.rarity_level === "A" || (v.status === "estimated" && v.high >= 100000)) return ["auction", "dealer", "collector", "marketplace"];
  return ["collector", "marketplace", "dealer", "bank"];
}

/** UI14 판매처 추천 + UI15 판매글 생성 */
export function Sell() {
  const params = useSearchParams();
  const coin = getCoin(params.get("coin") ?? "");
  const [cond, setCond] = useState<Condition>((params.get("cond") as Condition) || "used");
  const [price, setPrice] = useState("");
  const [cleaned, setCleaned] = useState<"미세척" | "세척함" | "모름">("미세척");
  const [extra, setExtra] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const post = useMemo(() => coin ? [
    `${coinTitle(coin)} ${coin.rarity_level !== "D" ? "희귀 동전 " : ""}판매합니다.`,
    "",
    `- 화폐 종류: 대한민국 ${coin.denomination}원`,
    `- 발행 연도: ${coin.year}년${coin.variant_name ? ` (${coin.variant_name})` : ""}`,
    `- 보존 상태: ${CONDITION_SHORT[cond]}`,
    `- 세척 여부: ${cleaned}`,
    `- 판매 희망가: ${price ? `${Number(price).toLocaleString("ko-KR")}원` : "협의"}`,
    "",
    "실물 앞뒷면 사진을 첨부합니다. 보존 상태는 사진으로 확인해 주시기 바랍니다.",
    extra.trim(),
    "관심 있으신 수집가분은 연락 부탁드립니다.",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").replace(/\n\n\n/g, "\n\n") : "", [coin, cond, cleaned, price, extra]);

  const inquiry = coin ? `안녕하세요. ${coinTitle(coin)} 동전(${CONDITION_SHORT[cond]}, ${cleaned}) 매입 가능 여부와 매입 조건을 문의드립니다. 앞뒷면 사진을 첨부합니다.` : "";

  if (!coin) return <main><Header title="판매처 추천" /><p className="p-6 text-center">동전 정보를 찾을 수 없습니다. <Link href="/lookup" className="underline">시세 조회</Link>에서 동전을 선택해 주세요.</p></main>;

  const order = recommend(coin, cond);
  const list = order.map((t) => dealers.find((d) => d.type === t)!).filter(Boolean);
  const v = valuate(coin.coin_id, cond);

  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(null), 1800); } catch { /* ignore */ }
  };

  return (
    <main className="pb-nav">
      <Header title="판매 방법" />
      <div className="space-y-5 px-4">
        <div className="card p-4">
          <p className="text-lg font-bold">{coinTitle(coin)} · {CONDITION_SHORT[cond]}</p>
          <p className="text-sm text-navy/60">
            {v.status === "estimated" ? `예상 판매가 ${won(v.low)}~${won(v.high)}${v.isDemo ? " (가상 데이터)" : ""}` : v.status === "face_value" ? "액면가 수준의 일반 동전" : "시세 데이터 부족 · 여러 곳의 견적을 받아 보세요"}
          </p>
        </div>

        <section>
          <h2 className="mb-2 font-bold">추천 판매처</h2>
          <ol className="space-y-2">
            {list.map((d, i) => (
              <li key={d.dealer_id} className="card p-4">
                <div className="flex items-center gap-2">
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-bold ${i === 0 ? "bg-gold text-navy" : "bg-navy/10"}`}>{i + 1}</span>
                  <p className="font-bold">{DEALER_TYPE_LABEL[d.type]}</p>
                  {!d.verified && <span className="ml-auto rounded-md bg-navy/5 px-2 py-0.5 text-[11px] text-navy/60">매입 조건 미확인</span>}
                </div>
                <p className="mt-1 text-sm text-navy/70">{d.description}</p>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div><dt className="label">사용품 매입</dt><dd>{d.buys_circulated == null ? "확인되지 않음" : d.buys_circulated ? "가능" : "불가"}</dd></div>
                  <div><dt className="label">수수료</dt><dd>{d.fee ?? "확인되지 않음"}</dd></div>
                  <div><dt className="label">연락 방법</dt><dd>{d.contact ?? "등록된 정보 없음"}</dd></div>
                  <div><dt className="label">마지막 확인</dt><dd>{d.last_checked_at ?? "-"}</dd></div>
                </dl>
                <p className="mt-2 rounded-lg bg-danger/5 p-2 text-xs text-danger">{d.cautions}</p>
                {d.homepage && <a href={d.homepage} target="_blank" rel="noopener noreferrer" className="mt-2 block text-sm text-emerald underline">홈페이지</a>}
              </li>
            ))}
          </ol>
          <button className="btn-ghost mt-2 w-full" onClick={() => copy(inquiry, "문의")}>{copied === "문의" ? "복사됨 ✓" : "판매 문의 문구 복사"}</button>
        </section>

        <section className="card space-y-3 p-4">
          <h2 className="font-bold">판매글 자동 생성</h2>
          <div className="flex flex-wrap gap-2">{CONDITIONS.map((c) => <button key={c} className="chip" aria-pressed={cond === c} onClick={() => setCond(c)}>{CONDITION_SHORT[c]}</button>)}</div>
          <div className="flex flex-wrap gap-2">{(["미세척", "세척함", "모름"] as const).map((c) => <button key={c} className="chip" aria-pressed={cleaned === c} onClick={() => setCleaned(c)}>{c}</button>)}</div>
          <input inputMode="numeric" placeholder="판매 희망가 (비우면 '협의')" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} className="h-12 w-full rounded-xl border border-navy/15 px-3" />
          <textarea placeholder="추가 설명 (선택)" value={extra} onChange={(e) => setExtra(e.target.value)} rows={2} className="w-full rounded-xl border border-navy/15 p-3" />
          <pre className="whitespace-pre-wrap rounded-xl bg-ivory p-3 font-sans text-sm">{post}</pre>
          <button className="btn-primary w-full" onClick={() => copy(post, "판매글")}>{copied === "판매글" ? "복사됨 ✓" : "판매글 복사"}</button>
          <p className="text-[11px] text-navy/40">판매 희망가는 실제 거래가와 다를 수 있습니다. 안전결제를 이용하고, 선입금·외부 메신저 유도에 주의하세요.</p>
        </section>
      </div>
    </main>
  );
}
