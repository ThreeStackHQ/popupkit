import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone, MousePointerClick, BarChart2, Layers, Code2, Check, X, ArrowRight, Zap } from "lucide-react";

export const metadata: Metadata = {
  title: "PopupKit — Exit Intent & Conversion Popups for Indie SaaS",
  description:
    "Smart behavioral popups with exit intent, scroll triggers, and A/B testing. 1/5th the price of OptinMonster. Start free.",
  openGraph: {
    type: "website",
    title: "PopupKit — Convert More Visitors With Smart Popups",
    description:
      "Exit intent, scroll triggers, and A/B testing. 1/5th the price of OptinMonster.",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PopupKit — Smart Conversion Popups",
    description: "Exit intent, scroll triggers, and A/B testing. $9/mo.",
  },
};

/* ─── Data ───────────────────────────────────────────────── */
const STEPS = [
  { n: "01", title: "Install Widget", desc: "Add one script tag to your site. Works with any stack — React, Webflow, WordPress, plain HTML." },
  { n: "02", title: "Configure Triggers", desc: "Set exit intent, scroll depth, time on page, or element click triggers in the visual builder." },
  { n: "03", title: "Watch Conversions", desc: "Real-time analytics show views, conversions, and dismissals. A/B test to maximize your rate." },
];

const FEATURES = [
  { icon: Zap, title: "Exit Intent", desc: "Detect when a visitor is about to leave and show a compelling offer at the perfect moment." },
  { icon: Layers, title: "A/B Testing", desc: "Split traffic between variants, track conversion rates, and confidently pick the winner." },
  { icon: BarChart2, title: "Analytics", desc: "Per-popup views, conversions, and dismissal rates. Filter by date range. No third-party tools needed." },
  { icon: Code2, title: "No-code Builder", desc: "Visual drag-and-drop editor. Set triggers, display rules, and content without touching code." },
];

const COMPARISON = [
  { feature: "Monthly Price", popupkit: "$9/mo", optinmonster: "$49/mo", privy: "$45/mo" },
  { feature: "A/B Testing", popupkit: true, optinmonster: true, privy: true },
  { feature: "Exit Intent", popupkit: true, optinmonster: true, privy: true },
  { feature: "Analytics", popupkit: true, optinmonster: true, privy: true },
  { feature: "Custom CSS", popupkit: true, optinmonster: true, privy: false },
  { feature: "REST API", popupkit: true, optinmonster: false, privy: false },
];

const PRICING = [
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
    features: ["5 sites", "50,000 views/mo", "Unlimited popups", "A/B Testing", "Full analytics", "Exit intent", "Email support"],
    cta: "Start Pro Trial",
    href: "/signup",
    highlighted: true,
  },
  {
    name: "Business",
    price: "$29",
    period: "/mo",
    desc: "For production SaaS",
    features: ["Unlimited sites", "Unlimited views", "Everything in Pro", "REST API access", "Priority support", "Custom CSS"],
    cta: "Get Business",
    href: "/signup",
    highlighted: false,
  },
];

/* ─── Sub-components ─────────────────────────────────────── */
function CheckIcon() {
  return <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />;
}
function XIcon() {
  return <X className="w-4 h-4 text-white/20 flex-shrink-0" />;
}
function CellValue({ v }: { v: boolean | string }) {
  if (typeof v === "boolean") return v ? <CheckIcon /> : <XIcon />;
  return <span className="text-sm font-semibold text-white">{v}</span>;
}

