import { PreviewShell } from "@/components/preview-shell";
import { PlanCheckout } from "@/components/plan-checkout";
import { PRICE_FALLBACK, planCatalog } from "@/lib/plan";

export const dynamic = "force-dynamic";

export default function BillingPreview() {
  return (
    <PreviewShell>
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Plans & billing</h1>
          <p className="mt-2 text-sm leading-6 text-nc-muted">You are on Free. One persona is included.</p>
        </div>
        <article className="panel p-5">
          <h2 className="font-display text-2xl">Free</h2>
          <p className="mt-2 text-sm text-nc-muted">One public card at your username. Always included.</p>
        </article>
        <PlanCheckout
          ready={false}
          publishableKey=""
          limits={{ pro: planCatalog().pro.cards, ultra: planCatalog().ultra.cards }}
          prices={{
            proMonth: PRICE_FALLBACK.pro.month,
            proYear: PRICE_FALLBACK.pro.year,
            ultraMonth: PRICE_FALLBACK.ultra.month,
            ultraYear: PRICE_FALLBACK.ultra.year,
          }}
        />
      </div>
    </PreviewShell>
  );
}
