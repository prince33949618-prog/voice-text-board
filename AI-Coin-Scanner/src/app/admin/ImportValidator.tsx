"use client";
import { useState } from "react";
import { validateTransactions } from "@/lib/import";

/** 거래 사례 CSV·JSON 일괄 업로드 검증 (업로드 전 형식·이상치 점검) */
export function ImportValidator() {
  const [report, setReport] = useState<ReturnType<typeof validateTransactions> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr(null);
    try {
      const text = await f.text();
      let rows: Record<string, unknown>[];
      if (f.name.endsWith(".json")) rows = JSON.parse(text);
      else {
        const [head, ...lines] = text.replace(/^﻿/, "").trim().split(/\r?\n/);
        const keys = head.split(",").map((s) => s.trim());
        rows = lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [keys[i], v.trim()])));
      }
      setReport(validateTransactions(rows));
    } catch (x) { setErr(x instanceof Error ? x.message : "파일을 읽지 못했습니다."); }
  };

  return (
    <div className="space-y-3">
      <p className="text-navy/70">market_transactions 형식의 CSV 또는 JSON을 선택하면 저장 전에 형식 오류, 미등록 동전, 이상 가격을 점검합니다. 필수 열: <code>coin_id, condition, price_krw, sold_at, channel, source_id</code></p>
      <input type="file" accept=".csv,.json" onChange={onFile} className="block w-full text-sm" />
      {err && <p className="text-danger">{err}</p>}
      {report && (
        <div className="card p-4">
          <p>총 {report.total}건 · 정상 <b className="text-emerald">{report.valid}</b> · 오류 <b className="text-danger">{report.errors.length}</b> · 이상가 의심 <b className="text-amber-600">{report.outliers.length}</b></p>
          <ul className="mt-2 max-h-64 list-disc overflow-y-auto pl-5 text-xs">
            {report.errors.map((e) => <li key={e} className="text-danger">{e}</li>)}
            {report.outliers.map((e) => <li key={e} className="text-amber-700">{e}</li>)}
          </ul>
          <p className="mt-2 text-xs text-navy/50">검증을 통과한 데이터만 Supabase에 verified=false 로 등록한 뒤, 출처 확인 후 verified=true 로 전환하세요.</p>
        </div>
      )}
    </div>
  );
}
