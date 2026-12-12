"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="content" className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-semibold">Something went wrong</h1>
      <p className="mt-3 text-nc-muted">The page did not finish loading. Try again in a moment.</p>
      <button className="btn btn-primary mt-6" onClick={() => reset()}>Try again</button>
    </main>
  );
}
