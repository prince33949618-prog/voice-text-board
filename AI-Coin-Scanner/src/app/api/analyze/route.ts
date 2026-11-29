import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { AiError, readCoins } from "@/lib/ai.server";
import { normalizeDetections } from "@/lib/analysis";
import type { AnalysisResponse } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

// 인스턴스 메모리 기반 호출 제한·중복 요청 캐시 (운영에서는 Upstash/Vercel KV 등으로 교체)
const hits = new Map<string, number[]>();
const cache = new Map<string, AnalysisResponse>();

function rateLimited(ip: string) {
  const limit = Number(process.env.ANALYZE_RATE_LIMIT_PER_MIN || 10);
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > limit;
}

const manual = (message: string, reason: NonNullable<AnalysisResponse["reason"]>): AnalysisResponse => ({
  mode: "manual", provider: null, quality: { ok: true, issues: [] }, coins: [], message, reason,
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요." }, { status: 429 });

  let body: { images?: { data: string; mediaType: string }[]; mode?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 }); }

  const images = (body.images ?? []).slice(0, 2);
  if (!images.length) return NextResponse.json({ error: "이미지가 없습니다." }, { status: 400 });
  for (const im of images) {
    if (!ALLOWED.has(im.mediaType)) return NextResponse.json({ error: "JPG, PNG, WEBP 이미지만 지원합니다." }, { status: 415 });
    if ((im.data.length * 3) / 4 > MAX_BYTES) return NextResponse.json({ error: "이미지가 너무 큽니다." }, { status: 413 });
  }

  const key = createHash("sha256").update(body.mode ?? "").update(images.map((i) => i.data).join("|")).digest("hex");
  const cached = cache.get(key);
  if (cached) return NextResponse.json(cached);

  try {
    const userKey = req.headers.get("x-user-gemini-key")?.trim() || null;
    if (userKey && !/^[A-Za-z0-9_\-]{20,100}$/.test(userKey)) return NextResponse.json(manual("입력한 Gemini API 키 형식이 올바르지 않습니다. 설정에서 다시 입력해 주세요.", "bad_key"));
    const result = await readCoins(images, userKey, req.headers);
    if (!result) {
      return NextResponse.json(manual("AI 판독용 API 키가 설정되지 않아 사진을 읽지 못했습니다. 보관함 › 설정에서 본인의 Gemini API 키를 입력하면 자동 판독됩니다. 지금은 액면가·연도를 직접 입력해 주세요.", "no_key"));
    }
    const raw = result.raw as { quality?: { ok?: boolean; issues?: unknown[] } };
    const response: AnalysisResponse = {
      mode: "ai",
      provider: result.provider,
      quality: {
        ok: raw.quality?.ok !== false,
        issues: (raw.quality?.issues ?? []).filter((s): s is string => typeof s === "string").slice(0, 5),
      },
      coins: normalizeDetections(result.raw),
    };
    if (cache.size > 200) cache.delete(cache.keys().next().value!);
    cache.set(key, response);
    // 원본 이미지는 저장하지 않으며 응답 후 폐기됩니다.
    return NextResponse.json(response);
  } catch (e) {
    console.error("analyze failed", e instanceof Error ? e.message : e);
    if (e instanceof AiError && e.provider !== "gemini" && [401, 402, 403].includes(e.status))
      return NextResponse.json(manual("서비스 AI 판독을 사용할 수 없습니다 (AI Gateway 인증 또는 크레딧 문제). 관리자에게 알려 주시거나, 본인의 Gemini API 키를 입력해 주세요.", "no_key"));
    if (e instanceof AiError && e.provider === "gemini" && [400, 401, 403].includes(e.status))
      return NextResponse.json(manual("Gemini API 키가 거부되었습니다. 키가 올바른지, Google AI Studio에서 사용 가능한 상태인지 확인해 주세요.", "bad_key"));
    if (e instanceof AiError && e.status === 429)
      return NextResponse.json(manual("AI 사용 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.", "quota"));
    return NextResponse.json(manual("AI 판독 중 오류가 발생했습니다. 다시 시도하거나 액면가·연도를 직접 입력해 주세요.", "error"));
  }
}
