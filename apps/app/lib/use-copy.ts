"use client";

import { useEffect, useState } from "react";

export type CopyState = "idle" | "copied" | "blocked";

/** Browsers refuse the clipboard in some in-app views and without a permission. The caller then shows the text itself. */
export function useCopy(text: string): [CopyState, () => Promise<void>] {
  const [state, setState] = useState<CopyState>("idle");
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 4000);
    return () => clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("blocked");
    }
  }
  return [state, copy];
}
