import { NextResponse, type NextRequest } from "next/server";

/** /admin 별도 인증 (Basic). ADMIN_PASSWORD 가 없으면 관리자 화면을 열지 않는다. */
export function middleware(req: NextRequest) {
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass) return new NextResponse("관리자 비밀번호(ADMIN_PASSWORD)가 설정되지 않았습니다.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  const auth = req.headers.get("authorization") ?? "";
  const [scheme, encoded] = auth.split(" ");
  if (scheme === "Basic" && encoded) {
    const [user, pwd] = atob(encoded).split(":");
    if (user === (process.env.ADMIN_USER || "admin") && pwd === pass) return NextResponse.next();
  }
  return new NextResponse("인증이 필요합니다.", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="coin-admin", charset="UTF-8"' } });
}

export const config = { matcher: ["/admin/:path*"] };
