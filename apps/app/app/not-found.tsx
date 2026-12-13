import Link from "next/link";

export default function NotFound() {
  return (
    <main id="content" className="page-shell mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-nc-cyan">404</p>
      <h1 className="page-title mt-3">That card is not here</h1>
      <p className="mt-3 text-nc-muted">The username is unknown, or the profile is not public.</p>
      <Link className="btn btn-primary mt-6" href="/">Back home</Link>
    </main>
  );
}
