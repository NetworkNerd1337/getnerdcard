"use client";

import { CopyResult } from "@/components/copy-result";
import { useCopy } from "@/lib/use-copy";

export function CopyLink({ url }: { url: string }) {
  const [state, copy] = useCopy(url);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-ghost" onClick={copy}>{state === "copied" ? "Copied" : "Copy link"}</button>
      <CopyResult state={state} url={url} />
    </div>
  );
}
