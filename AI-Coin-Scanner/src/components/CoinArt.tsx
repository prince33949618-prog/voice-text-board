import type { Coin } from "@/lib/types";

const FILL: Record<string, [string, string, string]> = {
  // [밝은색, 어두운색, 글자색]
  silver: ["#eef1f4", "#aab3bd", "#4a5561"],
  brass: ["#f6e3a1", "#c69a2e", "#6b4f10"],
  red: ["#f1b48f", "#b4623a", "#6a2c12"],
  al: ["#f4f6f8", "#c3cad1", "#5b6672"],
};
export function tone(c: Pick<Coin, "material" | "variant">) {
  if (c.variant === "red" || c.material.includes("적동") || c.material.includes("구리")) return "red";
  if (c.material.includes("황동")) return "brass";
  if (c.material.includes("알루미늄")) return "al";
  return "silver";
}

/** 동전 일러스트 (실물 사진 확보 전 임시). 감정 근거 이미지로 사용하지 않는다. */
export function CoinArt({ coin, size = 72, className = "" }: { coin: Pick<Coin, "denomination" | "year" | "material" | "variant">; size?: number; className?: string }) {
  const [light, dark, ink] = FILL[tone(coin)];
  const id = `g${coin.denomination}-${coin.year}-${coin.variant}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} role="img" aria-label={`${coin.year}년 ${coin.denomination}원 일러스트`}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={`url(#${id})`} />
      <circle cx="50" cy="50" r="42" fill="none" stroke={ink} strokeOpacity=".35" strokeWidth="1.2" strokeDasharray="1.5 2.5" />
      <text x="50" y="55" textAnchor="middle" fontSize={coin.denomination >= 100 ? 26 : 30} fontWeight="800" fill={ink}>{coin.denomination}</text>
      <text x="50" y="74" textAnchor="middle" fontSize="11" fontWeight="600" fill={ink} opacity=".8">{coin.year}</text>
    </svg>
  );
}
