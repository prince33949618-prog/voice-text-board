"use client";
import { useEffect, useState } from "react";
import { loadSettings, saveSettings, type Settings as S } from "@/lib/store.client";

export function SettingsInit() {
  useEffect(() => { saveSettings(loadSettings()); }, []);
  return null;
}

export function SettingsToggles() {
  const [s, setS] = useState<S | null>(null);
  useEffect(() => setS(loadSettings()), []);
  if (!s) return null;
  const set = (p: Partial<S>) => { const n = { ...s, ...p }; setS(n); saveSettings(n); };
  return (
    <div className="card divide-y divide-navy/10">
      <Toggle label="효과음" on={s.sound} onChange={(v) => set({ sound: v })} />
      <Toggle label="모션 최소화" on={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
    </div>
  );
}
function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 items-center justify-between px-4">
      <span className="font-medium">{label}</span>
      <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`relative h-7 w-12 rounded-full transition ${on ? "bg-emerald" : "bg-navy/20"}`}>
        <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </label>
  );
}
