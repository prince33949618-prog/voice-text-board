import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AI 동전 감정소",
    short_name: "동전 감정소",
    description: "잠자고 있는 동전의 가치를 발견하세요.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5EF",
    theme_color: "#101C2E",
    lang: "ko",
    icons: [
      { src: "/icons/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/app-icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
