import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  workspaces,
  popups,
  popupVariants,
  triggerRules,
  displayRules,
} from "@popupkit/db";
import { eq, and, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

// ─── In-memory rate limiter: 200 req/min per API key ────────────────────────

const keyRequests = new Map<string, number[]>();
const RATE_LIMIT = 200;
const RATE_WINDOW_MS = 60_000;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const timestamps = keyRequests.get(key) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  keyRequests.set(key, recent);
  return recent.length > RATE_LIMIT;
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=60",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const apiKey = searchParams.get("key");

  if (!apiKey || !apiKey.startsWith("pk_live_")) {
    return NextResponse.json(
      { error: "Missing or invalid API key" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Rate limit
  if (isRateLimited(apiKey)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Max 200 requests per minute." },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  // Look up workspace by API key
  const [workspace] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.apiKey, apiKey))
    .limit(1);

  if (!workspace) {
    return NextResponse.json(
      { error: "Invalid API key" },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  // Get all active popups
  const activePopups = await db
    .select()
    .from(popups)
    .where(
      and(eq(popups.workspaceId, workspace.id), eq(popups.status, "active"))
    );

  if (activePopups.length === 0) {
    return NextResponse.json({ popups: [] }, { headers: CORS_HEADERS });
  }

  const popupIds = activePopups.map((p) => p.id);

  // Batch-load variants, triggers, and display rules
  const [allVariants, allTriggers, allDisplayRules] = await Promise.all([
    db
      .select()
      .from(popupVariants)
      .where(inArray(popupVariants.popupId, popupIds)),
    db
      .select()
      .from(triggerRules)
      .where(inArray(triggerRules.popupId, popupIds)),
    db
      .select()
      .from(displayRules)
      .where(inArray(displayRules.popupId, popupIds)),
  ]);

  // Group by popup ID
  const variantsByPopup = new Map<string, typeof allVariants>();
  for (const v of allVariants) {
    if (!variantsByPopup.has(v.popupId)) variantsByPopup.set(v.popupId, []);
    variantsByPopup.get(v.popupId)!.push(v);
  }

  const triggersByPopup = new Map<string, typeof allTriggers>();
  for (const t of allTriggers) {
    if (!triggersByPopup.has(t.popupId)) triggersByPopup.set(t.popupId, []);
    triggersByPopup.get(t.popupId)!.push(t);
  }

  const displayRuleByPopup = new Map(
    allDisplayRules.map((r) => [r.popupId, r])
  );

  // Build compact response
  const result = {
    popups: activePopups.map((p) => {
      const dr = displayRuleByPopup.get(p.id);
      return {
        id: p.id,
        name: p.name,
        type: p.type,
        content: p.contentJson,
        variants: (variantsByPopup.get(p.id) ?? []).map((v) => ({
          id: v.id,
          name: v.name,
          content: v.contentJson,
          weight: v.trafficWeight,
        })),
        triggers: (triggersByPopup.get(p.id) ?? []).map((t) => ({
          id: t.id,
          type: t.type,
          config: t.configJson,
        })),
        displayRule: dr
          ? {
              maxPerSession: dr.maxShowsPerSession,
              maxTotal: dr.maxShowsTotal,
              device: dr.deviceType,
              urlPattern: dr.urlPattern,
            }
          : null,
      };
    }),
  };

  return NextResponse.json(result, { headers: CORS_HEADERS });
}
