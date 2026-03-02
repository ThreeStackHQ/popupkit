import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { users, workspaces } from "@popupkit/db";
import { eq } from "drizzle-orm";

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("email" in body) ||
    !("password" in body)
  ) {
    return NextResponse.json(
      { error: "email and password are required" },
      { status: 400 }
    );
  }

  const { email, password } = body as { email: unknown; password: unknown };

  // Validate email
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  // Validate password
  if (typeof password !== "string" || password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters" },
      { status: 400 }
    );
  }

  const normalizedEmail = email.toLowerCase().trim();

  // Check for existing user
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingUser) {
    return NextResponse.json(
      { error: "An account with this email already exists" },
      { status: 409 }
    );
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Generate API key: pk_live_ + 32 bytes hex (64 hex chars)
  // TODO(security): Consider storing a SHA-256 hash of the API key at rest
  // and only revealing the raw key once at creation time (like GitHub PATs).
  const apiKey = "pk_live_" + randomBytes(32).toString("hex");

  // Insert user + workspace in a transaction
  const workspaceName = `${normalizedEmail.split("@")[0]}'s workspace`;

  await db.transaction(async (tx) => {
    const [newUser] = await tx
      .insert(users)
      .values({ email: normalizedEmail, passwordHash })
      .returning({ id: users.id });

    if (!newUser) throw new Error("Failed to create user");

    await tx.insert(workspaces).values({
      userId: newUser.id,
      name: workspaceName,
      apiKey,
      plan: "free",
    });
  });

  return NextResponse.json(
    {
      success: true,
      message: "Account created. Please sign in.",
    },
    { status: 201 }
  );
}
