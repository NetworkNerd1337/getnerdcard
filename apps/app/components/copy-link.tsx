"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost mt-3"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setDone(true);
      }}
    >
      {done ? "Copied" : "Copy link"}
    </button>
  );
}
