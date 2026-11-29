"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { ValuationPanel } from "@/components/ValuationPanel";
import { EditSheet, type EditValue } from "@/components/EditSheet";
import { CoinArt } from "@/components/CoinArt";
import { RarityBadge } from "@/components/Badges";
import { loadScan, requestAnalysis, saveScan, uid, vault, type ScanSession } from "@/lib/store.client";
import { AiKeySettings } from "@/components/AiKeySettings";
import { assess, canCelebrate, type CoinState } from "@/lib/analysis";
import { findCoins } from "@/lib/catalog";
import { valuate } from "@/lib/price";
import { cropDataUrl } from "@/lib/image.client";
import { CONDITION_SHORT, coinTitle, won } from "@/lib/labels";
import { play } from "@/lib/sound.client";
import type { Coin, DetectedCoin } from "@/lib/types";

interface Entry {
  det: DetectedCoin;
  value: EditValue;
  userEdited: boolean;
  state: CoinState;
  reasons: string[];
  coin: Coin | null;
  ambiguous: Coin[];
}

function buildEntries(s: ScanSession): Entry[] {
  const dets: DetectedCoin[] = s.analysis.coins.length
    ? s.analysis.coins
    : [{ index: 1, bbox: null, denomination: null, year: null, variantHint: null, side: "unknown", condition: null, confidence: { denomination: 0, year: 0 }, issues: [] }];
  return dets.map((det) => {
    const e = s.edits[det.index];
    const value: EditValue = {
      denomination: e?.denomination !== undefined ? e.denomination : det.denomination,
      year: e?.year !== undefined ? e.year : det.year,
      condition: e?.condition ?? det.condition ?? "used",
      variant: e?.variant !== undefined ? e.variant : det.variantHint,
    };
    const userEdited = !!e && (e.denomination !== undefined || e.year !== undefined);
    const a = userEdited
      ? assess({ ...det, denomination: value.denomination, year: value.year, confidence: { denomination: 1, year: 1 }, issues: [] })
      : assess(det);
    const matches = value.denomination && value.year ? findCoins(value.denomination, value.year, value.variant) : [];
    const coin = matches.length === 1 ? matches[0] : null;
    const state: CoinState = a.state === "ok" && matches.length > 1 ? "needs_review" : a.state;
    const reasons = matches.length > 1 ? [...a.reasons, "같은 연도에 발행 유형이 둘 이상입니다. 색상(적동·황동)을 선택해 주세요."] : a.reasons;
    return { det, value, userEdited, state, reasons, coin: state === "ok" ? coin : null, ambiguous: matches.length > 1 ? matches : [] };
  });
}

type Filter = "all" | "rare" | "normal" | "retake";

