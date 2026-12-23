"use client";

import { CopyResult } from "@/components/copy-result";
import { useCopy } from "@/lib/use-copy";

export function ShareButton({ url }: { url: string }) {
  const [state, copy] = useCopy(url);
  return (
    <>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={async () => {
          if (navigator.share) {
            try {
              await navigator.share({ url, title: "NerdCard" });
              return;
            } catch (error) {
              // Closing the share sheet is a choice. Any other failure falls back to copying.
              if (error instanceof Error && error.name === "AbortError") return;
            }
          }
          await copy();
        }}
      >
        {state === "copied" ? "Link copied" : "Share"}
      </button>
      <CopyResult state={state} url={url} />
    </>
  );
}
