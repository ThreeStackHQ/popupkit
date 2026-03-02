import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, Check, X, ChevronDown } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing — PopupKit",
  description:
    "Simple, transparent pricing for PopupKit. Free plan available. Pro at $9/mo. Business at $29/mo.",
};

/* ─── Data ───────────────────────────────────────────────── */
type FeatureValue = boolean | string;
interface PlanDetails {
  name: string;
  price: string;
  period: string;
  desc: string;
  features: string[];
  cta: string;
  href: string;
  highlighted: boolean;
}
interface ComparisonRow {
  feature: string;
  free: FeatureValue;
  pro: FeatureValue;
  business: FeatureValue;
}

const PLANS: PlanDetails[] = [
  {
    name: "Free",
    price: "$0",
    period: "",
    desc: "Get started with no credit card",
    features: ["1 site", "1,000 views/mo", "2 active popups", "Basic analytics", "Community support"],
    cta: "Start Free",
    href: "/signup",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    desc: "For growing indie projects",
    features: ["5 sites", "50,000 views/mo", "Unlimited popups", "A/B Testing", "Exit intent", "Full analytics", "Email support"],
    cta: "Start Pro Trial",
    href: "/signup",
    highlighted: true,
  },
  {
    name: "Business",
    price: "$29",
    period: "/mo",
    desc: "For production SaaS",
    features: ["Unlimited sites", "Unlimited views", "Everything in Pro", "REST API access", "Priority support", "Custom CSS", "SLA"],
    cta: "Get Business",
    href: "/signup",
    highlighted: false,
  },
];

const COMPARISON_ROWS: ComparisonRow[] = [
  { feature: "Views / month", free: "1,000", pro: "50,000", business: "Unlimited" },
  { feature: "Sites", free: "1", pro: "5", business: "Unlimited" },
  { feature: "Active Popups", free: "2", pro: "Unlimited", business: "Unlimited" },
  { feature: "A/B Testing", free: false, pro: true, business: true },
  { feature: "Exit Intent", free: false, pro: true, business: true },
  { feature: "Analytics", free: "Basic", pro: "Full", business: "Full" },
  { feature: "API Access", free: false, pro: false, business: true },
  { feature: "Custom CSS", free: false, pro: false, business: true },
  { feature: "Support", free: "Community", pro: "Email", business: "Priority" },
];

const FAQS = [
  {
    q: "Can I cancel anytime?",
    a: "Yes, absolutely. Cancel from your account settings at any time. Your subscription stays active until the end of the billing period — no partial refunds, no questions asked.",
  },
  {
    q: "What happens if I downgrade?",
    a: "When you downgrade, your popups will keep running until the end of your billing period. After that, only the features available on your new plan will remain active. Your data is never deleted.",
  },
  {
    q: "Can I get a higher view limit?",
    a: "Yes! Contact us at hello@threestack.io and we'll set up a custom plan that fits your traffic needs.",
  },
  {
    q: "Does the API support webhooks?",
    a: "The REST API on the Business plan gives you read/write access to popups, variants, and analytics. Webhooks for conversion events are on our roadmap — sign up to get notified.",
  },
  {
    q: "What kind of support do I get?",
    a: "Free users get community support via GitHub Discussions. Pro gets email support with 24h response time. Business gets priority support with same-day response and a dedicated Slack channel.",
  },
];

/* ─── Sub-components ─────────────────────────────────────── */
function CellValue({ v }: { v: FeatureValue }) {
  if (typeof v === "boolean") {
    return v ? (
      <Check className="w-4 h-4 text-emerald-400 mx-auto" />
    ) : (
      <X className="w-4 h-4 text-white/20 mx-auto" />
    );
  }
  return <span className="text-sm text-white/70">{v}</span>;
}

