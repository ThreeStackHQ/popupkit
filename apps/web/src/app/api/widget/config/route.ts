import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  workspaces,
  popups,
  popupVariants,
  triggerRules,
  displayRules,
} from "@popupkit/db";
import { eq, and } from "drizzle-orm";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const apiKey = req.nextUrl.searchParams.get("key") ?? "";

  if (!apiKey.startsWith("pk_live_")) {
    return NextResponse.json(
      { error: "Invalid or missing API key" },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  // Look up workspace by API key
  const [workspace] = await db
    .select({ id: workspaces.id, plan: workspaces.plan })
    .from(workspaces)
    .where(eq(workspaces.apiKey, apiKey))
    .limit(1);

  if (!workspace) {
    return NextResponse.json(
      { error: "API key not found" },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  // Fetch active popups for this workspace
  const activePopups = await db
    .select({
      id: popups.id,
      name: popups.name,
      type: popups.type,
      contentJson: popups.contentJson,
    })
    .from(popups)
    .where(
      and(
        eq(popups.workspaceId, workspace.id),
        eq(popups.status, "active")
      )
    );

  // For each popup, fetch variants, trigger rules, and display rule
  const popupData = await Promise.all(
    activePopups.map(async (popup) => {
      const [variants, triggers, [displayRule]] = await Promise.all([
        db
          .select({
            id: popupVariants.id,
            name: popupVariants.name,
            contentJson: popupVariants.contentJson,
            trafficWeight: popupVariants.trafficWeight,
          })
          .from(popupVariants)
          .where(eq(popupVariants.popupId, popup.id)),

        db
          .select({
            id: triggerRules.id,
            type: triggerRules.type,
            configJson: triggerRules.configJson,
          })
          .from(triggerRules)
          .where(eq(triggerRules.popupId, popup.id)),

        db
          .select({
            maxShowsPerSession: displayRules.maxShowsPerSession,
            maxShowsTotal: displayRules.maxShowsTotal,
            deviceType: displayRules.deviceType,
            urlPattern: displayRules.urlPattern,
          })
          .from(displayRules)
          .where(eq(displayRules.popupId, popup.id))
          .limit(1),
      ]);

      // If no variants defined, synthesize a default variant from popup content
      const resolvedVariants =
        variants.length > 0
          ? variants
          : [
              {
                id: popup.id,
                name: "Default",
                contentJson: popup.contentJson,
                trafficWeight: 100,
              },
            ];

      return {
        id: popup.id,
        name: popup.name,
        type: popup.type,
        variants: resolvedVariants,
        triggerRules: triggers,
        displayRule: displayRule ?? null,
      };
    })
  );

  return NextResponse.json(
    { popups: popupData },
    { status: 200, headers: CORS_HEADERS }
  );
}