export default function ResultPage() {
  const [session, setSession] = useState<ScanSession | null | undefined>(undefined);
  const [editing, setEditing] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [toast, setToast] = useState<string | null>(null);
  const [reanalyzing, setReanalyzing] = useState(false);

  useEffect(() => setSession(loadScan()), []);
  const entries = useMemo(() => (session ? buildEntries(session) : []), [session]);

  // 희귀 동전 발견 효과: 판독 신뢰도가 충분하고 AI 판독일 때만
  useEffect(() => {
    if (!session) return;
    const rare = entries.filter((e) => e.coin && e.coin.rarity_level !== "D" && !e.userEdited && canCelebrate(e.det));
    if (rare.some((e) => e.coin!.rarity_level === "S")) play("special");
    else if (rare.length) play("rare");
    else if (entries.some((e) => e.state !== "ok")) play("fail");
    else play("ok");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  if (session === undefined) return null;
  if (!session) return (
    <main><Header title="감정 결과" /><div className="p-6 text-center"><p>감정 기록이 없습니다.</p><Link href="/scan" className="btn-primary mt-4">감정 시작</Link></div></main>
  );

  const update = (index: number, v: EditValue) => {
    const next = { ...session, edits: { ...session.edits, [index]: { denomination: v.denomination, year: v.year, condition: v.condition, variant: v.variant } } };
    saveScan(next); setSession(next); setEditing(null);
    const det = session.analysis.coins.find((c) => c.index === index);
    if (det && session.analysis.mode === "ai" && (det.denomination !== v.denomination || det.year !== v.year)) {
      // 오인식 사례 수집 (사진 미포함)
      fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: det.year !== v.year ? "misread_year" : "misread_denomination", ai_result: { d: det.denomination, y: det.year, conf: det.confidence }, user_value: { d: v.denomination, y: v.year } }) }).catch(() => {});
    }
  };

  const save = async (e: Entry) => {
    if (!e.coin) return;
    const val = valuate(e.coin.coin_id, e.value.condition);
    const thumb = e.det.bbox && session.photos[0] ? await cropDataUrl(session.photos[0], e.det.bbox).catch(() => null) : session.photos[0] ?? null;
    await vault.put({
      id: uid(), coin_id: e.coin.coin_id, denomination: e.coin.denomination, year: e.coin.year, title: coinTitle(e.coin),
      condition: e.value.condition, rarity: e.coin.rarity_level, quantity: 1,
      estimateLow: val.status === "estimated" ? val.low : val.status === "face_value" ? val.faceValue : null,
      estimateHigh: val.status === "estimated" ? val.high : val.status === "face_value" ? val.faceValue : null,
      estimateIsDemo: val.status === "estimated" && val.isDemo, thumbnail: thumb, sold: false, memo: "", savedAt: new Date().toISOString(),
    });
    play("save");
    flash(`${coinTitle(e.coin)}을(를) 보관함에 저장했습니다.`);
  };
  const reanalyze = async () => {
    setReanalyzing(true);
    play("scan");
    try {
      const analysis = await requestAnalysis(session.mode, session.photos.map((p) => ({ data: p.split(",")[1], mediaType: "image/jpeg" })));
      const next = { ...session, id: uid(), analysis, edits: {} };
      saveScan(next); setSession(next);
    } catch (e) { flash(e instanceof Error ? e.message : "분석에 실패했습니다."); }
    setReanalyzing(false);
  };
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); };

  const isMulti = session.mode === "multi" && entries.length > 1;
  const counts = {
    all: entries.length,
    rare: entries.filter((e) => e.coin && e.coin.rarity_level !== "D").length,
    normal: entries.filter((e) => e.coin && e.coin.rarity_level === "D").length,
    retake: entries.filter((e) => e.state !== "ok").length,
  };
  const shown = entries.filter((e) => filter === "all" || (filter === "rare" ? e.coin && e.coin.rarity_level !== "D" : filter === "normal" ? e.coin?.rarity_level === "D" : e.state !== "ok"));

  return (
    <main className="pb-nav">
      <Header title={isMulti ? "다중 동전 감정 결과" : "감정 결과"} right={<Link href="/scan" className="px-3 text-sm font-semibold text-navy/60">다시 감정</Link>} />
      <div className="space-y-4 px-4">
        {session.analysis.message && (
          <div className={`rounded-xl p-3 text-sm ${session.analysis.reason ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-navy/5"}`}>{session.analysis.message}</div>
        )}
        {session.analysis.mode === "manual" && session.analysis.reason && session.photos.length > 0 && (
          <div className="space-y-2">
            {(session.analysis.reason === "no_key" || session.analysis.reason === "bad_key") && <AiKeySettings compact force />}
            <button className="btn-gold w-full" disabled={reanalyzing} onClick={reanalyze}>{reanalyzing ? "AI가 다시 분석하는 중…" : "같은 사진으로 AI 다시 분석"}</button>
          </div>
        )}
        {session.analysis.quality.issues.length > 0 && (
          <div className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{session.analysis.quality.issues.join(" · ")}</div>
        )}

        {isMulti && (
          <>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Stat label="인식 완료" value={counts.all} />
              <Stat label="희귀 후보" value={counts.rare} gold />
              <Stat label="일반 동전" value={counts.normal} />
            </div>
            <PhotoMap photo={session.photos[0]} entries={entries} selected={selected} onSelect={setSelected} />
            <div className="flex gap-2 overflow-x-auto">
              {([["all", "전체"], ["rare", "희귀 후보"], ["normal", "일반 동전"], ["retake", "재촬영 필요"]] as [Filter, string][]).map(([k, l]) => (
                <button key={k} className="chip shrink-0" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} {counts[k]}</button>
              ))}
            </div>
            <ul className="space-y-2">
              {shown.map((e) => <MultiRow key={e.det.index} e={e} active={selected === e.det.index} onSelect={() => setSelected(selected === e.det.index ? null : e.det.index)} onEdit={() => setEditing(e.det.index)} onSave={() => save(e)} />)}
            </ul>
          </>
        )}

        {!isMulti && entries.map((e) => (
          <div key={e.det.index} className="space-y-4">
            <div className="flex gap-3">
              {session.photos.map((p, i) => <img key={i} src={p} alt={i === 0 ? "앞면" : "뒷면"} className="size-24 rounded-2xl object-cover" />)}
              <div className="flex-1 text-sm">
                <p className="label">AI 판독</p>
                {session.analysis.mode === "ai" ? (
                  <>
                    <p>액면가 <b>{e.det.denomination ? `${e.det.denomination}원` : "판독 불가"}</b> <Conf v={e.det.confidence.denomination} /></p>
                    <p>발행 연도 <b>{e.det.year ? `${e.det.year}년` : "판독 불가"}</b> <Conf v={e.det.confidence.year} /></p>
                    <p>상태 추정 <b>{e.det.condition ? CONDITION_SHORT[e.det.condition] : "-"}</b></p>
                  </>
                ) : <p className="text-navy/60">직접 입력 모드</p>}
                {e.userEdited && <p className="mt-1 text-xs text-emerald">사용자가 수정한 값으로 조회합니다.</p>}
              </div>
            </div>

            {e.state !== "ok" ? (
              <RetakeCard e={e} manual={session.analysis.mode === "manual"} onEdit={() => setEditing(e.det.index)} />
            ) : e.coin && (
              <>
                <ValuationPanel coin={e.coin} condition={e.value.condition} celebrate={!e.userEdited && canCelebrate(e.det)} />
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-ghost" onClick={() => setEditing(e.det.index)}>연도·상태 수정</button>
                  <button className="btn-gold" onClick={() => save(e)}>보관함에 저장</button>
                </div>
                <ShareButton coin={e.coin} cond={e.value.condition} onDone={flash} />
              </>
            )}
          </div>
        ))}
      </div>

      {editing !== null && (() => {
        const e = entries.find((x) => x.det.index === editing)!;
        return <EditSheet initial={e.value} onClose={() => setEditing(null)} onSave={(v) => update(editing, v)} />;
      })()}
      {toast && <div className="anim-pop fixed inset-x-4 bottom-28 z-50 mx-auto max-w-sm rounded-xl bg-navy p-3 text-center text-sm text-white">{toast}</div>}
    </main>
  );
}

