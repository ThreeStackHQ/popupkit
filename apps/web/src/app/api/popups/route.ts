import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces } from "@popupkit/db";
import { eq } from "drizzle-orm";
import { canCreatePopup } from "@/lib/tier";

export const dynamic = "force-dynamic";

const createPopupSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  type: z.enum(["banner", "modal", "slide-in", "fullscreen"]),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
  contentJson: z.record(z.unknown()).optional().default({}),
});

async function getWorkspace(userId: string) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .limit(1);
  return workspace;
}

export async function GET(_request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspace(session.user.id);
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const allPopups = await db
    .select()
    .from(popups)
    .where(eq(popups.workspaceId, workspace.id));

  return NextResponse.json({ popups: allPopups });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspace(session.user.id);
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  // Enforce plan limits
  const allowed = await canCreatePopup(workspace.id);
  if (!allowed) {
    return NextResponse.json(
      {
        error:
          "Popup limit reached for your plan. Upgrade to Pro for unlimited popups.",
      },
      { status: 403 }
    );
  }

  const body = await request.json();
  const result = createPopupSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { name, type, status, contentJson } = result.data;

  const [newPopup] = await db
    .insert(popups)
    .values({
      workspaceId: workspace.id,
      name,
      type,
      status,
      contentJson,
    })
    .returning();

  return NextResponse.json({ popup: newPopup }, { status: 201 });
}
