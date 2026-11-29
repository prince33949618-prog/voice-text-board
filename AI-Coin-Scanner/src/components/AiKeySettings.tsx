"use client";
import { useEffect, useState } from "react";
import { userKey } from "@/lib/store.client";

/** AI 판독 키 설정. 서버 키가 있으면 안내만 표시. */
export function AiKeySettings({ onSaved, compact = false, force = false }: { onSaved?: () => void; compact?: boolean; force?: boolean }) {
  const [server, setServer] = useState<boolean | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [remember, setRemember] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setSaved(userKey.get());
    setRemember(userKey.get() ? userKey.remembered() : true);
    fetch("/api/status").then((r) => r.json()).then((s) => setServer(!!s.serverAi)).catch(() => setServer(false));
  }, []);

  if (server && !force) return compact ? null : (
    <div className="card p-4 text-sm"><p className="font-bold">AI 판독</p><p className="mt-1 text-emerald">서비스 AI 판독이 켜져 있습니다. 별도 설정이 필요 없습니다.</p></div>
  );

  const save = () => {
    const v = value.trim();
    if (!/^[A-Za-z0-9_\-]{20,100}$/.test(v)) { setMsg("키 형식이 올바르지 않습니다. Google AI Studio에서 복사한 키를 붙여 넣어 주세요."); return; }
    userKey.set(v, remember); setSaved(v); setValue(""); setMsg("저장했습니다."); onSaved?.();
  };

  return (
    <div className="card space-y-3 p-4 text-sm">
      <div>
        <p className="font-bold">AI 판독용 Gemini API 키</p>
        <p className="mt-1 text-navy/60">사진 자동 판독에는 본인의 Google Gemini API 키가 필요합니다. 키는 이 기기의 브라우저에만 저장되고, 분석 요청 때만 서버를 거쳐 Google로 전달되며 서버에 저장하지 않습니다.</p>
      </div>
      {saved ? (
        <div className="flex items-center gap-2 rounded-xl bg-emerald/10 p-3">
          <span className="flex-1 text-emerald">키 설정됨 · {saved.slice(0, 4)}••••{saved.slice(-4)} {userKey.remembered() ? "(이 기기에 기억)" : "(이번 탭에서만)"}</span>
          <button className="text-danger" onClick={() => { userKey.clear(); setSaved(null); setMsg("키를 삭제했습니다."); }}>삭제</button>
        </div>
      ) : (
        <>
          <input type="password" autoComplete="off" spellCheck={false} placeholder="AIza... 로 시작하는 키" value={value} onChange={(e) => setValue(e.target.value)}
            className="h-12 w-full rounded-xl border border-navy/15 bg-white px-3 text-base" />
          <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4" /> 이 기기에 키 기억하기 (공용 기기에서는 끄세요)</label>
          <button className="btn-primary w-full" onClick={save} disabled={!value.trim()}>키 저장</button>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="block text-center text-emerald underline">Google AI Studio에서 무료 키 발급받기 →</a>
        </>
      )}
      {msg && <p className="text-xs text-navy/60">{msg}</p>}
    </div>
  );
}
