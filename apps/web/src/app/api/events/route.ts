import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { events, popups } from "@popupkit/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// ─── In-memory rate limiter: sliding window 100 req/min per IP ───────────────

const ipRequests = new Map<string, number[]>();
const RATE_LIMIT = 100;
const RATE_WINDOW_MS = 60_000;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = ipRequests.get(ip) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  ipRequests.set(ip, recent);
  return recent.length > RATE_LIMIT;
}

// ─── In-memory dedup: skip duplicate session+popup+type within 60s ───────────

const dedupCache = new Map<string, number>();
const DEDUP_TTL_MS = 60_000;

function isDuplicate(sessionId: string, popupId: string, type: string): boolean {
  const key = `${sessionId}:${popupId}:${type}`;
  const now = Date.now();
  const last = dedupCache.get(key);
  if (last && now - last < DEDUP_TTL_MS) {
    return true;
  }
  dedupCache.set(key, now);
  // Periodic cleanup of stale keys
  if (dedupCache.size > 10_000) {
    for (const [k, t] of dedupCache.entries()) {
      if (now - t > DEDUP_TTL_MS) dedupCache.delete(k);
    }
  }
  return false;
}

// ─── Schema ──────────────────────────────────────────────────────────────────

const eventSchema = z.object({
  popup_id: z.string().uuid("popup_id must be a UUID"),
  variant_id: z.string().uuid("variant_id must be a UUID").optional().nullable(),
  type: z.enum(["view", "convert", "dismiss"]),
  session_id: z.string().min(1, "session_id is required"),
  url: z.string().url("url must be a valid URL").optional().nullable(),
});

// ─── Handler ─────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const start = Date.now();

  // Get client IP
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  // Rate limit
  if (isRateLimited(ip)) {
    const elapsed = Date.now() - start;
    return NextResponse.json(
      { error: "Rate limit exceeded. Max 100 requests per minute." },
      {
        status: 429,
        headers: { "X-Response-Time": `${elapsed}ms` },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const result = eventSchema.safeParse(body);
  if (!result.success) {
    const elapsed = Date.now() - start;
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      {
        status: 400,
        headers: { "X-Response-Time": `${elapsed}ms` },
      }
    );
  }

  const { popup_id, variant_id, type, session_id, url } = result.data;

  // Verify popup exists
  const [popup] = await db
    .select({ id: popups.id })
    .from(popups)
    .where(eq(popups.id, popup_id))
    .limit(1);

  if (!popup) {
    const elapsed = Date.now() - start;
    return NextResponse.json(
      { error: "Popup not found" },
      { status: 404, headers: { "X-Response-Time": `${elapsed}ms` } }
    );
  }

  // Dedup check
  if (isDuplicate(session_id, popup_id, type)) {
    const elapsed = Date.now() - start;
    return NextResponse.json(
      { success: true, deduplicated: true },
      {
        status: 200,
        headers: { "X-Response-Time": `${elapsed}ms` },
      }
    );
  }

  // Insert event
  await db.insert(events).values({
    popupId: popup_id,
    variantId: variant_id ?? null,
    type,
    sessionId: session_id,
    url: url ?? null,
  });

  const elapsed = Date.now() - start;
  return NextResponse.json(
    { success: true },
    {
      status: 201,
      headers: { "X-Response-Time": `${elapsed}ms` },
    }
  );
}