/* ─── Page ───────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="bg-[#0a0a0a] text-white min-h-screen">
      {/* ── Sticky header ── */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0a0a0a]/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#7c3aed] flex items-center justify-center">
              <Megaphone className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-semibold text-white text-sm">PopupKit</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-white/50">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How it Works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-white/50 hover:text-white transition-colors hidden sm:block">
              Log in
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-lg bg-[#7c3aed] text-white text-sm font-medium hover:bg-[#6d28d9] transition-colors"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        {/* Glow */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[400px] rounded-full bg-[#7c3aed]/10 blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7c3aed]/15 border border-[#7c3aed]/20 text-xs text-[#a78bfa] font-medium mb-6">
            <Zap className="w-3 h-3" />
            No credit card required
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-5">
            Convert More Visitors
            <br />
            <span className="text-[#7c3aed]">With Smart Popups</span>
          </h1>

          <p className="text-lg text-white/50 max-w-xl mx-auto mb-8">
            Exit intent, scroll triggers, and A/B testing.{" "}
            <span className="text-white/70 font-medium">1/5th the price of OptinMonster.</span>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/signup"
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#7c3aed] text-white font-medium hover:bg-[#6d28d9] transition-colors"
            >
              Start Free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#how-it-works"
              className="flex items-center gap-2 px-6 py-3 rounded-xl border border-white/10 text-white/60 font-medium hover:text-white hover:border-white/20 transition-colors"
            >
              See Demo
            </a>
          </div>

          <p className="text-xs text-white/20 mt-4">Free plan available. No credit card needed.</p>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="max-w-5xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">How It Works</h2>
          <p className="text-white/40 text-sm">Get your first popup live in under 5 minutes.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map((step) => (
            <div key={step.n} className="rounded-2xl bg-white/3 border border-white/8 p-6">
              <div className="text-4xl font-black text-[#7c3aed]/30 mb-3">{step.n}</div>
              <h3 className="text-base font-semibold text-white mb-2">{step.title}</h3>
              <p className="text-sm text-white/40 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="bg-white/2 border-y border-white/5">
        <div className="max-w-5xl mx-auto px-4 py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">Everything You Need</h2>
            <p className="text-white/40 text-sm">Built for indie SaaS founders who want results without complexity.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl bg-[#0f0f0f] border border-white/8 p-5">
                <div className="w-9 h-9 rounded-xl bg-[#7c3aed]/15 flex items-center justify-center mb-3">
                  <f.icon className="w-4 h-4 text-[#a78bfa]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1.5">{f.title}</h3>
                <p className="text-xs text-white/40 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Comparison table ── */}
      <section className="max-w-5xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white mb-3">PopupKit vs The Rest</h2>
          <p className="text-white/40 text-sm">Same features. A fraction of the price.</p>
        </div>
        <div className="rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-white/3 border-b border-white/10">
                <th className="text-left px-5 py-3.5 text-white/40 font-medium text-xs uppercase tracking-wide">Feature</th>
                <th className="px-5 py-3.5 text-center">
                  <span className="text-[#a78bfa] font-bold text-sm">PopupKit</span>
                </th>
                <th className="px-5 py-3.5 text-center text-white/40 font-medium text-xs">OptinMonster</th>
                <th className="px-5 py-3.5 text-center text-white/40 font-medium text-xs">Privy</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row, i) => (
                <tr key={row.feature} className={`border-b border-white/5 ${i === COMPARISON.length - 1 ? "border-b-0" : ""}`}>
                  <td className="px-5 py-3.5 text-white/60 text-sm">{row.feature}</td>
                  <td className="px-5 py-3.5 text-center bg-[#7c3aed]/5">
                    <div className="flex justify-center"><CellValue v={row.popupkit} /></div>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <div className="flex justify-center"><CellValue v={row.optinmonster} /></div>
                  </td>
                  <td className="px-5 py-3.5 text-center">
                    <div className="flex justify-center"><CellValue v={row.privy} /></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="bg-white/2 border-y border-white/5">
        <div className="max-w-5xl mx-auto px-4 py-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">Simple, Honest Pricing</h2>
            <p className="text-white/40 text-sm">No hidden fees. Cancel anytime.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {PRICING.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-6 flex flex-col border transition-all ${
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
                <h3 className="text-base font-semibold text-white mb-1">{plan.name}</h3>
                <p className="text-xs text-white/40 mb-4">{plan.desc}</p>
                <div className="flex items-baseline gap-1 mb-5">
                  <span className="text-3xl font-bold text-white">{plan.price}</span>
                  <span className="text-white/40 text-sm">{plan.period}</span>
                </div>
                <ul className="space-y-2 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-white/60">
                      <CheckIcon />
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
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="max-w-5xl mx-auto px-4 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-[#7c3aed] flex items-center justify-center">
            <Megaphone className="w-3 h-3 text-white" />
          </div>
          <span className="text-sm text-white/40">PopupKit © {new Date().getFullYear()} ThreeStack</span>
        </div>
        <div className="flex items-center gap-5 text-xs text-white/30">
          <Link href="/pricing" className="hover:text-white/60 transition-colors">Pricing</Link>
          <Link href="/login" className="hover:text-white/60 transition-colors">Login</Link>
          <Link href="/signup" className="hover:text-white/60 transition-colors">Sign Up</Link>
        </div>
      </footer>
    </div>
  );
}
