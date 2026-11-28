import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 저장소 루트에 다른 앱의 package-lock.json 이 있어 작업 루트를 이 폴더로 고정합니다.
  outputFileTracingRoot: path.join(__dirname),
  // 업로드 사진은 서버에 저장하지 않고 분석 후 폐기합니다 (PRD 9장).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
