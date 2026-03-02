import {
  pgTable,
  text,
  timestamp,
  integer,
  pgEnum,
  uuid,
  jsonb,
} from "drizzle-orm/pg-core";

// ─── Enums ───────────────────────────────────────────────────────────────────

export const planTierEnum = pgEnum("plan_tier", ["free", "pro", "business"]);

export const popupTypeEnum = pgEnum("popup_type", [
  "banner",
  "modal",
  "slide-in",
  "fullscreen",
]);

export const popupStatusEnum = pgEnum("popup_status", [
  "draft",
  "active",
  "archived",
]);

export const triggerTypeEnum = pgEnum("trigger_type", [
  "exit_intent",
  "scroll_pct",
  "time_on_page",
  "element_click",
  "page_url",
]);

export const deviceTypeEnum = pgEnum("device_type", [
  "all",
  "desktop",
  "mobile",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "view",
  "convert",
  "dismiss",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "active",
  "canceled",
  "past_due",
  "trialing",
]);

// ─── Tables ──────────────────────────────────────────────────────────────────

/**
 * users — authenticated accounts
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * workspaces — tenant isolation, holds api key (pk_live_*)
 *
 * Security note: The full API key (pk_live_<64 hex chars>) is NEVER stored in
 * the database. Only a SHA-256 hex digest is stored for constant-time lookup.
 * A short preview (first 8 chars after pk_live_) is stored for UI display.
 * The full key is shown to the user ONCE on creation and must be saved.
 *
 * Generation: crypto.randomBytes(32).toString("hex") → prefix with pk_live_
 * Hashing:    crypto.createHash("sha256").update(rawKey).digest("hex")
 */
export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  apiKeyHash: text("api_key_hash").notNull().unique(), // SHA-256(pk_live_<64hex>)
  apiKeyPreview: text("api_key_preview").notNull(), // e.g. "pk_live_ab12cd34..." (first 16 chars shown)
  plan: planTierEnum("plan").notNull().default("free"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * popups — the popup definition
 */
export const popups = pgTable("popups", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: popupTypeEnum("type").notNull().default("modal"),
  contentJson: jsonb("content_json").notNull().default({}),
  status: popupStatusEnum("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * popup_variants — A/B test variants with traffic weights
 */
export const popupVariants = pgTable("popup_variants", {
  id: uuid("id").primaryKey().defaultRandom(),
  popupId: uuid("popup_id")
    .notNull()
    .references(() => popups.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  contentJson: jsonb("content_json").notNull().default({}),
  trafficWeight: integer("traffic_weight").notNull().default(100), // 0-100, sum must = 100
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * trigger_rules — when to show the popup
 */
export const triggerRules = pgTable("trigger_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  popupId: uuid("popup_id")
    .notNull()
    .references(() => popups.id, { onDelete: "cascade" }),
  type: triggerTypeEnum("type").notNull(),
  configJson: jsonb("config_json").notNull().default({}),
  // exit_intent: {}
  // scroll_pct: { pct: 50 }
  // time_on_page: { seconds: 30 }
  // element_click: { selector: ".cta-btn" }
  // page_url: { pattern: "/pricing" }
});

/**
 * display_rules — frequency cap, device, URL targeting
 */
export const displayRules = pgTable("display_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  popupId: uuid("popup_id")
    .notNull()
    .references(() => popups.id, { onDelete: "cascade" })
    .unique(), // one display rule config per popup
  maxShowsPerSession: integer("max_shows_per_session").notNull().default(1),
  maxShowsTotal: integer("max_shows_total").notNull().default(3),
  deviceType: deviceTypeEnum("device_type").notNull().default("all"),
  urlPattern: text("url_pattern"), // glob or regex string, null = all pages
});

/**
 * events — view/convert/dismiss events from the widget
 */
export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  popupId: uuid("popup_id")
    .notNull()
    .references(() => popups.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").references(() => popupVariants.id, {
    onDelete: "set null",
  }),
  type: eventTypeEnum("type").notNull(),
  sessionId: text("session_id").notNull(), // used for dedup (60s window)
  url: text("url"), // page URL where event occurred
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * subscriptions — Stripe billing state
 */
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" })
    .unique(),
  stripeCustomerId: text("stripe_customer_id").notNull().unique(),
  stripePriceId: text("stripe_price_id").notNull(),
  tier: planTierEnum("tier").notNull(),
  status: subscriptionStatusEnum("status").notNull(),
  currentPeriodEnd: timestamp("current_period_end", {
    withTimezone: true,
  }).notNull(),
});
