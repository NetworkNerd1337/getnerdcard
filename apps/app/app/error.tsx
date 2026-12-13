"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="content" className="page-shell mx-auto max-w-lg text-center" role="alert">
      <h1 className="page-title">Something went wrong</h1>
      <p className="mt-3 text-nc-muted">The page did not finish loading. Try again in a moment.</p>
      <button className="btn btn-primary mt-6" onClick={() => reset()}>Try again</button>
    </main>
  );
}
