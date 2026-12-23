import Link from "next/link";
import { legalPages, type LegalPage } from "@/lib/legal";

export function LegalDocument({ page }: { page: LegalPage }) {
  return (
    <main id="content" className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="font-display text-4xl font-semibold">{page.title}</h1>
      {page.sections.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="font-display text-2xl">{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className="mt-3 text-sm leading-6 text-nc-muted">{paragraph}</p>
          ))}
        </section>
      ))}
      <p className="mt-8 text-sm text-nc-muted">
        <Link className="inline-block py-1" href="/privacy">Privacy</Link>
        {" · "}
        <Link className="inline-block py-1" href="/terms">Terms</Link>
        {" · "}
        <Link className="inline-block py-1" href="/cookies">Cookies</Link>
        {" · "}
        <Link className="inline-block py-1" href="/acceptable-use">Acceptable use</Link>
      </p>
    </main>
  );
}

export function pageByPath(path: string): LegalPage {
  const page = legalPages.find((item) => item.path === path);
  if (!page) throw new Error("missing legal page");
  return page;
}
