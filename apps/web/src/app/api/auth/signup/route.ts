import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { users, workspaces } from "@popupkit/db";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

async function parseBody(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return request.json();
  }
  // Handle form submissions
  const formData = await request.formData();
  return {
    email: formData.get("email"),
    password: formData.get("password"),
  };
}

export async function POST(request: Request) {
  try {
    const body = await parseBody(request);
    const result = signupSchema.safeParse(body);

    if (!result.success) {
      // If form submission, redirect with error
      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        return NextResponse.redirect(
          new URL("/signup?error=validation", request.url),
          { status: 303 }
        );
      }
      return NextResponse.json(
        { error: result.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { email, password } = result.data;

    // Check if user already exists
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      const contentType = request.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        return NextResponse.redirect(
          new URL("/signup?error=exists", request.url),
          { status: 303 }
        );
      }
      return NextResponse.json(
        { error: { email: ["Email already in use"] } },
        { status: 409 }
      );
    }

    // Hash password with 12 rounds
    const passwordHash = await bcrypt.hash(password, 12);

    // Generate workspace API key: pk_live_ + 32 bytes hex
    const apiKey = "pk_live_" + randomBytes(32).toString("hex");

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({ email, passwordHash })
      .returning({ id: users.id, email: users.email });

    if (!newUser) {
      throw new Error("Failed to create user");
    }

    // Create default workspace with generated API key
    await db.insert(workspaces).values({
      userId: newUser.id,
      name: `${email.split("@")[0]}'s Workspace`,
      apiKey,
    });

    // Redirect to login on success
    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return NextResponse.redirect(new URL("/login?registered=1", request.url), {
        status: 303,
      });
    }

    return NextResponse.json(
      { success: true, message: "Account created. Please sign in." },
      { status: 201 }
    );
  } catch (err) {
    console.error("[signup]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
