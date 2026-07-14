"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/app/pokemons/useTheme";

// Overlay wrapper for the intercepted detail route. Closing returns to the list
// via router.back() (soft nav — list scroll position is preserved).
export default function Modal({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [, T] = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.back();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        style={{ background: "rgba(20,17,15,.55)" }}
        onClick={() => router.back()}
      />
      <div
        className="fixed inset-y-0 right-0 z-[41] flex w-[min(460px,100%)] flex-col border-l-[5px] border-[#14110f]"
        style={{
          background: T.panel,
          boxShadow: "-10px 0 0 rgba(0,0,0,.25)",
          animation: "pdxSlide .22s steps(6)",
        }}
      >
        {children}
      </div>
      <style jsx global>{`
        @keyframes pdxSlide { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </>
  );
}
