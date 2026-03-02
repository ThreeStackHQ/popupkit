import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { popups, workspaces, popupVariants } from "@popupkit/db";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

const updateVariantSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  contentJson: z.record(z.unknown()).optional(),
  trafficWeight: z
    .number()
    .int()
    .min(0, "Traffic weight must be 0-100")
    .max(100, "Traffic weight must be 0-100")
    .optional(),
});

async function resolveVariant(
  userId: string,
  popupId: string,
  variantId: string
) {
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
  if (!popup) return null;

  const [variant] = await db
    .select()
    .from(popupVariants)
    .where(
      and(eq(popupVariants.id, variantId), eq(popupVariants.popupId, popupId))
    )
    .limit(1);
  return variant ?? null;
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string; variantId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const variant = await resolveVariant(
    session.user.id,
    params.id,
    params.variantId
  );
  if (!variant) {
    return NextResponse.json({ error: "Variant not found" }, { status: 404 });
  }

  const body = await request.json();
  const result = updateVariantSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(popupVariants)
    .set(result.data)
    .where(eq(popupVariants.id, params.variantId))
    .returning();

  return NextResponse.json({ variant: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string; variantId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const variant = await resolveVariant(
    session.user.id,
    params.id,
    params.variantId
  );
  if (!variant) {
    return NextResponse.json({ error: "Variant not found" }, { status: 404 });
  }

  await db
    .delete(popupVariants)
    .where(eq(popupVariants.id, params.variantId));

  return NextResponse.json({ success: true });
}