function Conf({ v }: { v: number }) {
  const pct = Math.round(v * 100);
  return <span className={`text-xs ${pct >= 90 ? "text-emerald" : pct >= 75 ? "text-amber-600" : "text-danger"}`}>({pct}%)</span>;
}
function Stat({ label, value, gold }: { label: string; value: number; gold?: boolean }) {
  return <div className={`card py-3 ${gold ? "bg-navy text-gold" : ""}`}><p className={`text-xs ${gold ? "text-gold/70" : "text-navy/50"}`}>{label}</p><p className="text-2xl font-extrabold">{value}개</p></div>;
}

function RetakeCard({ e, onEdit, manual }: { e: Entry; onEdit: () => void; manual?: boolean }) {
  if (manual) return (
    <section className="card p-5">
      <p className="text-lg font-bold">액면가 · 연도를 직접 입력해 주세요</p>
      <p className="mt-1 text-sm text-navy/60">AI 판독을 하지 못했습니다. 동전에 적힌 숫자와 연도를 선택하면 바로 시세를 확인할 수 있습니다.</p>
      <button className="btn-primary mt-4 w-full" onClick={onEdit}>직접 입력</button>
    </section>
  );
  return (
    <section className="card border-2 border-danger/30 p-5">
      <p className="text-lg font-bold text-danger">{e.state === "retake" ? "판독 실패 · 재촬영 또는 직접 입력" : "확인이 필요합니다"}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-navy/70">{e.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      <p className="mt-2 text-xs text-navy/50">판독 신뢰도가 낮으면 가격을 확정하지 않습니다.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link href="/scan?mode=single" className="btn-ghost">다시 촬영</Link>
        <button className="btn-primary" onClick={onEdit}>직접 입력</button>
      </div>
    </section>
  );
}

