import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { workspaces } from "@popupkit/db";
import { eq } from "drizzle-orm";
import { getStripe } from "@/lib/stripe";

export const dynamic = "force-dynamic";

const checkoutSchema = z.object({
  plan: z.enum(["pro", "business"]),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const result = checkoutSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { plan, successUrl, cancelUrl } = result.data;

  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, session.user.id))
    .limit(1);

  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const stripe = getStripe();

  // Determine price ID based on plan
  const priceId =
    plan === "pro"
      ? (process.env.STRIPE_PRICE_PRO ?? "price_pro_placeholder")
      : (process.env.STRIPE_PRICE_BUSINESS ?? "price_business_placeholder");

  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const checkoutSession = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url:
      successUrl ?? `${appUrl}/dashboard?checkout=success`,
    cancel_url: cancelUrl ?? `${appUrl}/dashboard/billing?checkout=cancel`,
    metadata: {
      workspaceId: workspace.id,
      plan,
    },
    ...(session.user.email ? { customer_email: session.user.email } : {}),
  });

  return NextResponse.json({ url: checkoutSession.url, sessionId: checkoutSession.id });
}
