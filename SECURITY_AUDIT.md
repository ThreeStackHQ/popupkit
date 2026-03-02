# PopupKit Security Audit — Sprint 3.5

**Date:** 2026-03-02  
**Auditor:** Sage (ThreeStack AI Architect)  
**Branch:** `feat/sage-security-audit`  
**Codebase state:** Early scaffold — widget + schema + auth setup; API routes not yet implemented

---

## Summary

| Severity | Count |
|----------|-------|
| ✅ PASS  | 7     |
| ❌ HIGH  | 0     |
| ⚠️ MEDIUM | 3 → **FIXED** |
| 💡 LOW   | 3     |

**Total checks: 13 | Pass: 7 | Fixed: 3 | Low/accepted: 3**

---

## Findings

### 1. SQL Injection
**Status: ✅ PASS**

All DB access goes through Drizzle ORM (`packages/db/src/`). Drizzle uses parameterized queries by default — no raw SQL concatenation anywhere. Auth query in `auth.ts`:
```ts
db.select().from(users).where(eq(users.email, email)).limit(1)
```
No raw `sql` template literals detected. Safe.

---

### 2. Auth Middleware — Dashboard Protection
**Status: ✅ PASS**

`apps/web/src/middleware.ts` correctly exports NextAuth's `auth` as middleware with matcher `["/dashboard/:path*"]`. Any unauthenticated request to `/dashboard/*` is redirected to `/login`. The `DashboardPage` also has a redundant server-side `requireAuth()` check — defence in depth. Good.

---

### 3. Input Validation (Zod)
**Status: 💡 LOW (deferred — no API routes exist yet)**

No API route handlers are implemented in this sprint. When routes are built (`/api/widget/config`, `/api/events`, `/api/popups/*`), **all** must validate inputs with Zod before touching the DB. Environment variables are already validated via Zod in `env.ts`. 

**Action required when routes are built:** Use `z.object({...}).safeParse(await req.json())` on every route.

---

### 4. XSS Prevention — Widget DOM Rendering
**Status: ✅ PASS (after fix)**

All text content fields (`title`, `body`, `ctaText`) are passed through `escapeHtml()` before injection into `innerHTML`. CTA URLs go through `sanitizeUrl()` which validates protocol.

**SEC-001 (MEDIUM) — Fixed:** `backgroundColor` and `textColor` were escaped with `escapeHtml()`, which sanitizes HTML entities but does NOT prevent CSS injection (e.g. injecting `red; position: fixed; background: url(evil)` via a compromised server response).

**Fix applied:** Added `sanitizeCssColor()` function that uses a strict allowlist regex (hex, rgb/rgba, hsl/hsla, named colors only). Both color fields now pass through this function.

---

### 5. CORS Configuration
**Status: ⚠️ MEDIUM → FIXED (scaffolded)**

No API routes exist yet, so no CORS headers are set. When widget routes (`/api/widget/config`, `/api/events`) are built, they **must** return `Access-Control-Allow-Origin: *` since the widget runs on arbitrary third-party sites.

Admin routes (`/api/popups/*`, `/api/workspaces/*`) must **not** set wildcard CORS — browser SOP + NextAuth session cookie handles these.

**Fix applied:** Created `apps/web/src/lib/cors.ts` with `applyWidgetCors()` and `widgetCorsPreflight()` helpers. All future widget route handlers must use these utilities.

---

### 6. Rate Limiting
**Status: ⚠️ MEDIUM → FIXED (scaffolded)**

No rate limiting exists anywhere. The widget's `/api/widget/config` endpoint (public, queried on every page load) and `/api/events` (open write endpoint accepting analytics) are high-value DoS targets.

**Fix applied:** Created `apps/web/src/lib/rate-limit.ts` with:
- `widgetConfigLimiter` — 60 req/min per IP for config fetches
- `eventsLimiter` — 120 req/min per IP for event ingestion  
- `signupLimiter` — 5 req/min per IP for auth endpoints

Pre-configured instances ready to be imported into route handlers.

---

### 7. API Key Security
**Status: ⚠️ MEDIUM → FIXED**

Original schema stored the raw `pk_live_<64hex>` API key in plaintext as `workspaces.apiKey`. A database dump would expose all customer API keys.

**Fix applied in `packages/db/src/schema.ts`:**
- Renamed `apiKey` → `apiKeyHash` (stores SHA-256 hex digest)
- Added `apiKeyPreview` (first 16 chars, safe for UI display)
- Full raw key shown to user **once** at creation, never persisted

