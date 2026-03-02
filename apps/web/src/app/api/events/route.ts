import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { events, popups } from "@popupkit/db";
import { and, eq, gte } from "drizzle-orm";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_EVENT_TYPES = new Set(["view", "convert", "dismiss"]);

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Request body must be an object" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const { popupId, variantId, type, sessionId, url } = body as Record<
    string,
    unknown
  >;

  // Validate popupId
  if (typeof popupId !== "string" || !UUID_REGEX.test(popupId)) {
    return NextResponse.json(
      { error: "popupId must be a valid UUID" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Validate variantId (optional, but must be UUID if provided)
  if (
    variantId !== null &&
    variantId !== undefined &&
    (typeof variantId !== "string" || !UUID_REGEX.test(variantId))
  ) {
    return NextResponse.json(
      { error: "variantId must be a valid UUID or null" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Validate event type
  if (typeof type !== "string" || !VALID_EVENT_TYPES.has(type)) {
    return NextResponse.json(
      { error: "type must be one of: view, convert, dismiss" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Validate sessionId
  if (typeof sessionId !== "string" || sessionId.trim().length === 0) {
    return NextResponse.json(
      { error: "sessionId is required" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Validate url (optional)
  if (url !== undefined && url !== null && typeof url !== "string") {
    return NextResponse.json(
      { error: "url must be a string or null" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Verify popup exists
  const [popup] = await db
    .select({ id: popups.id })
    .from(popups)
    .where(eq(popups.id, popupId))
    .limit(1);

  if (!popup) {
    return NextResponse.json(
      { error: "Popup not found" },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  // Server-side deduplication: same (popupId, sessionId, type) within 60 seconds
  const sixtySecondsAgo = new Date(Date.now() - 60_000);

  const [existingEvent] = await db
    .select({ id: events.id })
    .from(events)
    .where(
      and(
        eq(events.popupId, popupId),
        eq(events.sessionId, sessionId),
        eq(events.type, type as "view" | "convert" | "dismiss"),
        gte(events.createdAt, sixtySecondsAgo)
      )
    )
    .limit(1);

  if (existingEvent) {
    // Silently deduplicate — return 200 to avoid widget errors
    return NextResponse.json(
      { success: true, deduplicated: true },
      { status: 200, headers: CORS_HEADERS }
    );
  }

  // Insert event
  await db.insert(events).values({
    popupId,
    variantId: (variantId as string | undefined) ?? null,
    type: type as "view" | "convert" | "dismiss",
    sessionId: sessionId.trim(),
    url: (url as string | undefined) ?? null,
  });

  return NextResponse.json(
    { success: true },
    { status: 200, headers: CORS_HEADERS }
  );
}
