import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces, triggerRules } from "@popupkit/db";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

const createTriggerSchema = z.object({
  type: z.enum([
    "exit_intent",
    "scroll_pct",
    "time_on_page",
    "element_click",
    "page_url",
  ]),
  configJson: z
    .record(z.unknown())
    .optional()
    .default({}),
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

  const triggers = await db
    .select()
    .from(triggerRules)
    .where(eq(triggerRules.popupId, params.id));

  return NextResponse.json({ triggers });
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
  const result = createTriggerSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [trigger] = await db
    .insert(triggerRules)
    .values({ popupId: params.id, ...result.data })
    .returning();

  return NextResponse.json({ trigger }, { status: 201 });
}
