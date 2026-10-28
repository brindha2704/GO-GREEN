
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    success: true,
    message: "Go Green Shop payment API is running.",
    endpoints: {
      createOrder: "/api/payment/create-order",
      verifyPayment: "/api/payment/verify",
    },
  });
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      error:
        "Use /api/payment/create-order to create a payment order or /api/payment/verify to verify a payment.",
    },
    { status: 400 }
  );
}