function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group rounded-xl bg-white/5 border border-white/10 overflow-hidden">
      <summary className="flex items-center justify-between px-5 py-4 cursor-pointer list-none">
        <span className="text-sm font-medium text-white">{q}</span>
        <ChevronDown className="w-4 h-4 text-white/40 group-open:rotate-180 transition-transform flex-shrink-0" />
      </summary>
      <div className="px-5 pb-4">
        <p className="text-sm text-white/50 leading-relaxed">{a}</p>
      </div>
    </details>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function PricingPage() {
  return (
    <div className="bg-[#0a0a0a] text-white min-h-screen">
      {/* Header */}
      <header className="border-b border-white/5 bg-[#0a0a0a]">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#7c3aed] flex items-center justify-center">
              <Megaphone className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-white text-sm">PopupKit</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-white/50 hover:text-white transition-colors">Log in</Link>
            <Link href="/signup" className="px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors">
              Sign Up Free
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-16">
        {/* ── Hero text ── */}
        <div className="text-center mb-14">
          <h1 className="text-4xl font-bold text-white mb-3">Simple, Honest Pricing</h1>
          <p className="text-white/40">No hidden fees. No usage surprises. Cancel anytime.</p>
        </div>

        {/* ── Plan cards ── */}
        <div className="grid md:grid-cols-3 gap-5 mb-16">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 flex flex-col border ${
                plan.highlighted
                  ? "border-[#7c3aed] bg-[#7c3aed]/8 shadow-[0_0_40px_rgba(124,58,237,0.15)]"
                  : "border-white/10 bg-white/3"
              }`}
            >
              {plan.highlighted && (
                <div className="mb-3">
                  <span className="px-2.5 py-1 rounded-full bg-[#7c3aed] text-white text-xs font-semibold">Most Popular</span>
                </div>
              )}
              <h2 className="text-base font-semibold text-white mb-1">{plan.name}</h2>
              <p className="text-xs text-white/40 mb-4">{plan.desc}</p>
              <div className="flex items-baseline gap-1 mb-5">
                <span className="text-3xl font-bold text-white">{plan.price}</span>
                <span className="text-white/40 text-sm">{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-6 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-white/60">
                    <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`w-full text-center py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  plan.highlighted
                    ? "bg-[#7c3aed] text-white hover:bg-[#6d28d9]"
                    : "bg-white/10 text-white/70 hover:bg-white/15"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* ── Comparison table ── */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Full Feature Comparison</h2>
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-white/3 border-b border-white/10">
                  <th className="text-left px-5 py-3.5 text-xs font-medium text-white/40 uppercase tracking-wide">Feature</th>
                  <th className="px-5 py-3.5 text-center text-xs font-medium text-white/40 uppercase tracking-wide">Free</th>
                  <th className="px-5 py-3.5 text-center">
                    <span className="text-[#a78bfa] font-bold text-xs uppercase tracking-wide">Pro</span>
                  </th>
                  <th className="px-5 py-3.5 text-center text-xs font-medium text-white/40 uppercase tracking-wide">Business</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, i) => (
                  <tr
                    key={row.feature}
                    className={`border-b border-white/5 ${i === COMPARISON_ROWS.length - 1 ? "border-b-0" : ""}`}
                  >
                    <td className="px-5 py-3.5 text-white/60">{row.feature}</td>
                    <td className="px-5 py-3.5 text-center"><CellValue v={row.free} /></td>
                    <td className="px-5 py-3.5 text-center bg-[#7c3aed]/5"><CellValue v={row.pro} /></td>
                    <td className="px-5 py-3.5 text-center"><CellValue v={row.business} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── FAQ ── */}
        <div className="max-w-2xl mx-auto mb-16">
          <h2 className="text-2xl font-bold text-white mb-6 text-center">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((faq) => (
              <FaqItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </div>

        {/* ── CTA ── */}
        <div className="text-center rounded-2xl bg-[#7c3aed]/10 border border-[#7c3aed]/20 py-12 px-6">
          <h2 className="text-2xl font-bold text-white mb-2">Ready to convert more visitors?</h2>
          <p className="text-white/40 mb-6 text-sm">Start for free. Upgrade when you grow.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/signup"
              className="px-6 py-3 rounded-xl bg-[#7c3aed] text-white font-medium hover:bg-[#6d28d9] transition-colors"
            >
              Start Free
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:text-white hover:border-white/20 transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
