import "server-only";

/** 비전 모델 호출. 모델은 "읽기"만 하고, 가격은 절대 생성하지 않도록 지시한다. */
export const VISION_PROMPT = `You are the image-reading stage of a Korean coin appraisal app.
Look at the photo(s) of South Korean won coins (1, 5, 10, 50, 100, 500 won).
For EACH distinct coin visible, report only what you can actually read. Never guess a year you cannot see.
Do NOT estimate prices, values or rarity. Output JSON only, no prose, in this exact shape:
{"quality":{"ok":true,"issues":[]},
 "coins":[{"bbox":[x,y,w,h],"denomination":100,"year":1970,"side":"obverse|reverse|unknown",
 "material":"red_copper|brass|white|aluminum|unknown","condition":"worn|used|fine|unc",
 "confidence":{"denomination":0.0,"year":0.0},"issues":["짧은 한국어 문장"]}]}
Rules:
- bbox is relative (0-1) to the first image: left, top, width, height.
- year: integer only when the digits are legible; otherwise null with confidence.year 0.
- The year is printed on the side with the numeric denomination. If only the portrait/design side is visible, year is null.
- condition is an appearance estimate: worn (heavy wear/corrosion), used (normal circulation), fine (light wear), unc (no visible wear).
- 10 won coins: material "red_copper" if reddish copper colour, "brass" if yellow.
- quality.issues (Korean): blur, glare, overlapping coins, too far, cropped coin.
- If the same coin appears in a front and back photo, report it once, merging the information.
- At most 30 coins.`;

type Img = { data: string; mediaType: string };

function extractJson(text: string): unknown {
  const s = text.indexOf("{"), e = text.lastIndexOf("}");
  if (s < 0 || e < 0) throw new Error("모델 응답에서 JSON을 찾지 못했습니다.");
  return JSON.parse(text.slice(s, e + 1));
}

export class AiError extends Error {
  constructor(public provider: string, public status: number) { super(`${provider} API ${status}`); }
}

/** Claude 호출. 직접(ANTHROPIC_API_KEY) 또는 Vercel AI Gateway(같은 Messages API 형식) */
async function callAnthropic(images: Img[], via: { url: string; headers: Record<string, string>; model: string }): Promise<unknown> {
  const res = await fetch(via.url, {
    method: "POST",
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", ...via.headers },
    body: JSON.stringify({
      model: via.model,
      max_tokens: 4000,
      messages: [{
        role: "user",
        content: [
          ...images.map((im) => ({ type: "image", source: { type: "base64", media_type: im.mediaType, data: im.data } })),
          { type: "text", text: VISION_PROMPT },
        ],
      }],
    }),
  });
  if (!res.ok) {
    console.error("claude call failed", res.status, (await res.text().catch(() => "")).slice(0, 300));
    throw new AiError("claude", res.status);
  }
  const json = (await res.json()) as { content: { type: string; text?: string }[] };
  return extractJson(json.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
}

async function callGemini(images: Img[], apiKey = process.env.GEMINI_API_KEY!): Promise<unknown> {
  // 모델 이름이 폐기되면 404가 나므로 다음 후보로 넘어간다
  const models = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-2.5-flash"].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
  let last: GeminiError | null = null;
  for (const model of models) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [...images.map((im) => ({ inline_data: { mime_type: im.mediaType, data: im.data } })), { text: VISION_PROMPT }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0 },
      }),
    });
    if (res.status === 404) { last = new GeminiError(404); continue; }
    if (!res.ok) throw new GeminiError(res.status);
    const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return extractJson(json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "");
  }
  throw last ?? new GeminiError(500);
}

/** Vercel AI Gateway 인증: 게이트웨이 키가 있으면 그 키, 없으면 Vercel 배포의 OIDC 토큰(키 발급 불필요) */
function gatewayToken(reqHeaders?: Headers): string | null {
  return process.env.AI_GATEWAY_API_KEY || reqHeaders?.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN || null;
}

export type Provider = "anthropic" | "gateway" | "gemini";

export function activeProvider(reqHeaders?: Headers): Provider | null {
  const want = process.env.AI_PROVIDER;
  // AI_PROVIDER=gemini 이면 Gemini만 사용 (키가 없으면 서버 AI 없음 → 사용자 키 입력 안내)
  if (want === "gemini") return process.env.GEMINI_API_KEY ? "gemini" : null;
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (gatewayToken(reqHeaders) || process.env.VERCEL) return "gateway";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export class GeminiError extends AiError {
  constructor(status: number) { super("gemini", status); }
}

/**
 * 우선순위: Anthropic 직접 키 → Vercel AI Gateway(Claude) → 서버 Gemini 키 → 사용자 본인 Gemini 키.
 * 사용자 키는 요청 1회에만 쓰고 저장·로그하지 않는다.
 */
export async function readCoins(images: Img[], userGeminiKey?: string | null, reqHeaders?: Headers) {
  const p = activeProvider(reqHeaders);
  try {
    if (p === "anthropic")
      return { provider: "claude", raw: await callAnthropic(images, { url: "https://api.anthropic.com/v1/messages", headers: { "x-api-key": process.env.ANTHROPIC_API_KEY! }, model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5" }) };
    if (p === "gateway") {
      const token = gatewayToken(reqHeaders);
      if (!token) throw new AiError("gateway", 401);
      return { provider: "claude", raw: await callAnthropic(images, { url: "https://ai-gateway.vercel.sh/v1/messages", headers: { authorization: `Bearer ${token}` }, model: process.env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5.5" }) };
    }
    if (p === "gemini") return { provider: "gemini", raw: await callGemini(images) };
  } catch (e) {
    // 서버 AI가 실패했는데 사용자 키가 있으면 사용자 키로 한 번 더 시도
    if (!userGeminiKey) throw e;
  }
  if (userGeminiKey) return { provider: "gemini", raw: await callGemini(images, userGeminiKey) };
  return null;
}

let lastProbe = 0;
/** 서버 AI 연결 확인 (짧은 텍스트 요청, 분당 1회) */
export async function probeServerAi(reqHeaders?: Headers): Promise<{ ok: boolean; provider: Provider | null; status?: number; note?: string }> {
  const p = activeProvider(reqHeaders);
  if (!p) return { ok: false, provider: null, note: "서버 AI 미설정" };
  if (Date.now() - lastProbe < 60_000) return { ok: false, provider: p, note: "잠시 후 다시 시도 (분당 1회)" };
  lastProbe = Date.now();
  if (p === "gemini") {
    try {
      await callGemini([]);
      return { ok: true, provider: p, note: "연결 정상" };
    } catch (e) {
      if (!(e instanceof AiError)) return { ok: true, provider: p, note: "연결 정상 (이미지 없는 테스트라 응답 형식은 무시)" };
      return { ok: false, provider: p, status: e.status, note: e.message };
    }
  }
  const token = p === "anthropic" ? process.env.ANTHROPIC_API_KEY : gatewayToken(reqHeaders);
  if (!token) return { ok: false, provider: p, status: 401, note: "OIDC 토큰 없음" };
  const res = await fetch(p === "anthropic" ? "https://api.anthropic.com/v1/messages" : "https://ai-gateway.vercel.sh/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", ...(p === "anthropic" ? { "x-api-key": token } : { authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ model: p === "anthropic" ? process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5" : process.env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5.5", max_tokens: 5, messages: [{ role: "user", content: "Reply OK" }] }),
  });
  return { ok: res.ok, provider: p, status: res.status, note: res.ok ? "연결 정상" : (await res.text().catch(() => "")).slice(0, 200) };
}
