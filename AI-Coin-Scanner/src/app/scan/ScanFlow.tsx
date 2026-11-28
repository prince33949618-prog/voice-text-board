"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { prepareImage, type PreparedImage } from "@/lib/image.client";
import { requestAnalysis, saveScan, uid, userKey } from "@/lib/store.client";
import { AiKeySettings } from "@/components/AiKeySettings";
import { play } from "@/lib/sound.client";
import type { AnalysisResponse } from "@/lib/types";

type Mode = "single" | "multi";
type Step = "select" | "camera" | "review" | "analyzing";

export function ScanFlow() {
  const params = useSearchParams();
  const router = useRouter();
  const initialMode = (params.get("mode") as Mode) || null;
  const [mode, setMode] = useState<Mode | null>(initialMode);
  const [step, setStep] = useState<Step>(initialMode ? "camera" : "select");
  const [photos, setPhotos] = useState<PreparedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const checkAi = useCallback(() => {
    fetch("/api/status").then((r) => r.json()).then((s) => setAiReady(!!s.serverAi || !!userKey.get())).catch(() => setAiReady(!!userKey.get()));
  }, []);
  useEffect(() => { checkAi(); }, [checkAi]);

  useEffect(() => { if (params.get("upload")) { setMode("multi"); setStep("camera"); setTimeout(() => fileRef.current?.click(), 50); } }, [params]);

  const needBack = mode === "single" && photos.length === 1;

  const addPhoto = useCallback(async (blob: Blob) => {
    setError(null);
    try {
      const p = await prepareImage(blob);
      setPhotos((prev) => [...prev, p]);
      setStep("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 불러오지 못했습니다.");
      play("fail");
    }
  }, []);

  const analyze = async () => {
    setStep("analyzing");
    play("scan");
    let analysis: AnalysisResponse;
    try {
      analysis = await requestAnalysis(mode!, photos.map((p) => ({ data: p.base64, mediaType: p.mediaType })));
    } catch (e) {
      analysis = { mode: "manual", provider: null, quality: { ok: true, issues: [] }, coins: [], message: e instanceof Error ? e.message : "네트워크 오류로 AI 판독에 실패했습니다. 직접 입력해 주세요." };
    }
    saveScan({ id: uid(), mode: mode!, createdAt: new Date().toISOString(), photos: photos.map((p) => p.dataUrl), analysis, edits: {} });
    router.replace("/result");
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) addPhoto(f);
    e.target.value = "";
  };

  return (
    <main className="min-h-dvh">
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden" onChange={onFile} />

      {step === "select" && (
        <>
          <Header title="감정 모드 선택" />
          <div className="space-y-3 px-4 pt-2">
            <ModeCard title="한 개 감정" desc="동전을 중앙 가이드에 맞추고 앞뒷면을 촬영합니다. 액면가·연도·디자인·보존 상태를 정밀 분석합니다." onClick={() => { setMode("single"); setStep("camera"); }} icon="single" />
            <ModeCard title="여러 개 감정" desc="동전을 겹치지 않게 펼쳐 한 번에 촬영합니다. 동전별 위치를 인식하고 희귀 후보를 표시합니다. (최대 30개)" onClick={() => { setMode("multi"); setStep("camera"); }} icon="multi" />
            <Link href="/guide" className="block py-3 text-center text-sm text-navy/60 underline underline-offset-4">촬영 가이드 보기</Link>
          </div>
        </>
      )}

      {step === "camera" && mode && (
        <Camera
          mode={mode}
          hint={mode === "single" ? (needBack ? "뒷면(연도가 있는 면)을 촬영하세요" : "앞면을 가이드 원에 맞춰 주세요") : "동전을 겹치지 않게 펼쳐 주세요"}
          onCapture={(b) => { play("shutter"); addPhoto(b); }}
          onGallery={() => fileRef.current?.click()}
          onClose={() => (photos.length ? setStep("review") : setStep("select"))}
          error={error}
        />
      )}

      {step === "review" && (
        <>
          <Header title="사진 확인" />
          <div className="space-y-4 px-4">
            <div className={`grid gap-3 ${photos.length > 1 ? "grid-cols-2" : ""}`}>
              {photos.map((p, i) => (
                <figure key={i} className="card overflow-hidden">
                  <img src={p.dataUrl} alt={`촬영 사진 ${i + 1}`} className="aspect-square w-full object-cover" />
                  <figcaption className="flex items-center justify-between p-2 text-xs">
                    <span>{mode === "single" ? (i === 0 ? "앞면" : "뒷면") : "전체 사진"}</span>
                    <button className="text-danger" onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))}>삭제</button>
                  </figcaption>
                </figure>
              ))}
            </div>

            {photos.some((p) => !p.quality.ok) && (
              <div className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
                <p className="font-bold">화질 검사 결과</p>
                <ul className="mt-1 list-disc pl-5">{[...new Set(photos.flatMap((p) => p.quality.issues))].map((s) => <li key={s}>{s}</li>)}</ul>
                <p className="mt-1 text-xs opacity-80">그대로 분석할 수도 있지만 판독이 실패할 수 있습니다.</p>
              </div>
            )}
            {error && <p className="text-sm text-danger">{error}</p>}

            {aiReady === false && (
              <div className="space-y-2">
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">AI 판독 키가 없어 지금 분석하면 <b>직접 입력</b>으로 진행됩니다. 아래에 Gemini API 키를 넣으면 사진을 자동으로 읽습니다.</p>
                <AiKeySettings compact onSaved={checkAi} />
              </div>
            )}
            {needBack && (
              <button className="btn-ghost w-full" onClick={() => setStep("camera")}>뒷면(연도 면) 촬영 추가</button>
            )}
            <button className="btn-primary h-14 w-full text-lg" disabled={!photos.length} onClick={analyze}>AI 분석 시작</button>
            <button className="btn-ghost w-full" onClick={() => { setPhotos([]); setStep("camera"); }}>다시 촬영</button>
            <p className="text-center text-[11px] text-navy/40">사진은 분석에만 사용되며 서버에 저장하지 않습니다.</p>
          </div>
        </>
      )}

      {step === "analyzing" && <Analyzing photo={photos[0]?.dataUrl} />}
    </main>
  );
}

