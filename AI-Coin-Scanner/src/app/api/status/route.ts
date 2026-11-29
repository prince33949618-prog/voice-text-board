import { NextResponse } from "next/server";
import { activeProvider, probeServerAi } from "@/lib/ai.server";

export const dynamic = "force-dynamic";
/** 서버에 AI가 설정되어 있는지 (키 값은 노출하지 않음). ?probe=1 이면 실제 연결 확인 */
export async function GET(req: Request) {
  const serverAi = activeProvider(req.headers) !== null;
  if (new URL(req.url).searchParams.get("probe") === "1") return NextResponse.json({ serverAi, probe: await probeServerAi(req.headers) });
  return NextResponse.json({ serverAi });
}
