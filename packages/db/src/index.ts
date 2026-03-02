import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const client = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 30,
});

export const db = drizzle(client, { schema });

export { schema };
export type DB = typeof db;

// Re-export all table definitions and enums for convenience
export * from "./schema";

// ─── API Key Utilities ───────────────────────────────────────────────────────
// Never store raw API keys. Generate → show once → store SHA-256 hash only.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Generate a new raw API key.
 * Returns the full key string (pk_live_ + 64 hex chars).
 * Show this to the user ONCE and do not persist it.
 */
export function generateApiKey(): string {
  return `pk_live_${randomBytes(32).toString("hex")}`;
}

/**
 * Hash a raw API key for secure DB storage.
 * Use this to store in workspaces.apiKeyHash.
 */
export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey).digest("hex");
}

/**
 * Generate a short preview string for UI display (e.g. "pk_live_ab12cd34…").
 * Safe to store in workspaces.apiKeyPreview.
 */
export function apiKeyPreview(rawKey: string): string {
  return rawKey.slice(0, 16) + "…";
}

/**
 * Constant-time comparison: does the given rawKey match a stored hash?
 * Use this in /api/widget/config and /api/events to validate incoming keys.
 * timingSafeEqual prevents timing-based key enumeration attacks.
 */
export function verifyApiKey(rawKey: string, storedHash: string): boolean {
  const incoming = createHash("sha256").update(rawKey).digest("hex");
  // SHA-256 hex is always 64 chars — same length guaranteed
  const a = Buffer.from(incoming, "hex");
  const b = Buffer.from(storedHash, "hex");
  return timingSafeEqual(a, b);
}
