import Link from "next/link";
import { coins, dealers, listings, transactions, updateLogs } from "@/lib/catalog";
import { valuate, DEMO_MODE } from "@/lib/price";
import { coinTitle, won } from "@/lib/labels";
import { ImportValidator } from "./ImportValidator";

export const dynamic = "force-dynamic";
type Tab = "dashboard" | "coins" | "prices" | "dealers" | "reports" | "import";
const TABS: [Tab, string][] = [["dashboard", "대시보드"], ["coins", "동전 DB"], ["prices", "시세 DB"], ["dealers", "판매처"], ["reports", "오류 제보"], ["import", "일괄 업로드"]];

/** UI21~UI25 관리자 (읽기 전용 미리보기. 쓰기는 Supabase service_role 로 수행) */
export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: Tab }> }) {
  const tab = (await searchParams).tab ?? "dashboard";
  const rare = coins.filter((c) => c.rarity_level !== "D");
  const stats = [
    ["동전 유형", coins.length],
    ["희귀 후보", rare.length],
    ["검증 완료 동전", coins.filter((c) => c.verified_at).length],
    ["발행량 등록", coins.filter((c) => c.mintage).length],
    ["거래 사례 (검증)", transactions.filter((t) => t.verified && !t.is_demo).length],
    ["거래 사례 (데모)", transactions.filter((t) => t.is_demo).length],
    ["판매 호가", listings.length],
    ["판매처 (검증)", `${dealers.filter((d) => d.verified).length}/${dealers.length}`],
  ] as const;

  return (
    <main className="min-h-dvh bg-white">
      <header className="sticky top-0 z-10 bg-navy px-4 py-3 text-white">
        <p className="font-bold">관리자 · AI 동전 감정소</p>
        <nav className="mt-2 flex gap-1 overflow-x-auto text-sm">
          {TABS.map(([k, l]) => <Link key={k} href={`/admin?tab=${k}`} className={`shrink-0 rounded-lg px-3 py-1.5 ${tab === k ? "bg-gold text-navy" : "bg-white/10"}`}>{l}</Link>)}
        </nav>
      </header>
      <div className="space-y-4 p-4 text-sm">
        <p className="rounded-lg bg-navy/5 p-3 text-xs">데이터 원본: <code>database/*.json</code> · 시세 모드: <b>{DEMO_MODE ? "데모 (가상 데이터 허용)" : "운영 (검증 데이터만)"}</b> · 최신 버전 {updateLogs.at(-1)?.version} ({updateLogs.at(-1)?.date})</p>

        {tab === "dashboard" && (
          <>
            <div className="grid grid-cols-2 gap-2">{stats.map(([k, v]) => <div key={k} className="card p-3"><p className="label">{k}</p><p className="text-xl font-bold">{v}</p></div>)}</div>
            <h2 className="font-bold">검증 체크리스트 (PRD 10장)</h2>
            <ul className="card divide-y divide-navy/5">
              {[
                ["한국은행 발행 자료 대조 (연도·발행량·스펙)", coins.some((c) => c.verified_at)],
                ["사용품 중심 실제 거래 사례 수집", transactions.some((t) => t.verified && !t.is_demo)],
                ["판매 호가·매입가 분리 저장", true],
                ["판매처 매입 조건 검증", dealers.some((d) => d.verified)],
                ["실물 사진 72종 확보 (사용 권한 포함)", coins.some((c) => c.obverse_image)],
              ].map(([k, ok]) => <li key={String(k)} className="flex justify-between p-3"><span>{k}</span><span className={ok ? "text-emerald" : "text-danger"}>{ok ? "진행됨" : "미완료"}</span></li>)}
            </ul>
            <h2 className="font-bold">업데이트 이력</h2>
            <ul className="card divide-y divide-navy/5">{updateLogs.map((l) => <li key={l.version} className="p-3"><b>{l.version}</b> · {l.date} · {l.summary}</li>)}</ul>
          </>
        )}

        {tab === "coins" && (
          <Table head={["ID", "동전", "재질", "희귀도", "발행량", "검증"]} rows={rare.concat(coins.filter((c) => c.rarity_level === "D").slice(0, 30)).map((c) => [c.coin_id, coinTitle(c), c.material, `${c.rarity_level}${c.rarity_status === "candidate" ? " (후보)" : ""}`, c.mintage?.toLocaleString() ?? "—", c.verified_at ?? "미검증"])} />
        )}

        {tab === "prices" && (
          <Table head={["동전", "사용품 예상가", "표본", "제외", "신뢰도", "데이터"]} rows={rare.map((c) => {
            const v = valuate(c.coin_id, "used");
            return [coinTitle(c), v.status === "estimated" ? `${won(v.low)}~${won(v.high)}` : v.status === "insufficient_data" ? "보류" : "-", v.status === "estimated" || v.status === "insufficient_data" ? String(v.sampleCount) : "-", v.status === "estimated" ? String(v.excludedCount) : "-", v.status === "estimated" ? v.confidence : "-", v.status === "estimated" && v.isDemo ? "데모" : "-"];
          })} />
        )}

        {tab === "dealers" && (
          <Table head={["ID", "유형", "이름", "사용품 매입", "마지막 확인", "검증"]} rows={dealers.map((d) => [d.dealer_id, d.type, d.name, d.buys_circulated == null ? "미확인" : d.buys_circulated ? "가능" : "불가", d.last_checked_at ?? "—", d.verified ? "✓" : "미검증"])} />
        )}

        {tab === "reports" && (
          <div className="card p-4 text-navy/70">
            <p>사용자 오류 제보와 AI 오인식 사례(사용자가 수정한 판독 결과)는 <code>/api/report</code>로 수집됩니다.</p>
            <p className="mt-2">현재는 서버 로그(<code>[error_report]</code>)로만 기록됩니다. Supabase 연결 후 <code>error_reports</code> 테이블에 저장하고 이 화면에서 검토·오류율을 집계합니다.</p>
          </div>
        )}

        {tab === "import" && <ImportValidator />}
      </div>
    </main>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-navy/10">
      <table className="w-full whitespace-nowrap text-xs">
        <thead className="bg-navy/5"><tr>{head.map((h) => <th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-navy/5">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
