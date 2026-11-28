import { NextResponse } from "next/server";
import { activeProvider } from "@/lib/ai.server";

export const dynamic = "force-dynamic";
/** 서버에 AI 키가 설정되어 있는지 (키 값은 노출하지 않음) */
export function GET() {
  return NextResponse.json({ serverAi: activeProvider() !== null });
}
