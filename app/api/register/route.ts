import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import type { NewRegistration } from "@/lib/types";
import { validateRegistration } from "@/lib/validate-registration";

// POST /api/register → create a member account
// Body: { name, email, password }
export async function POST(request: Request) {
  let body: Partial<Record<keyof NewRegistration, unknown>>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be JSON." },
      { status: 400 },
    );
  }

  // 400: one or more fields are missing or invalid.
  const result = validateRegistration(body ?? {});
  if (!result.ok) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted fields.",
        fieldErrors: result.errors,
      },
      { status: 400 },
    );
  }

  const { name, email, password } = result.data;

  try {
    const passwordHash = await hashPassword(password);

    // neighborhood is left out on purpose: the column defaults to 'Lake Valley'.
    const rows = await sql`
      INSERT INTO users (name, email, password_hash)
      VALUES (${name}, ${email}, ${passwordHash})
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `;

    // 409: no row was inserted because the email is already registered.
    if (rows.length === 0) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: {
            email: "An account with this email already exists. Try signing in.",
          },
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { message: "Account created successfully." },
      { status: 201 },
    );
  } catch (error) {
    console.error("Registration failed:", error);
    return NextResponse.json(
      { error: "Unable to create account. Please try again." },
      { status: 500 },
    );
  }
}
