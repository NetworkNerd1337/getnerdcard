import { handleBillingEvent, type BillingEvent } from "@/lib/card-policy";
import { dbBillingStore } from "@/lib/billing-store";
import { planForPrice } from "@/lib/plan";
import { stripe } from "@/lib/billing";

export const dynamic = "force-dynamic";

function idOf(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return null;
}

function mapEvent(event: { id: string; type: string; data: { object: Record<string, unknown> } }): BillingEvent {
  const object = event.data.object;
  const metadata = object.metadata && typeof object.metadata === "object" ? (object.metadata as Record<string, unknown>) : {};
  const userId = typeof metadata.userId === "string" ? metadata.userId : null;
  if (event.type.startsWith("invoice.")) {
    const parent = object.parent && typeof object.parent === "object"
      ? (object.parent as { subscription_details?: { subscription?: unknown } })
      : null;
    return {
      id: event.id,
      type: event.type,
      userId,
      customerId: idOf(object.customer),
      subscriptionId: idOf(object.subscription) ?? idOf(parent?.subscription_details?.subscription),
      priceId: null,
      status: null,
      cancelAtPeriodEnd: false,
      periodEnd: null,
    };
  }
  const items = object.items && typeof object.items === "object" ? (object.items as { data?: { price?: unknown; current_period_end?: number }[] }) : {};
  const first = items.data?.[0];
  const priceId = idOf(first?.price);
  const period = typeof first?.current_period_end === "number" ? first.current_period_end : null;
  return {
    id: event.id,
    type: event.type,
    userId,
    customerId: idOf(object.customer),
    subscriptionId: typeof object.id === "string" ? object.id : null,
    priceId,
    status: typeof object.status === "string" ? object.status : null,
    cancelAtPeriodEnd: object.cancel_at_period_end === true,
    periodEnd: period,
  };
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const client = stripe();
  if (!secret || !client) return Response.json({ received: false }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ received: false }, { status: 400 });
  const payload = await request.text();
  let event: { id: string; type: string; data: { object: Record<string, unknown> } };
  try {
    event = client.webhooks.constructEvent(payload, signature, secret) as unknown as typeof event;
  } catch {
    return Response.json({ received: false }, { status: 400 });
  }
  try {
    await handleBillingEvent(mapEvent(event), dbBillingStore(), (priceId) => planForPrice(priceId));
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error && error.code ? String(error.code) : "unknown";
    console.error(JSON.stringify({ level: "error", message: "stripe webhook failed", code }));
    return Response.json({ received: false }, { status: 500 });
  }
  return Response.json({ received: true });
}
