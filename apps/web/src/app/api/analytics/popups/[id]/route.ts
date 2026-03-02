import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { events, popups, workspaces, popupVariants } from "@popupkit/db";
import { eq, and, gte, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Naive Bayesian A/B significance using Beta distribution approximation.
 * Returns probability that variant B has higher conversion rate than variant A.
 * Uses the closed-form approximation for Beta distribution comparison.
 */
function bayesianSignificance(
  aViews: number,
  aConversions: number,
  bViews: number,
  bConversions: number
): number {
  if (aViews === 0 || bViews === 0) return 0;
  const aRate = aConversions / aViews;
  const bRate = bConversions / bViews;
  if (aRate === 0 && bRate === 0) return 0.5;
  // Simplified: compare proportions with a rough confidence heuristic
  const diff = bRate - aRate;
  const pooled = (aConversions + bConversions) / (aViews + bViews);
  const se = Math.sqrt(
    pooled * (1 - pooled) * (1 / aViews + 1 / bViews)
  );
  if (se === 0) return diff > 0 ? 1 : 0;
  const z = diff / se;
  // Approximation of normal CDF
  const p = 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp(-z * z * 2 / Math.PI)));
  return Math.round(p * 1000) / 1000;
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Resolve popup with ownership check
  const [workspace] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.userId, session.user.id))
    .limit(1);

  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const [popup] = await db
    .select()
    .from(popups)
    .where(
      and(eq(popups.id, params.id), eq(popups.workspaceId, workspace.id))
    )
    .limit(1);

  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") === "30d" ? 30 : 7;
  const sinceDate = new Date(Date.now() - range * 24 * 60 * 60 * 1000);

  // Get variants
  const variants = await db
    .select()
    .from(popupVariants)
    .where(eq(popupVariants.popupId, params.id));

  // Per-variant stats
  const variantStats = await db
    .select({
      variantId: events.variantId,
      views: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'view' THEN ${events.id} END)`,
      conversions: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'convert' THEN ${events.id} END)`,
      dismissals: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'dismiss' THEN ${events.id} END)`,
    })
    .from(events)
    .where(
      and(eq(events.popupId, params.id), gte(events.createdAt, sinceDate))
    )
    .groupBy(events.variantId);

  // Stats for null variant (no variant assigned)
  const statsMap = new Map(variantStats.map((r) => [r.variantId ?? "null", r]));

  const variantBreakdown = variants.map((v) => {
    const s = statsMap.get(v.id);
    const views = Number(s?.views ?? 0);
    const conversions = Number(s?.conversions ?? 0);
    const conversionRate =
      views > 0 ? Math.round((conversions / views) * 10000) / 100 : 0;
    return {
      id: v.id,
      name: v.name,
      trafficWeight: v.trafficWeight,
      views,
      conversions,
      dismissals: Number(s?.dismissals ?? 0),
      conversionRate,
    };
  });

  // Overall stats (no variant)
  const noVariantStats = statsMap.get("null");
  const overallViews = variantBreakdown.reduce((s, v) => s + v.views, 0) +
    Number(noVariantStats?.views ?? 0);
  const overallConversions =
    variantBreakdown.reduce((s, v) => s + v.conversions, 0) +
    Number(noVariantStats?.conversions ?? 0);

  // Bayesian significance: compare first two variants if they exist
  let significance: { significant: boolean; pBBetterThanA: number; note: string } | null = null;
  if (variantBreakdown.length >= 2) {
    const a = variantBreakdown[0]!;
    const b = variantBreakdown[1]!;
    const pBBetterThanA = bayesianSignificance(
      a.views,
      a.conversions,
      b.views,
      b.conversions
    );
    significance = {
      significant: pBBetterThanA > 0.95 || pBBetterThanA < 0.05,
      pBBetterThanA,
      note:
        pBBetterThanA > 0.95
          ? `Variant "${b.name}" is likely better (p=${pBBetterThanA})`
          : pBBetterThanA < 0.05
          ? `Variant "${a.name}" is likely better (p=${1 - pBBetterThanA})`
          : "Not enough data to determine significance",
    };
  }

  return NextResponse.json({
    popupId: params.id,
    name: popup.name,
    type: popup.type,
    status: popup.status,
    range: `${range}d`,
    overall: {
      views: overallViews,
      conversions: overallConversions,
      ctr:
        overallViews > 0
          ? Math.round((overallConversions / overallViews) * 10000) / 100
          : 0,
    },
    variants: variantBreakdown,
    bayesianSignificance: significance,
  });
}
