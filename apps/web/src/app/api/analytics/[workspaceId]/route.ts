import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { events, popups, workspaces } from "@popupkit/db";
import { eq, and, gte, sql, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: { workspaceId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify ownership
  const [workspace] = await db
    .select({ id: workspaces.id, userId: workspaces.userId })
    .from(workspaces)
    .where(eq(workspaces.id, params.workspaceId))
    .limit(1);

  if (!workspace || workspace.userId !== session.user.id) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") === "30d" ? 30 : 7;
  const sinceDate = new Date(Date.now() - range * 24 * 60 * 60 * 1000);

  // Get all popups for this workspace
  const workspacePopups = await db
    .select({
      id: popups.id,
      name: popups.name,
      type: popups.type,
      status: popups.status,
    })
    .from(popups)
    .where(eq(popups.workspaceId, params.workspaceId));

  if (workspacePopups.length === 0) {
    return NextResponse.json({
      workspaceId: params.workspaceId,
      range: `${range}d`,
      popups: [],
      timeSeries: [],
    });
  }

  const popupIds = workspacePopups.map((p) => p.id);

  // Aggregate per-popup stats using COUNT(DISTINCT CASE WHEN) pattern
  const statsRows = await db
    .select({
      popupId: events.popupId,
      views: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'view' THEN ${events.id} END)`,
      conversions: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'convert' THEN ${events.id} END)`,
      dismissals: sql<number>`COUNT(DISTINCT CASE WHEN ${events.type} = 'dismiss' THEN ${events.id} END)`,
    })
    .from(events)
    .where(
      and(
        gte(events.createdAt, sinceDate),
        inArray(events.popupId, popupIds)
      )
    )
    .groupBy(events.popupId);

  const statsMap = new Map(statsRows.map((r) => [r.popupId, r]));

  const popupStats = workspacePopups.map((p) => {
    const s = statsMap.get(p.id);
    const views = Number(s?.views ?? 0);
    const conversions = Number(s?.conversions ?? 0);
    const ctr =
      views > 0 ? Math.round((conversions / views) * 10000) / 100 : 0;
    return {
      id: p.id,
      name: p.name,
      type: p.type,
      status: p.status,
      views,
      conversions,
      dismissals: Number(s?.dismissals ?? 0),
      ctr,
    };
  });

  // Time-series: daily bucketed counts across all popups in workspace
  const timeSeriesRows = await db
    .select({
      date: sql<string>`DATE_TRUNC('day', ${events.createdAt})::date::text`,
      views: sql<number>`COUNT(CASE WHEN ${events.type} = 'view' THEN 1 END)`,
      conversions: sql<number>`COUNT(CASE WHEN ${events.type} = 'convert' THEN 1 END)`,
    })
    .from(events)
    .where(
      and(
        gte(events.createdAt, sinceDate),
        inArray(events.popupId, popupIds)
      )
    )
    .groupBy(sql`DATE_TRUNC('day', ${events.createdAt})::date`)
    .orderBy(sql`DATE_TRUNC('day', ${events.createdAt})::date`);

  return NextResponse.json({
    workspaceId: params.workspaceId,
    range: `${range}d`,
    popups: popupStats,
    timeSeries: timeSeriesRows.map((r) => ({
      date: r.date,
      views: Number(r.views),
      conversions: Number(r.conversions),
    })),
  });
}
