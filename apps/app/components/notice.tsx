"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { noticeFrom } from "@/lib/notices";

function Toast() {
  const message = noticeFrom(useSearchParams().get("notice"));
  if (!message) return null;
  return (
    <div role="status" className="fixed bottom-4 left-1/2 z-50 w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border border-nc-line bg-nc-bg-2 px-4 py-3 text-sm shadow-[var(--shadow)]">
      {message}
    </div>
  );
}

export function Notice() {
  return (
    <Suspense fallback={null}>
      <Toast />
    </Suspense>
  );
}
