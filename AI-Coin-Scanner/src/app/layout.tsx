import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { SettingsInit } from "@/components/Settings";
import { PwaRegister } from "@/components/PwaRegister";

export const metadata: Metadata = {
  title: "AI 동전 감정소",
  description: "잠자고 있는 동전의 가치를 발견하세요. 사진 한 장으로 대한민국 동전의 연도·희귀도·예상 판매가를 확인합니다.",
  applicationName: "AI 동전 감정소",
  appleWebApp: { capable: true, title: "동전 감정소", statusBarStyle: "default" },
  icons: { icon: "/icons/logo-main.svg", apple: "/icons/app-icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#101C2E", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body className="min-h-dvh antialiased">
        <SettingsInit />
        <PwaRegister />
        <div className="mx-auto min-h-dvh max-w-md">{children}</div>
        <BottomNav />
      </body>
    </html>
  );
}
