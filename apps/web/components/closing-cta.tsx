import { SIGNUP_URL } from "@/lib/site";

export function ClosingCta() {
  return (
    <section className="py-4">
      <div className="panel rise flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h2 className="page-title">Put the card in their phone.</h2>
          <p className="mt-2 max-w-xl text-nc-muted">Create the free card, share the link, and let them save the contact. No app on their side.</p>
        </div>
        <a className="btn btn-primary shrink-0" href={SIGNUP_URL}>Create your free card</a>
      </div>
    </section>
  );
}