function ModeCard({ title, desc, onClick, icon }: { title: string; desc: string; onClick: () => void; icon: "single" | "multi" }) {
  return (
    <button onClick={onClick} className="card flex w-full items-center gap-4 p-5 text-left active:scale-[.99]">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-navy text-gold">
        {icon === "single" ? (
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /></svg>
        ) : (
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="7" cy="8" r="4" /><circle cx="17" cy="9" r="3.5" /><circle cx="11" cy="17" r="4" /></svg>
        )}
      </span>
      <span>
        <span className="block text-lg font-bold">{title}</span>
        <span className="mt-1 block text-sm text-navy/60">{desc}</span>
      </span>
    </button>
  );
}

function Camera({ mode, hint, onCapture, onGallery, onClose, error }: { mode: Mode; hint: string; onCapture: (b: Blob) => void; onGallery: () => void; onClose: () => void; error: string | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camError, setCamError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1920 } },
          audio: false,
        });
        const v = videoRef.current;
        if (v) { v.srcObject = stream; await v.play(); }
        // 지원 기기에서는 연속 자동 초점
        const track = stream.getVideoTracks()[0];
        const caps = (track.getCapabilities?.() ?? {}) as { focusMode?: string[] };
        if (caps.focusMode?.includes("continuous")) await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => {});
      } catch {
        setCamError("카메라를 사용할 수 없습니다. 권한을 허용하거나 갤러리에서 사진을 선택해 주세요.");
      }
    })();
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);

  const shoot = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    setFlash(true); setTimeout(() => setFlash(false), 180);
    c.toBlob((b) => b && onCapture(b), "image/jpeg", 0.92);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-black text-white">
      <div className="flex h-14 items-center justify-between px-2">
        <button onClick={onClose} className="grid size-11 place-items-center" aria-label="닫기">✕</button>
        <span className="text-sm font-semibold">{mode === "single" ? "한 개 감정" : "여러 개 감정"}</span>
        <span className="size-11" />
      </div>
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className="absolute inset-0 size-full object-cover" />
        {/* 촬영 가이드 오버레이 */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {mode === "single" ? (
            <div className="relative size-64 rounded-full border-[3px] border-gold shadow-[0_0_0_9999px_rgba(0,0,0,.45)]">
              <div className="absolute inset-0 overflow-hidden rounded-full"><div className="anim-scan h-1/2 w-full bg-gradient-to-b from-transparent to-gold/30" /></div>
            </div>
          ) : (
            <div className="h-[70%] w-[88%] rounded-3xl border-[3px] border-dashed border-gold shadow-[0_0_0_9999px_rgba(0,0,0,.35)]" />
          )}
        </div>
        {flash && <div className="absolute inset-0 bg-white/80" />}
        <p className="absolute inset-x-0 top-4 mx-auto w-fit rounded-full bg-black/60 px-4 py-2 text-sm">{hint}</p>
        {(camError || error) && <p className="absolute inset-x-4 bottom-4 rounded-xl bg-danger/90 p-3 text-sm">{error || camError}</p>}
      </div>
      <div className="flex items-center justify-around pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5">
        <button onClick={onGallery} className="grid size-14 place-items-center rounded-2xl bg-white/15 text-xs">갤러리</button>
        <button onClick={shoot} disabled={!!camError} aria-label="촬영" className="size-20 rounded-full border-4 border-white bg-gold disabled:opacity-30" />
        <span className="size-14 text-center text-[11px] leading-tight text-white/60">밝은 곳<br />무늬 없는 배경</span>
      </div>
    </div>
  );
}

function Analyzing({ photo }: { photo?: string }) {
  const steps = ["동전 위치 탐지", "동전별 이미지 분리", "액면가 판독", "발행 연도 판독", "재질·디자인 확인", "보존 상태 추정", "동전 DB 검색", "시세 대조"];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 700); return () => clearInterval(t); }, [steps.length]);
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-navy text-white">
      <div className="flex flex-col items-center">
        <div className="relative size-56 overflow-hidden rounded-full border-4 border-gold/60">
          {photo && <img src={photo} alt="" className="size-full object-cover opacity-70" />}
          <div className="absolute inset-0"><div className="anim-scan h-1/2 w-full bg-gradient-to-b from-transparent to-gold/50" /></div>
          <div className="anim-spin absolute inset-[-4px] rounded-full border-4 border-transparent border-t-gold" />
        </div>
        <p className="mt-8 text-xl font-bold">AI가 동전을 분석하고 있어요</p>
        <p className="mt-2 text-sm text-gold" aria-live="polite">{i + 1}/{steps.length} · {steps[i]}</p>
        <div className="mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gold transition-all" style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      </div>
    </div>
  );
}
