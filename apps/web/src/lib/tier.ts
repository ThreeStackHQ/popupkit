import { db } from "@/lib/db";
import { workspaces, popups, subscriptions } from "@popupkit/db";
import { eq, count } from "drizzle-orm";

export type PlanTier = "free" | "pro" | "business";

export interface TierLimits {
  maxPopups: number; // -1 = unlimited
  maxPageviewsPerMonth: number;
}

const TIER_LIMITS: Record<PlanTier, TierLimits> = {
  free: { maxPopups: 2, maxPageviewsPerMonth: 10_000 },
  pro: { maxPopups: -1, maxPageviewsPerMonth: 100_000 },
  business: { maxPopups: -1, maxPageviewsPerMonth: 1_000_000 },
};

/**
 * Get the current tier for a workspace.
 */
export async function getUserTier(workspaceId: string): Promise<PlanTier> {
  const [workspace] = await db
    .select({ plan: workspaces.plan })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .limit(1);

  return (workspace?.plan ?? "free") as PlanTier;
}

/**
 * Returns true if the workspace can create another popup (respects plan limits).
 */
export async function canCreatePopup(workspaceId: string): Promise<boolean> {
  const tier = await getUserTier(workspaceId);
  const limits = TIER_LIMITS[tier];

  if (limits.maxPopups === -1) return true;

  const [result] = await db
    .select({ count: count() })
    .from(popups)
    .where(eq(popups.workspaceId, workspaceId));

  const current = result?.count ?? 0;
  return current < limits.maxPopups;
}

/**
 * Returns the monthly pageview limit for a workspace.
 */
export async function getPageviewLimit(workspaceId: string): Promise<number> {
  const tier = await getUserTier(workspaceId);
  return TIER_LIMITS[tier].maxPageviewsPerMonth;
}

/**
 * Get tier limits object for a given tier.
 */
export function getTierLimits(tier: PlanTier): TierLimits {
  return TIER_LIMITS[tier];
}
