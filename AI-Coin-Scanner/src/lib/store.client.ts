"use client";
import type { AnalysisResponse, Condition, Denomination } from "./types";

// ── 현재 감정 세션 (sessionStorage: 탭을 닫으면 사진도 사라짐) ──
export interface ScanSession {
  id: string;
  mode: "single" | "multi";
  createdAt: string;
  photos: string[]; // dataUrl
  analysis: AnalysisResponse;
  /** 사용자 수정값 (index → 값) */
  edits: Record<number, { denomination?: Denomination | null; year?: number | null; condition?: Condition; variant?: string | null }>;
}
const SCAN_KEY = "coin-scan-session";
export const saveScan = (s: ScanSession) => { try { sessionStorage.setItem(SCAN_KEY, JSON.stringify(s)); } catch { /* 용량 초과 등 */ } };
export const loadScan = (): ScanSession | null => { try { const v = sessionStorage.getItem(SCAN_KEY); return v ? JSON.parse(v) : null; } catch { return null; } };

// ── 설정 (효과음·모션) ──
export interface Settings { sound: boolean; reduceMotion: boolean }
const SET_KEY = "coin-settings";
export const loadSettings = (): Settings => {
  try { return { sound: true, reduceMotion: false, ...JSON.parse(localStorage.getItem(SET_KEY) || "{}") }; } catch { return { sound: true, reduceMotion: false }; }
};
export const saveSettings = (s: Settings) => {
  try { localStorage.setItem(SET_KEY, JSON.stringify(s)); } catch { /* ignore */ }
  document.documentElement.dataset.reduceMotion = String(s.reduceMotion);
};

// ── 내 동전 보관함 (IndexedDB) ──
export interface VaultItem {
  id: string;
  coin_id: string;
  denomination: Denomination;
  year: number;
  title: string;
  condition: Condition;
  rarity: string;
  quantity: number;
  estimateLow: number | null;  // 개당
  estimateHigh: number | null;
  estimateIsDemo: boolean;
  thumbnail: string | null;    // 크롭 이미지 (기기 내 저장)
  sold: boolean;
  memo: string;
  savedAt: string;
}

const DB = "coin-scanner", STORE = "vault";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export const vault = {
  all: () => tx<VaultItem[]>("readonly", (s) => s.getAll() as IDBRequest<VaultItem[]>).then((a) => a.sort((x, y) => y.savedAt.localeCompare(x.savedAt))),
  put: (item: VaultItem) => tx("readwrite", (s) => s.put(item)),
  remove: (id: string) => tx("readwrite", (s) => s.delete(id)),
  clear: () => tx("readwrite", (s) => s.clear()),
};

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

// ── 사용자 본인 Gemini API 키 (서버에 저장하지 않음) ──
// 기억하기: localStorage(이 기기에 유지) / 아니면 sessionStorage(탭을 닫으면 삭제)
const KEY_NAME = "coin-user-gemini-key";
export const userKey = {
  get(): string | null {
    try { return localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME); } catch { return null; }
  },
  remembered(): boolean {
    try { return !!localStorage.getItem(KEY_NAME); } catch { return false; }
  },
  set(value: string, remember: boolean) {
    try {
      localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME);
      (remember ? localStorage : sessionStorage).setItem(KEY_NAME, value.trim());
    } catch { /* 저장소 차단 */ }
  },
  clear() { try { localStorage.removeItem(KEY_NAME); sessionStorage.removeItem(KEY_NAME); } catch { /* ignore */ } },
};

/** 분석 요청 (서버 키가 없을 때 사용자 키를 헤더로 전달) */
export async function requestAnalysis(mode: string, images: { data: string; mediaType: string }[]) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const k = userKey.get();
  if (k) headers["x-user-gemini-key"] = k;
  const res = await fetch("/api/analyze", { method: "POST", headers, body: JSON.stringify({ mode, images }) });
  if (res.status === 429) throw new Error((await res.json()).error);
  return res.json();
}
