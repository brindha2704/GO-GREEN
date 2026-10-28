
import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function GET() {
  const valid = await isAdminSessionValid();

  if (!valid) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 }
    );
  }

  return NextResponse.json({ authenticated: true });
}
