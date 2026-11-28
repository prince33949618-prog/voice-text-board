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

async function callAnthropic(images: Img[]): Promise<unknown> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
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
  if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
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

export function activeProvider(): "anthropic" | "gemini" | null {
  const want = process.env.AI_PROVIDER;
  if (want === "gemini" && process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export class GeminiError extends Error {
  constructor(public status: number) { super(`Gemini API ${status}`); }
}

/** 서버 키가 있으면 서버 키, 없으면 사용자가 보낸 본인 Gemini 키(요청 1회에만 사용, 저장·로그 없음) */
export async function readCoins(images: Img[], userGeminiKey?: string | null) {
  const p = activeProvider();
  if (p) return { provider: p, keySource: "server" as const, raw: p === "anthropic" ? await callAnthropic(images) : await callGemini(images) };
  if (userGeminiKey) return { provider: "gemini" as const, keySource: "user" as const, raw: await callGemini(images, userGeminiKey) };
  return null;
}