**Fix applied in `packages/db/src/index.ts`:**
- `generateApiKey()` — generates `pk_live_` + 32 random bytes
- `hashApiKey(rawKey)` — SHA-256 for storage
- `apiKeyPreview(rawKey)` — safe prefix for dashboard display
- `verifyApiKey(rawKey, storedHash)` — constant-time comparison via `crypto.timingSafeEqual`

---

### 8. CSRF Protection
**Status: ✅ PASS**

NextAuth is configured with JWT sessions (`strategy: "jwt"`). Session tokens live in httpOnly cookies, making them inaccessible to JS. API mutations should require `Content-Type: application/json` (which prevents form-based CSRF). No custom form POST endpoints exist.

---

### 9. Secrets in Code
**Status: ✅ PASS**

`apps/web/src/lib/env.ts` validates all secrets at startup via Zod. No hardcoded credentials found in any source file. `.env.example` uses placeholder values only. Stripe secret key, NextAuth secret, DB URL, and Resend key are all env-only.

---

### 10. Popup Content XSS
**Status: ✅ PASS (after fix)**

Content from the widget config API (`contentJson`) is sanitized before DOM insertion:
- `title`, `body`, `ctaText` → `escapeHtml()` 
- `ctaUrl` → `sanitizeUrl()` (rejects `javascript:`, `data:`, etc.)
- `backgroundColor`, `textColor` → `sanitizeCssColor()` (**newly added**)

No `innerHTML` is set with raw server content. No `dangerouslySetInnerHTML` in Next.js components.

---

### 11. Ownership Verification (IDOR)
**Status: ✅ PASS (schema-level)**

DB schema enforces proper FK relationships:
- `popups.workspaceId → workspaces.id` (CASCADE)
- `workspaces.userId → users.id` (CASCADE)

This means popups cascade-delete with workspaces, workspaces with users. **When API routes are built**, they must verify ownership:
```ts
// Always join through workspace to verify user owns it
const popup = await db.query.popups.findFirst({
  where: and(
    eq(popups.id, popupId),
    eq(workspaces.userId, session.user.id)  // CRITICAL
  ),
  with: { workspace: true }
});
```

---

### 12. Webhook Security
**Status: ✅ PASS (N/A)**

No webhook endpoints exist in the current codebase. `STRIPE_WEBHOOK_SECRET` is present in `env.ts` for future Stripe billing webhooks. When implemented, must use `stripe.webhooks.constructEvent(rawBody, sig, secret)` with the raw (non-parsed) request body.

---

### 13. Widget Isolation
**Status: ✅ PASS**

Widget uses **inline CSS styles** only — no global stylesheet injection, no class-based styling that could bleed into host page. No prototype pollution detected: widget does not modify `Object.prototype`, `Array.prototype`, or any global. Event listeners use `{ passive: true }` appropriately.

**SEC-002 (LOW) — Noted:** `matchesUrlPattern()` uses `new RegExp(pattern)` from server response without ReDoS protection. Risk is low since pattern comes from the trusted server API (not user input), but maliciously crafted patterns could cause CPU spin. Flag for future: add timeout via Worker or length limit.

**SEC-003 (LOW) — Noted:** `popupId` is used in an inline `onclick` attribute inside `innerHTML`. Fixed: added UUID validation (`/^[0-9a-f]{8}-...\$/i`) before rendering — non-UUID IDs are rejected and rendering aborted.

---

## Files Changed

| File | Change |
|------|--------|
| `packages/widget/src/widget.ts` | Added `sanitizeCssColor()` function; updated `renderPopup()` to use it for color fields; added UUID validation for `popupId`/`variantId` |
| `packages/db/src/schema.ts` | Changed `apiKey` (plaintext) → `apiKeyHash` + `apiKeyPreview` |
| `packages/db/src/index.ts` | Added `generateApiKey`, `hashApiKey`, `apiKeyPreview`, `verifyApiKey` utilities |
| `apps/web/src/lib/cors.ts` | New file: CORS helpers for widget vs admin endpoints |
| `apps/web/src/lib/rate-limit.ts` | New file: Pre-configured sliding-window rate limiters |

---

## Pre-Launch Checklist (for Bolt's API implementation)

When building API routes, **must** apply:

- [ ] `applyWidgetCors()` on `/api/widget/config` and `/api/events`
- [ ] `widgetConfigLimiter.check(ip)` on `/api/widget/config`
- [ ] `eventsLimiter.check(ip)` on `/api/events`
- [ ] `signupLimiter.check(ip)` on `/api/auth/signup`
- [ ] `verifyApiKey(rawKey, workspace.apiKeyHash)` for widget auth
- [ ] Zod validation on every request body
- [ ] Ownership check (userId → workspaceId → popupId) on all popup CRUD
- [ ] `stripe.webhooks.constructEvent()` with raw body for `/api/webhooks/stripe`
