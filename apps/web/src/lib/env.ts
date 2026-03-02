import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid PostgreSQL URL"),
  NEXTAUTH_SECRET: z.string().min(32, "NEXTAUTH_SECRET must be at least 32 chars"),
  NEXTAUTH_URL: z.string().url("NEXTAUTH_URL must be a valid URL"),
  STRIPE_SECRET_KEY: z.string().startsWith("sk_", "Must be a Stripe secret key"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_", "Must be a Stripe webhook secret"),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().startsWith("pk_", "Must be a Stripe publishable key"),
  RESEND_API_KEY: z.string().startsWith("re_", "Must be a Resend API key").optional(),
  STRIPE_PRICE_PRO: z.string().optional(),
  STRIPE_PRICE_BUSINESS: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let _env: Env | null = null;

export function getEnv(): Env {
  if (_env) return _env;

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    if (process.env.NODE_ENV === "production") {
      console.error(
        "❌ Invalid environment variables:",
        parsed.error.flatten().fieldErrors
      );
      throw new Error("Invalid environment variables");
    }
    // In development/build, return partial env with defaults
    _env = {
      DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://localhost/popupkit",
      NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ?? "dev-secret-32-chars-minimum-here!!",
      NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? "http://localhost:3000",
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder",
      STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_placeholder",
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "pk_test_placeholder",
      RESEND_API_KEY: process.env.RESEND_API_KEY,
      STRIPE_PRICE_PRO: process.env.STRIPE_PRICE_PRO ?? "price_pro_placeholder",
      STRIPE_PRICE_BUSINESS: process.env.STRIPE_PRICE_BUSINESS ?? "price_business_placeholder",
    };
    return _env;
  }

  _env = parsed.data;
  return _env;
}

// Proxy for backward compatibility
export const env = new Proxy({} as Env, {
  get(_target, prop) {
    return getEnv()[prop as keyof Env];
  },
});
