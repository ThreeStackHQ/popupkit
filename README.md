# PopupKit 🎯

Behavioral popup overlays for indie SaaS — exit intent, lead capture, and conversion nudges at 1/5th the price of OptinMonster.

## Features

- **Exit Intent** — Detect when visitors are about to leave
- **Behavioral Triggers** — Scroll %, time on page, element click, URL targeting
- **A/B Variants** — Traffic-weighted variants with Bayesian significance scoring
- **1 Script Tag** — `<script src="cdn.threestack.io/popupkit/widget.min.js" data-key="pk_live_xxx">`
- **Analytics** — Views, conversions, CTR per popup and variant

## Pricing

| Plan | Price | Popups | Views/mo |
|------|-------|--------|----------|
| Free | $0 | 2 | 10K |
| Pro | $9/mo | Unlimited | 100K |
| Business | $19/mo | Unlimited | 1M |

## Monorepo Structure

```
popupkit/
  apps/web/         # Next.js 14 App Router
  packages/db/      # @popupkit/db (Drizzle ORM schema)
  packages/widget/  # @popupkit/widget (vanilla JS <4KB)
```

## Tech Stack

- **Next.js 14** App Router + TypeScript strict
- **PostgreSQL** + Drizzle ORM
- **Vanilla JS** widget (no dependencies, <4KB gzipped)
- **Stripe** billing + **Resend** for email (future)
- **TailwindCSS** + orange (#f97316) brand

## Getting Started

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

## Environment Variables

```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=...
NEXTAUTH_URL=http://localhost:3000
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_...
RESEND_API_KEY=re_...
```

## Competitors

- OptinMonster: $16-49/mo
- Hello Bar: $29/mo
- Sleeknote: $49+/mo
- Privy: $15+/mo

**PopupKit: $9/mo with statistical A/B testing included.**

---

Built by [ThreeStack](https://threestack.io) 🧡
