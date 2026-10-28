
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const username = process.env.ADMIN_DEMO_USERNAME;
    const password = process.env.ADMIN_DEMO_PASSWORD;
    const secret = process.env.ADMIN_SESSION_SECRET;

    if (!username || !password || !secret) {
      console.error("Admin environment variables are missing.");

      return NextResponse.json(
        { message: "Admin login is not configured. Check .env.local." },
        { status: 500 }
      );
    }

    const submittedUsername = String(body.username ?? "");
    const submittedPassword = String(body.password ?? "");

    const usernameBuffer = Buffer.from(submittedUsername);
    const expectedUsernameBuffer = Buffer.from(username);

    const validUsername =
      usernameBuffer.length === expectedUsernameBuffer.length &&
      timingSafeEqual(usernameBuffer, expectedUsernameBuffer);

    const passwordBuffer = Buffer.from(submittedPassword);
    const expectedPasswordBuffer = Buffer.from(password);

    const validPassword =
      passwordBuffer.length === expectedPasswordBuffer.length &&
      timingSafeEqual(passwordBuffer, expectedPasswordBuffer);

    if (!validUsername || !validPassword) {
      return NextResponse.json(
        { message: "Invalid admin username or password." },
        { status: 401 }
      );
    }

    const expires = String(Date.now() + 2 * 60 * 60 * 1000);
    const payload = `admin:${expires}`;
    const signature = sign(payload, secret);

    const response = NextResponse.json({ success: true });

    response.cookies.set(
      "gogreen_admin_demo",
      `${payload}:${signature}`,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 2 * 60 * 60,
      }
    );

    return response;
  } catch (error) {
    console.error("Admin login API error:", error);

    return NextResponse.json(
      { message: "Unable to process admin login." },
      { status: 400 }
    );
  }
}
