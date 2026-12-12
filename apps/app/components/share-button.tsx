"use client";

export function ShareButton({ url }: { url: string }) {
  return (
    <button
      type="button"
      className="btn btn-ghost"
      onClick={async () => {
        if (navigator.share) {
          await navigator.share({ url, title: "NerdCard" }).catch(() => undefined);
          return;
        }
        await navigator.clipboard.writeText(url);
        alert("Link copied.");
      }}
    >
      Share
    </button>
  );
}
