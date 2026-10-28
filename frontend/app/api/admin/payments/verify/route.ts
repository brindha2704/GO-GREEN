import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const secret = process.env.WaB0StdlLrmhI1qno9xLU0sz;

    if (!secret) {
      return NextResponse.json(
        { error: "Razorpay secret is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) {
      return NextResponse.json(
        { verified: false, error: "Invalid payment details." },
        { status: 400 }
      );
    }

    const expectedSignature = createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();

    const receivedSignature = Buffer.from(razorpay_signature, "hex");

    const verified =
      receivedSignature.length === expectedSignature.length &&
      timingSafeEqual(receivedSignature, expectedSignature);

    if (!verified) {
      return NextResponse.json(
        { verified: false, error: "Payment verification failed." },
        { status: 400 }
      );
    }

    // Before marking an order as paid, also confirm the payment
    // with Razorpay's API and validate the order and amount.
    // Update your Supabase order only after those checks succeed.

    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("Payment verification failed:", error);

    return NextResponse.json(
      { verified: false, error: "Unable to verify payment." },
      { status: 500 }
    );
  }
}
