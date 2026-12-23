import type { CopyState } from "@/lib/use-copy";

/** Always in the page, because screen readers announce a change inside a live region, not a new region. */
export function CopyResult({ state, url }: { state: CopyState; url: string }) {
  return (
    <span role="status" className={state === "blocked" ? "basis-full break-all text-sm" : "sr-only"}>
      {state === "copied" ? "Link copied." : state === "blocked" ? `Your browser blocked copying. Copy this link by hand: ${url}` : ""}
    </span>
  );
}