function PhotoMap({ photo, entries, selected, onSelect }: { photo?: string; entries: Entry[]; selected: number | null; onSelect: (i: number) => void }) {
  if (!photo) return null;
  return (
    <div className="card relative overflow-hidden">
      <img src={photo} alt="촬영 사진" className="w-full" />
      {entries.filter((e) => e.det.bbox).map((e) => {
        const [x, y, w, h] = e.det.bbox!;
        const rare = e.coin && e.coin.rarity_level !== "D";
        const color = e.state !== "ok" ? "border-danger" : rare ? "border-gold" : "border-white";
        return (
          <button key={e.det.index} onClick={() => onSelect(e.det.index)} aria-label={`${e.det.index}번 동전`}
            className={`absolute rounded-full border-[3px] ${color} ${selected === e.det.index ? "ring-4 ring-gold/70 anim-ring" : ""} ${selected !== null && selected !== e.det.index ? "opacity-40" : ""}`}
            style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}>
            <span className={`absolute -left-1 -top-1 grid size-6 place-items-center rounded-full text-xs font-bold ${rare ? "bg-gold text-navy" : e.state !== "ok" ? "bg-danger text-white" : "bg-navy text-white"}`}>{e.det.index}</span>
          </button>
        );
      })}
    </div>
  );
}

function MultiRow({ e, active, onSelect, onEdit, onSave }: { e: Entry; active: boolean; onSelect: () => void; onEdit: () => void; onSave: () => void }) {
  const v = e.coin ? valuate(e.coin.coin_id, e.value.condition) : null;
  return (
    <li className={`card overflow-hidden ${active ? "ring-2 ring-gold" : ""}`}>
      <button className="flex w-full items-center gap-3 p-3 text-left" onClick={onSelect}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">{e.det.index}</span>
        {e.coin ? <CoinArt coin={e.coin} size={44} /> : <span className="grid size-11 place-items-center rounded-full bg-danger/10 text-danger">?</span>}
        <span className="flex-1">
          <span className="block font-bold">{e.coin ? coinTitle(e.coin) : e.value.denomination ? `${e.value.year ?? "연도 ?"} · ${e.value.denomination}원` : "판독 불가"}</span>
          <span className="block text-xs text-navy/50">
            {e.state !== "ok" ? "재촬영 또는 직접 입력 필요" :
              v?.status === "estimated" ? `${won(v.low)}~${won(v.high)}` :
              v?.status === "insufficient_data" ? (["S", "A"].includes(e.coin!.rarity_level) ? "전문 감정 권장" : "시세 데이터 부족") :
              v?.status === "face_value" ? "액면가" : ""}
          </span>
        </span>
        {e.coin && e.coin.rarity_level !== "D" && <RarityBadge level={e.coin.rarity_level} />}
      </button>
      {active && (
        <div className="space-y-2 border-t border-navy/10 p-3">
          {e.coin ? <ValuationPanel coin={e.coin} condition={e.value.condition} compact /> : <ul className="list-disc pl-5 text-sm text-navy/70">{e.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
          <div className="grid grid-cols-3 gap-2">
            <button className="btn-ghost text-sm" onClick={onEdit}>수정</button>
            {e.coin && <Link href={`/sell?coin=${e.coin.coin_id}&cond=${e.value.condition}`} className="btn-ghost text-sm">판매</Link>}
            {e.coin && <button className="btn-gold text-sm" onClick={onSave}>저장</button>}
          </div>
        </div>
      )}
    </li>
  );
}

function ShareButton({ coin, cond, onDone }: { coin: Coin; cond: EditValue["condition"]; onDone: (m: string) => void }) {
  // UI20 감정 결과 공유 (사진 제외, 텍스트만)
  const share = async () => {
    const v = valuate(coin.coin_id, cond);
    const price = v.status === "estimated" ? `${won(v.low)}~${won(v.high)}${v.isDemo ? " (가상 데이터)" : ""}` : v.status === "face_value" ? "액면가 수준" : "시세 데이터 부족";
    const text = `[AI 동전 감정소] ${coinTitle(coin)} · ${CONDITION_SHORT[cond]}\n예상 판매가: ${price}\n※ 참고용 예상가이며 공식 감정이 아닙니다.`;
    const url = `${location.origin}/catalog/${coin.coin_id}`;
    try {
      if (navigator.share) await navigator.share({ title: coinTitle(coin), text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); onDone("감정 결과를 복사했습니다."); }
    } catch { /* 사용자가 취소 */ }
  };
  return <button className="btn-ghost w-full" onClick={share}>감정 결과 공유</button>;
}
