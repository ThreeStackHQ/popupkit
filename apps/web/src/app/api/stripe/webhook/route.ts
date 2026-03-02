import { NextRequest, NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { workspaces, subscriptions } from "@popupkit/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

type PlanTier = "free" | "pro" | "business";
type SubStatus = "active" | "canceled" | "past_due" | "trialing";

async function handleSubscriptionUpsert(subscription: Stripe.Subscription) {
  const meta = subscription.metadata as Record<string, string>;
  const workspaceId = meta.workspaceId ?? "";

  if (!workspaceId) {
    console.warn("[stripe/webhook] No workspaceId in subscription metadata");
    return;
  }

  const priceId = subscription.items.data[0]?.price.id ?? "";
  const pricePro = process.env.STRIPE_PRICE_PRO ?? "";
  const priceBusiness = process.env.STRIPE_PRICE_BUSINESS ?? "";

  const tier: PlanTier =
    priceId === pricePro
      ? "pro"
      : priceId === priceBusiness
      ? "business"
      : "free";

  const rawStatus = subscription.status;
  const validStatuses: SubStatus[] = [
    "active",
    "canceled",
    "past_due",
    "trialing",
  ];
  const status: SubStatus = validStatuses.includes(rawStatus as SubStatus)
    ? (rawStatus as SubStatus)
    : "active";

  // current_period_end is a Unix timestamp in Stripe SDK v16
  const periodEndTimestamp = (
    subscription as unknown as { current_period_end: number }
  ).current_period_end;
  const currentPeriodEnd = new Date(periodEndTimestamp * 1000);

  const stripeCustomerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  const existing = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(eq(subscriptions.workspaceId, workspaceId))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(subscriptions)
      .set({ tier, status, stripePriceId: priceId, currentPeriodEnd })
      .where(eq(subscriptions.workspaceId, workspaceId));
  } else {
    await db.insert(subscriptions).values({
      workspaceId,
      stripeCustomerId,
      stripePriceId: priceId,
      tier,
      status,
      currentPeriodEnd,
    });
  }

  // Update workspace plan
  await db
    .update(workspaces)
    .set({ plan: tier })
    .where(eq(workspaces.id, workspaceId));
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const meta = subscription.metadata as Record<string, string>;
  const workspaceId = meta.workspaceId ?? "";
  if (!workspaceId) return;

  await db
    .update(subscriptions)
    .set({ tier: "free", status: "canceled" })
    .where(eq(subscriptions.workspaceId, workspaceId));

  await db
    .update(workspaces)
    .set({ plan: "free" })
    .where(eq(workspaces.id, workspaceId));
}

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "";

  const body = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error("[stripe/webhook] Signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await handleSubscriptionUpsert(
          event.data.object as Stripe.Subscription
        );
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(
          event.data.object as Stripe.Subscription
        );
        break;
      default:
        break;
    }
  } catch (err) {
    console.error("[stripe/webhook] Handler error:", err);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}
