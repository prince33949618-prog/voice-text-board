"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function Header({ title, back = true, right }: { title: string; back?: boolean; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 bg-ivory/90 px-2 backdrop-blur">
      {back ? (
        <button onClick={() => (history.length > 1 ? router.back() : router.push("/"))} className="grid size-11 place-items-center rounded-full active:bg-navy/5" aria-label="뒤로">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
      ) : (
        <Link href="/" className="px-2 font-extrabold">AI 동전 감정소</Link>
      )}
      <h1 className="flex-1 truncate text-[17px] font-bold">{back ? title : ""}</h1>
      {right}
    </header>
  );
}
