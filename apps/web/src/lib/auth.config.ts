import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth config — NO database/Node.js imports.
 * Only used by middleware.ts for JWT verification.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  providers: [],
};
