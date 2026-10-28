
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

function safeCompare(value: string, expected: string): boolean {
  const a = Buffer.from(value);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  try {
    const adminUsername = process.env.ADMIN_USERNAME;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const sessionSecret = process.env.ADMIN_SESSION_SECRET;

    if (!adminUsername || !adminPassword || !sessionSecret) {
      console.error("Admin login environment variables are missing.");

      return NextResponse.json(
        { message: "Admin login is not configured. Check .env.local." },
        { status: 500 }
      );
    }

    let body: { username?: unknown; password?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const username =
      typeof body.username === "string" ? body.username : "";
    const password =
      typeof body.password === "string" ? body.password : "";

    if (
      !safeCompare(username, adminUsername) ||
      !safeCompare(password, adminPassword)
    ) {
      return NextResponse.json(
        { message: "Incorrect username or password." },
        { status: 401 }
      );
    }

    const role = "admin";
    const expires = String(Date.now() + 8 * 60 * 60 * 1000);

    const signature = createHmac("sha256", sessionSecret)
      .update(`${role}:${expires}`)
      .digest("hex");

    const response = NextResponse.json({
      message: "Admin login successful.",
    });

    response.cookies.set(
      "gogreen_admin_demo",
      `${role}:${expires}:${signature}`,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(Number(expires)),
      }
    );

    return response;
  } catch (error) {
    console.error("Admin login API error:", error);

    return NextResponse.json(
      { message: "Server error while signing in." },
      { status: 500 }
    );
  }
}
