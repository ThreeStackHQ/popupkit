import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces, popupVariants } from "@popupkit/db";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

const createVariantSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  contentJson: z.record(z.unknown()).optional().default({}),
  trafficWeight: z
    .number()
    .int()
    .min(0, "Traffic weight must be 0-100")
    .max(100, "Traffic weight must be 0-100"),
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

  const variants = await db
    .select()
    .from(popupVariants)
    .where(eq(popupVariants.popupId, params.id));

  return NextResponse.json({ variants });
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
  const result = createVariantSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [variant] = await db
    .insert(popupVariants)
    .values({ popupId: params.id, ...result.data })
    .returning();

  return NextResponse.json({ variant }, { status: 201 });
}
