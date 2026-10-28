import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import Razorpay from "razorpay";
import { supabaseAdmin } from "@/lib/supabase-admin";

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

export async function POST(request: NextRequest) {
  try {
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { message: "Razorpay is not configured." },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : null;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in again." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      order_id: orderId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = body;

    if (
      typeof orderId !== "string" ||
      typeof razorpayOrderId !== "string" ||
      typeof razorpayPaymentId !== "string" ||
      typeof razorpaySignature !== "string" ||
      !orderId ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return NextResponse.json(
        { message: "Missing payment verification details." },
        { status: 400 }
      );
    }

    const expectedSignature = createHmac("sha256", keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpaySignature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        { message: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, total_amount")
      .eq("id", orderId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (orderError) {
      console.error("Payment order lookup error:", orderError);
      return NextResponse.json(
        { message: "Unable to verify the order." },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { message: "Order not found." },
        { status: 404 }
      );
    }

    const { data: paymentRecord, error: paymentRecordError } =
      await supabaseAdmin
        .from("order_payments")
        .select("order_id, amount, payment_status, razorpay_order_id")
        .eq("order_id", order.id)
        .maybeSingle();

    if (paymentRecordError) {
      console.error("Payment record lookup error:", paymentRecordError);
      return NextResponse.json(
        { message: "Unable to verify the payment record." },
        { status: 500 }
      );
    }

    if (
      !paymentRecord ||
      paymentRecord.razorpay_order_id !== razorpayOrderId
    ) {
      return NextResponse.json(
        { message: "Payment record does not match this order." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    const razorpayPayment = await razorpay.payments.fetch(
      razorpayPaymentId
    );

    const expectedAmount = Math.round(Number(order.total_amount) * 100);
    const recordedAmount = Math.round(Number(paymentRecord.amount) * 100);

    if (
      razorpayPayment.order_id !== razorpayOrderId ||
      razorpayPayment.amount !== expectedAmount ||
      recordedAmount !== expectedAmount ||
      razorpayPayment.currency !== "INR"
    ) {
      return NextResponse.json(
        { message: "Payment details do not match the order." },
        { status: 400 }
      );
    }

    if (razorpayPayment.status !== "captured") {
      return NextResponse.json(
        {
          message:
            "Payment has not been captured yet. Please check the payment status before retrying.",
          payment_status: razorpayPayment.status,
        },
        { status: 409 }
      );
    }

    if (paymentRecord.payment_status === "paid") {
      return NextResponse.json({
        success: true,
        message: "Payment has already been verified.",
        order_id: order.id,
        payment_status: "paid",
      });
    }

    const { data: updatedPayment, error: updateError } =
      await supabaseAdmin
        .from("order_payments")
        .update({
          payment_status: "paid",
          razorpay_payment_id: razorpayPaymentId,
        })
        .eq("order_id", order.id)
        .eq("razorpay_order_id", razorpayOrderId)
        .eq("payment_status", "pending")
        .select("order_id")
        .maybeSingle();

    if (updateError) {
      console.error("Payment update error:", updateError);
      return NextResponse.json(
        { message: "Unable to update the payment record." },
        { status: 500 }
      );
    }

    if (!updatedPayment) {
      return NextResponse.json(
        {
          message:
            "Payment record was already updated or is no longer pending. Please check the order status.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment verified successfully.",
      order_id: order.id,
      payment_status: "paid",
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    return NextResponse.json(
      { message: "Unable to verify the payment." },
      { status: 500 }
    );
  }
}
