import Link from "next/link";
import { Header } from "@/components/Header";
import { SettingsToggles } from "@/components/Settings";
import { AiKeySettings } from "@/components/AiKeySettings";

const DO = [
  ["한 개 촬영", "동전을 화면 중앙 원 안에 꽉 차게 맞추고 앞면 → 뒷면 순서로 촬영합니다."],
  ["여러 개 촬영", "동전이 서로 겹치지 않게 손가락 한 마디 이상 띄워 펼칩니다. 한 장에 최대 30개."],
  ["연도 면 촬영", "발행 연도는 숫자 액면가가 있는 면에 있습니다. 연도가 선명하게 보이도록 가까이 촬영하세요."],
  ["촬영 거리", "동전 지름이 화면 폭의 1/2 이상이 되도록 가까이, 초점이 맞을 때까지 잠시 기다립니다."],
  ["조명", "창가의 자연광이나 밝은 실내조명 아래에서, 조명이 동전 바로 위가 아닌 비스듬히 오도록 합니다."],
  ["배경", "무늬 없는 어두운 단색 천이나 종이 위에 올려 두면 인식이 정확해집니다."],
];
const DONT = [
  ["동전 겹침", "겹친 동전은 개수와 연도를 잘못 읽을 수 있습니다."],
  ["흐린 사진", "흔들리거나 초점이 나간 사진은 연도 판독에 실패합니다."],
  ["빛 반사", "강한 반사광이 숫자를 가리면 판독할 수 없습니다."],
];
const CARE = [
  ["세척 금지", "세제·치약·식초 등으로 닦으면 가치가 크게 떨어집니다."],
  ["테두리 잡기", "앞뒷면에 지문이 묻지 않도록 동전 테두리를 잡으세요."],
  ["전용 케이스 보관", "희귀 후보는 동전 전용 케이스나 홀더에 하나씩 보관하세요."],
  ["긁힘·충격 방지", "다른 동전과 함께 지갑·저금통에 넣지 마세요."],
  ["위조·변조 주의", "연도를 깎거나 붙인 변조품이 있습니다. 고가 동전은 전문 감정을 받으세요."],
  ["안전한 포장·배송", "홀더에 넣고 완충재로 감싼 뒤 등기·택배로 보내고, 발송 전 사진을 남기세요."],
];

/** UI18 촬영 및 사용 가이드 (이미지 B01~B10, H01~H06 확보 전 텍스트 버전) */
export default function Guide() {
  return (
    <main className="pb-nav">
      <Header title="촬영 및 사용 가이드" />
      <div className="space-y-5 px-4">
        <Block title="이렇게 촬영하세요" items={DO} tone="ok" />
        <Block title="이런 사진은 판독이 어려워요" items={DONT} tone="bad" />
        <Block title="동전 관리 및 주의 사항" items={CARE} tone="info" />
        <section className="card p-4 text-sm text-navy/70">
          <p className="font-bold text-navy">감정 결과를 이해하는 법</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>예상 판매가는 같은 연도·유형·보존 상태의 <b>실제 거래 완료가</b>로만 계산합니다.</li>
            <li>판매 희망가(호가)와 업체 매입가는 따로 표시하며 감정가에 섞지 않습니다.</li>
            <li>거래 사례가 부족하거나 연도를 읽지 못하면 가격을 보여주지 않고 재촬영·직접 입력·전문 감정을 안내합니다.</li>
            <li>보존 상태 분류는 자체 외관 분류이며 공식 화폐 감정 등급과 다릅니다.</li>
          </ul>
        </section>
        <h2 className="font-bold">효과음 · 모션</h2>
        <AiKeySettings />
        <SettingsToggles />
        <Link href="/scan" className="btn-primary h-14 w-full text-lg">감정 시작하기</Link>
      </div>
    </main>
  );
}

function Block({ title, items, tone }: { title: string; items: string[][]; tone: "ok" | "bad" | "info" }) {
  const mark = tone === "ok" ? "bg-emerald text-white" : tone === "bad" ? "bg-danger text-white" : "bg-gold text-navy";
  return (
    <section>
      <h2 className="mb-2 font-bold">{title}</h2>
      <ul className="card divide-y divide-navy/5">
        {items.map(([t, d]) => (
          <li key={t} className="flex gap-3 p-4">
            <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${mark}`}>{tone === "ok" ? "✓" : tone === "bad" ? "✕" : "!"}</span>
            <div><p className="font-semibold">{t}</p><p className="text-sm text-navy/60">{d}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
