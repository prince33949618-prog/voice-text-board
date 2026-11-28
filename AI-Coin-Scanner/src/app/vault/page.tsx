"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { RarityBadge, DemoTag } from "@/components/Badges";
import { SettingsToggles } from "@/components/Settings";
import { AiKeySettings } from "@/components/AiKeySettings";
import { vault, type VaultItem } from "@/lib/store.client";
import { CONDITION_SHORT, won } from "@/lib/labels";
import type { Rarity } from "@/lib/types";

/** UI16 내 동전 보관함 + UI17 보유 동전 가치 통계 (IndexedDB, 기기 내 저장) */
export default function VaultPage() {
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [rareOnly, setRareOnly] = useState(false);
  const reload = () => vault.all().then(setItems).catch(() => setItems([]));
  useEffect(() => { reload(); }, []);

  const update = async (it: VaultItem, p: Partial<VaultItem>) => { await vault.put({ ...it, ...p }); reload(); };
  const remove = async (id: string) => { if (confirm("이 기록을 삭제할까요?")) { await vault.remove(id); reload(); } };
  const clear = async () => { if (confirm("보관함의 모든 기록을 삭제할까요? 되돌릴 수 없습니다.")) { await vault.clear(); reload(); } };

  if (!items) return null;
  const list = items.filter((i) => !rareOnly || i.rarity !== "D");
  const active = items.filter((i) => !i.sold);
  const total = {
    count: active.reduce((s, i) => s + i.quantity, 0),
    face: active.reduce((s, i) => s + i.denomination * i.quantity, 0),
    low: active.reduce((s, i) => s + (i.estimateLow ?? i.denomination) * i.quantity, 0),
    high: active.reduce((s, i) => s + (i.estimateHigh ?? i.denomination) * i.quantity, 0),
    pending: active.filter((i) => i.estimateLow == null).length,
    demo: active.some((i) => i.estimateIsDemo),
    rare: active.filter((i) => i.rarity !== "D").reduce((s, i) => s + i.quantity, 0),
  };

  const exportCsv = () => {
    const head = ["동전", "액면가", "연도", "보존 상태", "희귀도", "수량", "개당 예상가(최저)", "개당 예상가(최고)", "가상 데이터", "판매 완료", "메모", "저장일"];
    const rows = items.map((i) => [i.title, i.denomination, i.year, CONDITION_SHORT[i.condition], i.rarity, i.quantity, i.estimateLow ?? "", i.estimateHigh ?? "", i.estimateIsDemo ? "Y" : "N", i.sold ? "Y" : "N", i.memo, i.savedAt.slice(0, 10)]);
    const csv = "﻿" + [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `my-coins-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="pb-nav">
      <Header title="내 동전 보관함" back={false} />
      <div className="space-y-4 px-4">
        <section className="card overflow-hidden">
          <div className="bg-navy p-5 text-white">
            <div className="flex items-center justify-between"><p className="text-sm text-white/60">보유 동전 예상 가치</p>{total.demo && <DemoTag />}</div>
            <p className="mt-1 text-3xl font-extrabold text-gold">{total.low === total.high ? won(total.low) : `${won(total.low)}~${won(total.high)}`}</p>
            {total.pending > 0 && <p className="mt-1 text-xs text-white/50">시세 데이터 부족 {total.pending}종은 액면가로 합산</p>}
          </div>
          <div className="grid grid-cols-3 divide-x divide-navy/10 text-center">
            <div className="p-3"><p className="label">보유 수량</p><p className="font-bold">{total.count}개</p></div>
            <div className="p-3"><p className="label">액면가 합계</p><p className="font-bold">{won(total.face)}</p></div>
            <div className="p-3"><p className="label">희귀 후보</p><p className="font-bold text-gold">{total.rare}개</p></div>
          </div>
        </section>

        <div className="flex items-center gap-2">
          <button className="chip" aria-pressed={rareOnly} onClick={() => setRareOnly(!rareOnly)}>희귀 동전만</button>
          <button className="chip ml-auto" onClick={exportCsv} disabled={!items.length}>CSV 내보내기</button>
        </div>

        {list.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-4xl">🪙</p>
            <p className="mt-2 font-bold">보관함이 비어 있습니다</p>
            <p className="mt-1 text-sm text-navy/50">감정 결과에서 “보관함에 저장”을 눌러 주세요.</p>
            <Link href="/scan" className="btn-primary mt-4">동전 감정하기</Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((i) => (
              <li key={i.id} className={`card p-3 ${i.sold ? "opacity-60" : ""}`}>
                <div className="flex gap-3">
                  {i.thumbnail ? <img src={i.thumbnail} alt="" className="size-16 rounded-xl object-cover" /> : <div className="size-16 rounded-xl bg-navy/5" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><Link href={`/catalog/${i.coin_id}`} className="truncate font-bold">{i.title}</Link>{i.rarity !== "D" && <RarityBadge level={i.rarity as Rarity} />}</div>
                    <p className="text-xs text-navy/50">{CONDITION_SHORT[i.condition]} · 개당 {i.estimateLow == null ? "시세 보류" : i.estimateLow === i.estimateHigh ? won(i.estimateLow) : `${won(i.estimateLow)}~${won(i.estimateHigh!)}`}</p>
                    {i.sold && <p className="text-xs font-bold text-emerald">판매 완료</p>}
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex items-center rounded-xl bg-navy/5">
                    <button className="size-10" aria-label="수량 감소" onClick={() => i.quantity > 1 && update(i, { quantity: i.quantity - 1 })}>−</button>
                    <span className="w-8 text-center font-bold">{i.quantity}</span>
                    <button className="size-10" aria-label="수량 증가" onClick={() => update(i, { quantity: i.quantity + 1 })}>+</button>
                  </div>
                  <button className="chip" aria-pressed={i.sold} onClick={() => update(i, { sold: !i.sold })}>판매 완료</button>
                  {i.thumbnail && <a className="chip" href={i.thumbnail} download={`${i.title}.jpg`}>이미지</a>}
                  <button className="ml-auto text-sm text-danger" onClick={() => remove(i.id)}>삭제</button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {items.length > 0 && <button className="w-full py-3 text-sm text-danger" onClick={clear}>전체 기록 삭제</button>}

        <h2 className="pt-2 font-bold">설정</h2>
        <AiKeySettings />
        <SettingsToggles />
        <p className="text-[11px] text-navy/40">보관함 기록은 이 기기의 브라우저에만 저장되며 서버로 전송되지 않습니다. 브라우저 데이터를 삭제하면 함께 지워집니다.</p>
      </div>
    </main>
  );
}
