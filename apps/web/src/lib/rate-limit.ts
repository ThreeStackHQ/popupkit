/**
 * Lightweight in-process rate limiter for PopupKit API routes.
 *
 * Uses a sliding window counter keyed by IP address.
 * Designed for edge-runtime compatibility (Map-based, no Redis required).
 *
 * For production at scale, replace the Map store with an Upstash Redis
 * or similar distributed cache to work across multiple instances.
 *
 * Usage:
 *
 *   const limiter = createRateLimiter({ limit: 60, windowMs: 60_000 });
 *
 *   export async function POST(req: Request) {
 *     const ip = req.headers.get("x-forwarded-for") ?? "unknown";
 *     const { success } = limiter.check(ip);
 *     if (!success) {
 *       return NextResponse.json({ error: "Too Many Requests" }, { status: 429 });
 *     }
 *     // ... handle request
 *   }
 *
 * Recommended limits:
 *   - GET  /api/widget/config  → 60 req/min per IP
 *   - POST /api/events         → 120 req/min per IP  (batched events)
 *   - POST /api/auth/signup    → 5 req/min per IP
 */

interface RateLimiterOptions {
  /** Max requests allowed per window */
  limit: number;
  /** Window size in milliseconds */
  windowMs: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

interface Entry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(opts: RateLimiterOptions) {
  const store = new Map<string, Entry>();

  // Periodic cleanup to avoid unbounded memory growth
  if (typeof setInterval !== "undefined") {
    setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of store) {
        if (entry.resetAt < now) store.delete(key);
      }
    }, opts.windowMs * 2);
  }

  return {
    check(key: string): RateLimitResult {
      const now = Date.now();
      let entry = store.get(key);

      if (!entry || entry.resetAt < now) {
        entry = { count: 1, resetAt: now + opts.windowMs };
        store.set(key, entry);
        return { success: true, remaining: opts.limit - 1, resetAt: entry.resetAt };
      }

      entry.count++;
      const remaining = Math.max(0, opts.limit - entry.count);
      return {
        success: entry.count <= opts.limit,
        remaining,
        resetAt: entry.resetAt,
      };
    },
  };
}

// Pre-configured limiters for each endpoint type
export const widgetConfigLimiter = createRateLimiter({ limit: 60, windowMs: 60_000 });
export const eventsLimiter = createRateLimiter({ limit: 120, windowMs: 60_000 });
export const signupLimiter = createRateLimiter({ limit: 5, windowMs: 60_000 });
