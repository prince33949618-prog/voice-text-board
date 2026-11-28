"use client";
import { loadSettings } from "./store.client";

// 효과음은 오디오 파일 대신 WebAudio로 합성 (assets/sounds 확보 전 임시)
type Kind = "shutter" | "scan" | "ok" | "rare" | "special" | "save" | "fail";
const NOTES: Record<Kind, [number, number, number][]> = { // [freq, start, dur]
  shutter: [[1800, 0, 0.03], [900, 0.04, 0.04]],
  scan: [[520, 0, 0.12], [780, 0.12, 0.12]],
  ok: [[880, 0, 0.1], [1320, 0.1, 0.14]],
  rare: [[1318, 0, 0.12], [1760, 0.1, 0.12], [2637, 0.2, 0.35]],
  special: [[988, 0, 0.12], [1318, 0.12, 0.12], [1760, 0.24, 0.12], [2637, 0.36, 0.5]],
  save: [[660, 0, 0.08], [990, 0.07, 0.12]],
  fail: [[330, 0, 0.18], [247, 0.18, 0.22]],
};
let ctx: AudioContext | null = null;
export function play(kind: Kind) {
  if (typeof window === "undefined" || !loadSettings().sound) return;
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime;
    for (const [f, s, d] of NOTES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === "fail" ? "triangle" : "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + s);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + s + d);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + s); o.stop(t0 + s + d + 0.02);
    }
  } catch { /* 오디오 미지원 */ }
}
