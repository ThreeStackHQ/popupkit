import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces, displayRules } from "@popupkit/db";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

const upsertDisplayRuleSchema = z.object({
  maxShowsPerSession: z.number().int().min(1).default(1),
  maxShowsTotal: z.number().int().min(1).default(3),
  deviceType: z.enum(["all", "desktop", "mobile"]).default("all"),
  urlPattern: z.string().nullable().optional(),
});

async function resolvePopup(userId: string, popupId: string) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .limit(1);
  if (!workspace) return null;

  const [popup] = await db
    .select()
    .from(popups)
    .where(and(eq(popups.id, popupId), eq(popups.workspaceId, workspace.id)))
    .limit(1);
  return popup ?? null;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const popup = await resolvePopup(session.user.id, params.id);
  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  const [rule] = await db
    .select()
    .from(displayRules)
    .where(eq(displayRules.popupId, params.id))
    .limit(1);

  return NextResponse.json({ displayRule: rule ?? null });
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const popup = await resolvePopup(session.user.id, params.id);
  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  const body = await request.json();
  const result = upsertDisplayRuleSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  // Upsert: update if exists (unique popup_id), insert if not
  const existing = await db
    .select({ id: displayRules.id })
    .from(displayRules)
    .where(eq(displayRules.popupId, params.id))
    .limit(1);

  let rule;
  if (existing.length > 0 && existing[0]) {
    const [updated] = await db
      .update(displayRules)
      .set(result.data)
      .where(eq(displayRules.popupId, params.id))
      .returning();
    rule = updated;
  } else {
    const [inserted] = await db
      .insert(displayRules)
      .values({ popupId: params.id, ...result.data })
      .returning();
    rule = inserted;
  }

  return NextResponse.json({ displayRule: rule }, { status: 201 });
}
