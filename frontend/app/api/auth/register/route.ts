
import { NextResponse } from "next/server";
import { randomInt, createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { sendOtpEmail } from "@/lib/mailer";

function hashOtp(otp: string) {
  return createHash("sha256").update(otp).digest("hex");
}

export async function POST(request: Request) {
  let userId: string | null = null;
  let email = "";

  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim().replace(/\s+/g, " ");
    email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const phone = String(body.phone ?? "").trim();
    const pincode = String(body.pincode ?? "").trim();

    // Validate name and email.
    if (
      name.length < 2 ||
      !/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(name) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid name and email address." },
        { status: 400 }
      );
    }

    // Validate password: uppercase, lowercase, number, special character.
    const passwordRegex =
      /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,}$/;

    if (!passwordRegex.test(password)) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters and include uppercase, lowercase, number, and special character, with no spaces.",
        },
        { status: 400 }
      );
    }

    if (!/^\d{10}$/.test(phone) || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        {
          error: "Enter a valid 10-digit phone number and 6-digit PIN code.",
        },
        { status: 400 }
      );
    }

    // Generate a six-digit OTP.
    const otp = randomInt(0, 1_000_000).toString().padStart(6, "0");

    // Create an unconfirmed Supabase Auth user.
    const { data, error: createUserError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
        user_metadata: {
          full_name: name,
          phone,
          pincode,
        },
      });

    if (createUserError || !data.user) {
      console.error("Create user error:", createUserError?.message);

      return NextResponse.json(
        {
          error:
            createUserError?.message ?? "Could not create your account.",
        },
        { status: 400 }
      );
    }

    userId = data.user.id;

    // Save the hashed OTP, not the original OTP.
    const { error: otpError } = await supabaseAdmin
      .from("pending_email_otps")
      .upsert(
        {
          email,
          user_id: userId,
          otp_hash: hashOtp(otp),
          expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
          attempts: 0,
        },
        { onConflict: "email" }
      );

    if (otpError) {
      console.error("Save OTP error:", otpError.message);
      throw new Error("Could not save the verification code.");
    }

    // Send the OTP email.
    await sendOtpEmail(email, otp);

    return NextResponse.json({
      success: true,
      message: "OTP sent successfully. It expires in 5 minutes.",
    });
  } catch (error) {
    console.error("Registration error:", error);

    // Clean up records created by this request if a later step fails.
    if (userId) {
      const { error: deleteOtpError } = await supabaseAdmin
        .from("pending_email_otps")
        .delete()
        .eq("email", email)
        .eq("user_id", userId);

      if (deleteOtpError) {
        console.error("OTP cleanup error:", deleteOtpError.message);
      }

      const { error: deleteUserError } =
        await supabaseAdmin.auth.admin.deleteUser(userId);

      if (deleteUserError) {
        console.error("User cleanup error:", deleteUserError.message);
      }
    }

    return NextResponse.json(
      {
        error:
          "Registration failed. Check the VS Code terminal for details.",
      },
      { status: 500 }
    );
  }
}
