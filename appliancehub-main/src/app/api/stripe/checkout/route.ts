import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

// ─── Plan → Stripe Price configuration ───────────────────────────────────────
// Set STRIPE_SECRET_KEY in your .env.local.
// If you want to use Stripe's hosted checkout, create products/prices in your
// Stripe dashboard and paste the price IDs below; OR let this route create
// ad-hoc prices on the fly (useful for development).
//
// To use pre-created price IDs:
//   STRIPE_PRICE_STARTER=price_xxx
//   STRIPE_PRICE_GROWTH=price_yyy
//   STRIPE_PRICE_ENTERPRISE=price_zzz

const PLAN_CONFIG: Record<
  string,
  { name: string; amount: number; currency: string; interval: "month" | "year" }
> = {
  starter: {
    name: "Scana Starter",
    amount: 4900, // $49.00 in cents
    currency: "usd",
    interval: "month",
  },
  growth: {
    name: "Scana Growth",
    amount: 14900, // $149.00 in cents
    currency: "usd",
    interval: "month",
  },
  enterprise: {
    name: "Scana Enterprise",
    amount: 49900, // $499.00 in cents — placeholder, replace with real amount
    currency: "usd",
    interval: "month",
  },
};

export async function POST(req: NextRequest) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeKey) {
    return NextResponse.json(
      { error: "Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local." },
      { status: 500 }
    );
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2026-04-22.dahlia" });

  let body: { plan?: string; email?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const planKey = (body.plan ?? "starter").toLowerCase();
  const plan = PLAN_CONFIG[planKey];

  if (!plan) {
    return NextResponse.json({ error: `Unknown plan: ${planKey}` }, { status: 400 });
  }

  const origin = req.headers.get("origin") ?? "http://localhost:3000";

  try {
    // Check if pre-created price IDs are available via env vars
    const envPriceId =
      process.env[`STRIPE_PRICE_${planKey.toUpperCase()}`] ?? null;

    let priceId: string;

    if (envPriceId) {
      priceId = envPriceId;
    } else {
      // Create an ad-hoc price (handy during development)
      const product = await stripe.products.create({ name: plan.name });
      const price = await stripe.prices.create({
        unit_amount: plan.amount,
        currency: plan.currency,
        recurring: { interval: plan.interval },
        product: product.id,
      });
      priceId = price.id;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: body.email ?? undefined,
      allow_promotion_codes: true,
      subscription_data: {
        trial_period_days: 14,
        metadata: { plan: planKey },
      },
      success_url: `${origin}/dashboard?checkout=success&plan=${planKey}`,
      cancel_url: `${origin}/#pricing`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Stripe error";
    console.error("[stripe/checkout]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
