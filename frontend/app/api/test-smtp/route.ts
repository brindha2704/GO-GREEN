import { NextResponse } from "next/server";
import { testSmtpConnection } from "@/lib/mailer";

export async function GET() {
  try {
    await testSmtpConnection();

    return NextResponse.json({
      success: true,
      message: "Gmail SMTP authentication successful.",
    });
  } catch (error) {
    console.error(
      "SMTP test failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        message: "SMTP authentication failed. Check the terminal.",
      },
      { status: 500 }
    );
  }
}