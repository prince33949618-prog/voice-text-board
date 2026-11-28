"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: "M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  lookup: "M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4.3-4.3",
  catalog: "M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zm0 0v16M8 7h7",
  vault: "M4 7h16v13H4zM4 7l2-4h12l2 4M9 12h6",
};
const items = [
  { href: "/", label: "홈", d: I.home },
  { href: "/lookup", label: "시세 조회", d: I.lookup },
  { href: "/scan", label: "감정", d: "" },
  { href: "/catalog", label: "도감", d: I.catalog },
  { href: "/vault", label: "보관함", d: I.vault },
];

export function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/scan") || path.startsWith("/admin")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-navy/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map((it) => {
          const active = it.href === "/" ? path === "/" : path.startsWith(it.href);
          if (it.href === "/scan")
            return (
              <li key={it.href} className="grid place-items-center">
                <Link href="/scan" aria-label="AI 동전 감정 시작" className="-mt-6 grid size-16 place-items-center rounded-full bg-navy text-gold shadow-lg ring-4 ring-ivory">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 8V6a2 2 0 012-2h2M16 4h2a2 2 0 012 2v2M20 16v2a2 2 0 01-2 2h-2M8 20H6a2 2 0 01-2-2v-2" /><circle cx="12" cy="12" r="4" /></svg>
                </Link>
              </li>
            );
          return (
            <li key={it.href}>
              <Link href={it.href} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-navy" : "text-navy/40"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={it.d} /></svg>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
