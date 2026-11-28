import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 업로드 사진은 서버에 저장하지 않고 분석 후 폐기합니다 (PRD 9장).
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
