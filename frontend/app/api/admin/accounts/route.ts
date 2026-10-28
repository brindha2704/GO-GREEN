
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

const scrypt = promisify(scryptCallback);

async function hashPassword(password: string, salt: string) {
  const key = (await scrypt(password, salt, 64)) as Buffer;
  return key.toString("hex");
}

function validText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

async function authorize() {
  return isAdminSessionValid();
}

export async function GET() {
  if (!(await authorize())) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("admin_accounts")
    .select("id, username, email, is_active, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Admin accounts GET:", error.message);
    return NextResponse.json(
      { message: "Unable to load admin accounts." },
      { status: 500 }
    );
  }

  return NextResponse.json({ accounts: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!(await authorize())) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (
      username.length < 3 ||
      username.length > 40 ||
      !/^[a-zA-Z0-9_.-]+$/.test(username)
    ) {
      return NextResponse.json(
        { message: "Username must be 3–40 characters using letters, numbers, _, . or -." },
        { status: 400 }
      );
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 });
    }

    if (password.length < 12 || password.length > 128) {
      return NextResponse.json(
        { message: "Password must be 12–128 characters long." },
        { status: 400 }
      );
    }

    const salt = randomBytes(16).toString("hex");
    const passwordHash = await hashPassword(password, salt);

    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .insert({
        username,
        email,
        password_hash: passwordHash,
        password_salt: salt,
        is_active: true,
      })
      .select("id, username, email, is_active, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { message: "That username or email is already registered." },
          { status: 409 }
        );
      }

      console.error("Admin accounts POST:", error.message);
      return NextResponse.json(
        { message: "Unable to create the admin account." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Admin account created.", account: data },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await authorize())) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const isActive = body.is_active;

    if (!id || typeof isActive !== "boolean") {
      return NextResponse.json(
        { message: "A valid account ID and is_active boolean are required." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("admin_accounts")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id, username, email, is_active, created_at")
      .maybeSingle();

    if (error) {
      console.error("Admin accounts PATCH:", error.message);
      return NextResponse.json(
        { message: "Unable to update this admin account." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json({ message: "Admin account not found." }, { status: 404 });
    }

    return NextResponse.json({
      message: isActive ? "Admin account enabled." : "Admin account disabled.",
      account: data,
    });
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
}
