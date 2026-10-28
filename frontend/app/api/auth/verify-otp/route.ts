
import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

function hashOtp(otp: string) {
  return createHash("sha256").update(otp).digest("hex");
}

function hashesMatch(savedHash: string, enteredHash: string) {
  const saved = Buffer.from(savedHash, "hex");
  const entered = Buffer.from(enteredHash, "hex");

  return (
    saved.length === entered.length &&
    timingSafeEqual(saved, entered)
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const email = String(body.email ?? "").trim().toLowerCase();
    const otp = String(body.otp ?? "").trim();

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\d{6}$/.test(otp)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email and six-digit OTP." },
        { status: 400 }
      );
    }

    const { data: pending, error: lookupError } =
      await supabaseAdmin
        .from("pending_email_otps")
        .select("email, user_id, otp_hash, expires_at, attempts")
        .eq("email", email)
        .maybeSingle();

    if (lookupError) {
      console.error("OTP lookup failed:", lookupError.message);

      return NextResponse.json(
        { error: "Could not verify the code. Please try again." },
        { status: 500 }
      );
    }

    if (!pending) {
      return NextResponse.json(
        { error: "No pending verification found. Please register again." },
        { status: 400 }
      );
    }

    if (pending.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    if (new Date(pending.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Your OTP has expired. Please register again or request a new code." },
        { status: 400 }
      );
    }

    const enteredHash = hashOtp(otp);

    if (!hashesMatch(pending.otp_hash, enteredHash)) {
      const { error: attemptError } = await supabaseAdmin
        .from("pending_email_otps")
        .update({ attempts: pending.attempts + 1 })
        .eq("email", email)
        .eq("user_id", pending.user_id);

      if (attemptError) {
        console.error("OTP attempt update failed:", attemptError.message);
      }

      return NextResponse.json(
        { error: "Incorrect OTP. Please check your email and try again." },
        { status: 400 }
      );
    }

    // Confirm the existing Supabase Auth user.
    const { data: userData, error: userError } =
      await supabaseAdmin.auth.admin.updateUserById(
        pending.user_id,
        { email_confirm: true }
      );

    if (userError || !userData.user) {
      console.error("Email confirmation failed:", userError?.message);

      return NextResponse.json(
        { error: "Could not confirm your account. Please try again." },
        { status: 500 }
      );
    }

    const metadata = userData.user.user_metadata ?? {};

    // Save the customer's profile after email verification.
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert(
        {
          id: pending.user_id,
          full_name: String(metadata.full_name ?? ""),
          phone: String(metadata.phone ?? ""),
          address: String(metadata.address ?? ""),
          pincode: String(metadata.pincode ?? ""),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      console.error("Profile save failed:", profileError.message);

      return NextResponse.json(
        {
          error: "Email verified, but saving your profile failed. Please contact support.",
        },
        { status: 500 }
      );
    }

    // Remove the pending OTP after successful verification.
    const { error: deleteError } = await supabaseAdmin
      .from("pending_email_otps")
      .delete()
      .eq("email", email)
      .eq("user_id", pending.user_id);

    if (deleteError) {
      console.error("OTP cleanup failed:", deleteError.message);
    }

    return NextResponse.json({
      success: true,
      message: "Email verified and account created successfully.",
    });
  } catch (error) {
    console.error("OTP verification error:", error);

    return NextResponse.json(
      { error: "Something went wrong while verifying your email." },
      { status: 500 }
    );
  }
}
