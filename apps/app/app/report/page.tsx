import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportForm } from "@/components/report-form";
import { resolvePublic } from "@/lib/public-card";

export const metadata: Metadata = { title: "Report a card", robots: { index: false, follow: false } };

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ card?: string | string[] }> }) {
  const { card } = await searchParams;
  const [username = "", slug] = (typeof card === "string" ? card : "").split("/");
  const resolved = username ? await resolvePublic(username, slug) : null;
  if (!resolved) notFound();
  const { view } = resolved;
  return (
    <main id="content" className="page-shell mx-auto w-full max-w-lg">
      <h1 className="page-title">Report this card</h1>
      <p className="mt-2 text-sm text-nc-muted">
        You are reporting <Link className="text-nc-cyan" href={`/${view.username}/${view.slug}`}>{view.name}</Link>. The <Link className="text-nc-cyan" href="/acceptable-use">Acceptable Use page</Link> says what a card must not do.
      </p>
      <ReportForm username={view.username} slug={view.slug} />
    </main>
  );
}
