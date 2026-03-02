import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces } from "@popupkit/db";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

const updatePopupSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["banner", "modal", "slide-in", "fullscreen"]).optional(),
  status: z.enum(["draft", "active", "archived"]).optional(),
  contentJson: z.record(z.unknown()).optional(),
});

async function getWorkspace(userId: string) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(eq(workspaces.userId, userId))
    .limit(1);
  return workspace;
}

async function getPopupWithOwnership(popupId: string, workspaceId: string) {
  const [popup] = await db
    .select()
    .from(popups)
    .where(and(eq(popups.id, popupId), eq(popups.workspaceId, workspaceId)))
    .limit(1);
  return popup;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspace(session.user.id);
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const popup = await getPopupWithOwnership(params.id, workspace.id);
  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  return NextResponse.json({ popup });
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspace(session.user.id);
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const popup = await getPopupWithOwnership(params.id, workspace.id);
  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  const body = await request.json();
  const result = updatePopupSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (Object.keys(result.data).length === 0) {
    return NextResponse.json({ popup }, { status: 200 });
  }

  const [updated] = await db
    .update(popups)
    .set(result.data)
    .where(eq(popups.id, params.id))
    .returning();

  return NextResponse.json({ popup: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const workspace = await getWorkspace(session.user.id);
  if (!workspace) {
    return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
  }

  const popup = await getPopupWithOwnership(params.id, workspace.id);
  if (!popup) {
    return NextResponse.json({ error: "Popup not found" }, { status: 404 });
  }

  await db.delete(popups).where(eq(popups.id, params.id));

  return NextResponse.json({ success: true }, { status: 200 });
}
