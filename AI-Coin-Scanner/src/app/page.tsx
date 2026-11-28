import Link from "next/link";
import { lastPriceUpdate, rareCoins } from "@/lib/catalog";
import { CoinArt } from "@/components/CoinArt";
import { RarityBadge } from "@/components/Badges";
import { coinTitle } from "@/lib/labels";
import { DEMO_MODE } from "@/lib/price";
import { DENOMINATIONS } from "@/lib/types";

export default function Home() {
  const featured = rareCoins.filter((c) => c.rarity_level === "S" || c.rarity_level === "A").slice(0, 6);
  return (
    <main className="pb-nav">
      <section className="relative overflow-hidden rounded-b-[32px] bg-navy px-5 pb-8 pt-6 text-white">
        <div className="absolute -right-16 -top-10 size-56 rounded-full bg-gold/15 blur-2xl" />
        <div className="flex items-center gap-2">
          <img src="/icons/logo-main.svg" alt="" className="size-8" />
          <span className="font-extrabold">AI 동전 감정소</span>
          <Link href="/guide" className="ml-auto rounded-full bg-white/10 px-3 py-1.5 text-xs">사용 가이드</Link>
        </div>
        <h1 className="mt-8 text-[28px] font-extrabold leading-snug">잠자고 있는 동전의<br /><span className="text-gold">가치</span>를 발견하세요</h1>
        <p className="mt-2 text-sm text-white/60">회원가입 없이 사진 한 장으로 연도·희귀도·예상 판매가 확인</p>

        <Link href="/scan" className="btn-gold mt-6 h-14 w-full text-lg">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M3 8a2 2 0 012-2h2l2-2h6l2 2h2a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><circle cx="12" cy="13" r="4" /></svg>
          AI 동전 감정 시작
        </Link>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/scan?mode=single" className="rounded-xl bg-white/10 p-3 text-sm"><b className="block">한 개 감정</b><span className="text-white/60">앞뒷면 정밀 판독</span></Link>
          <Link href="/scan?mode=multi" className="rounded-xl bg-white/10 p-3 text-sm"><b className="block">여러 개 감정</b><span className="text-white/60">최대 30개 한 번에</span></Link>
        </div>
        <Link href="/scan?upload=1" className="mt-2 block text-center text-sm text-white/70 underline underline-offset-4">갤러리에서 사진 올리기</Link>
      </section>

      <div className="space-y-6 px-4 pt-6">
        {DEMO_MODE && (
          <p className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs leading-relaxed text-danger">
            현재 시세는 <b>가상 데모 데이터</b>입니다. 실제 거래 사례가 검증·등록되기 전까지 표시 금액을 실제 감정가로 사용하지 마세요.
          </p>
        )}

        <section>
          <h2 className="mb-2 font-bold">액면가로 바로 찾기</h2>
          <div className="grid grid-cols-6 gap-2">
            {DENOMINATIONS.map((d) => (
              <Link key={d} href={`/lookup?d=${d}`} className="card grid aspect-square place-items-center text-sm font-bold">{d}원</Link>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-end justify-between">
            <h2 className="font-bold">대표 희귀 동전</h2>
            <Link href="/catalog?rare=1" className="text-sm text-navy/50">전체 보기</Link>
          </div>
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {featured.map((c) => (
              <Link key={c.coin_id} href={`/catalog/${c.coin_id}`} className="card w-36 shrink-0 snap-start p-3">
                <CoinArt coin={c} size={64} />
                <p className="mt-2 font-bold">{coinTitle(c)}</p>
                <div className="mt-1"><RarityBadge level={c.rarity_level} /></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3">
          <Link href="/vault" className="card p-4"><p className="label">감정 기록</p><p className="mt-1 font-bold">내 동전 보관함 →</p></Link>
          <Link href="/lookup" className="card p-4"><p className="label">사진 없이</p><p className="mt-1 font-bold">직접 시세 조회 →</p></Link>
        </section>

        <p className="text-center text-xs text-navy/40">시세 업데이트 {lastPriceUpdate} · 감정 범위: 대한민국 1·5·10·50·100·500원</p>
      </div>
    </main>
  );
}
