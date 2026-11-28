import { notFound } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { CoinArt } from "@/components/CoinArt";
import { ValuationPanel } from "@/components/ValuationPanel";
import { DemoTag, RarityBadge, Unverified } from "@/components/Badges";
import { coins, findCoins, getCoin } from "@/lib/catalog";
import { valuate } from "@/lib/price";
import { CONDITION_SHORT, RARITY_DESC, coinTitle, won } from "@/lib/labels";
import { CONDITIONS } from "@/lib/types";

export const generateStaticParams = () => coins.map((c) => ({ id: c.coin_id }));

/** UI13 동전 상세 도감 */
export default async function CoinDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const coin = getCoin(id);
  if (!coin) notFound();
  const siblings = findCoins(coin.denomination, coin.year).filter((c) => c.coin_id !== coin.coin_id);
  const normal = coins.find((c) => c.denomination === coin.denomination && c.rarity_level === "D" && c.variant === coin.variant);
  const rows = CONDITIONS.map((cond) => ({ cond, v: valuate(coin.coin_id, cond) }));

  return (
    <main className="pb-nav">
      <Header title={coinTitle(coin)} />
      <div className="space-y-4 px-4">
        <section className="card p-5">
          <div className="flex items-center justify-center gap-4">
            <figure className="text-center"><CoinArt coin={coin} size={110} /><figcaption className="mt-1 text-xs text-navy/40">앞면</figcaption></figure>
            <figure className="text-center"><CoinArt coin={coin} size={110} /><figcaption className="mt-1 text-xs text-navy/40">뒷면</figcaption></figure>
          </div>
          <p className="mt-2 text-center text-[11px] text-navy/40">실물 사진 등록 전 일러스트 · 감정 비교용으로 사용하지 마세요</p>
          <div className="mt-4 flex items-center gap-2"><RarityBadge level={coin.rarity_level} candidate={coin.rarity_status === "candidate"} />{!coin.verified_at && <Unverified />}</div>
          <p className="mt-2 text-sm text-navy/70">{coin.description}</p>
          <p className="mt-1 text-xs text-navy/40">{RARITY_DESC[coin.rarity_level]}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <Spec k="발행 유형" v={coin.variant_name} />
            <Spec k="재질" v={coin.material} />
            <Spec k="지름" v={coin.diameter_mm ? `${coin.diameter_mm}mm` : "확인 전"} />
            <Spec k="무게" v={coin.weight_g ? `${coin.weight_g}g` : "확인 전"} />
            <Spec k="발행량" v={coin.mintage ? `${coin.mintage.toLocaleString()}개` : "공식 자료 확인 전"} />
            <Spec k="출처" v={coin.source_url ? "등록됨" : "검증 예정 (한국은행 자료)"} />
          </dl>
        </section>

        {siblings.length > 0 && (
          <section className="card p-4 text-sm">
            <p className="font-bold">같은 연도의 다른 발행 유형</p>
            {siblings.map((s) => <Link key={s.coin_id} href={`/catalog/${s.coin_id}`} className="mt-1 block text-emerald underline">{s.variant_name} ({s.material}) →</Link>)}
            <p className="mt-1 text-xs text-navy/50">적동은 붉은 구릿빛, 황동은 노란빛입니다. 변색된 동전은 구분이 어려우니 전문 확인을 권장합니다.</p>
          </section>
        )}

        <section className="card p-4">
          <p className="font-bold">상태별 시세 (사용품·미사용품 구분)</p>
          <table className="mt-2 w-full text-sm">
            <tbody>
              {rows.map(({ cond, v }) => (
                <tr key={cond} className="border-t border-navy/5">
                  <td className="py-2 text-navy/60">{CONDITION_SHORT[cond]}</td>
                  <td className="py-2 text-right font-semibold">
                    {v.status === "estimated" ? <>{won(v.low)}~{won(v.high)} <span className="text-xs text-navy/40">({v.sampleCount}건)</span></> :
                      v.status === "face_value" ? "액면가" : "데이터 부족"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.some(({ v }) => (v.status === "estimated" || v.status === "insufficient_data") && v.isDemo) && <DemoTag className="mt-2 inline-block" />}
        </section>

        <ValuationPanel coin={coin} condition="used" />

        {coin.rarity_level !== "D" && normal && (
          <section className="card p-4 text-sm">
            <p className="font-bold">일반 동전과 비교</p>
            <p className="mt-1 text-navy/60">같은 디자인의 일반 연도({normal.year}년 등)는 액면가 중심으로 거래됩니다. 연도 숫자를 확대해 정확히 확인하세요.</p>
          </section>
        )}

        <section className="card border border-danger/20 p-4 text-sm">
          <p className="font-bold text-danger">위조·변조 주의</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-navy/70">
            <li>연도 숫자를 깎거나 덧붙인 변조품이 있을 수 있습니다. 숫자 주변의 긁힘·높이 차이를 확인하세요.</li>
            <li>고가 희귀 연도는 전문 감정 기관의 확인을 거친 뒤 거래하세요.</li>
            <li>세척·연마는 가치를 크게 떨어뜨립니다.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
function Spec({ k, v }: { k: string; v: string }) {
  return <div><dt className="label">{k}</dt><dd className="font-semibold">{v}</dd></div>;
}
