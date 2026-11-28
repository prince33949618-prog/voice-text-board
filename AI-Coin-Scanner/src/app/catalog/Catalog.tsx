"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { CoinArt } from "@/components/CoinArt";
import { RarityBadge } from "@/components/Badges";
import { coins } from "@/lib/catalog";
import { RARITY_DESC, RARITY_LABEL, coinTitle } from "@/lib/labels";
import { DENOMINATIONS, type Denomination, type Rarity } from "@/lib/types";

/** UI12 희귀 동전 도감 */
export function Catalog() {
  const params = useSearchParams();
  const [d, setD] = useState<Denomination | "all">("all");
  const [rarity, setRarity] = useState<Rarity | "rare" | "all">(params.get("rare") ? "rare" : "all");
  const [q, setQ] = useState("");

  const list = coins
    .filter((c) => d === "all" || c.denomination === d)
    .filter((c) => rarity === "all" || (rarity === "rare" ? c.rarity_level !== "D" : c.rarity_level === rarity))
    .filter((c) => !q || String(c.year).includes(q.trim()))
    .sort((a, b) => a.denomination - b.denomination || a.year - b.year);

  return (
    <main className="pb-nav">
      <Header title="동전 도감" back={false} />
      <div className="space-y-3 px-4">
        <input inputMode="numeric" placeholder="발행 연도 검색 (예: 1970)" value={q} onChange={(e) => setQ(e.target.value)}
          className="h-12 w-full rounded-xl border border-navy/15 bg-white px-4 text-base" />
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button className="chip shrink-0" aria-pressed={d === "all"} onClick={() => setD("all")}>전체</button>
          {DENOMINATIONS.map((x) => <button key={x} className="chip shrink-0" aria-pressed={d === x} onClick={() => setD(x)}>{x}원</button>)}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button className="chip shrink-0" aria-pressed={rarity === "all"} onClick={() => setRarity("all")}>모든 희귀도</button>
          <button className="chip shrink-0" aria-pressed={rarity === "rare"} onClick={() => setRarity("rare")}>희귀 후보만</button>
          {(["S", "A", "B", "C", "D"] as Rarity[]).map((r) => <button key={r} className="chip shrink-0" aria-pressed={rarity === r} onClick={() => setRarity(r)}>{r} {RARITY_LABEL[r]}</button>)}
        </div>
        {rarity !== "all" && rarity !== "rare" && <p className="text-xs text-navy/50">{RARITY_DESC[rarity]}</p>}
        <p className="text-xs text-navy/40">{list.length}종 · 이미지는 실물 사진 확보 전 일러스트입니다</p>
        <ul className="grid grid-cols-2 gap-3">
          {list.slice(0, 200).map((c) => (
            <li key={c.coin_id}>
              <Link href={`/catalog/${c.coin_id}`} className="card flex h-full flex-col p-3">
                <CoinArt coin={c} size={56} />
                <p className="mt-2 font-bold">{coinTitle(c)}</p>
                <p className="text-xs text-navy/50">{c.variant_name} · {c.material}</p>
                <div className="mt-2"><RarityBadge level={c.rarity_level} candidate={c.rarity_status === "candidate"} /></div>
              </Link>
            </li>
          ))}
        </ul>
        {list.length > 200 && <p className="text-center text-xs text-navy/40">검색 결과가 많아 200개만 표시합니다. 액면가나 연도로 좁혀 주세요.</p>}
      </div>
    </main>
  );
}
