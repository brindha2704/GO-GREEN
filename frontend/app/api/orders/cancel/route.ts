
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

function isMissingColumnError(message: string, column: string) {
  const text = message.toLowerCase();
  const name = column.toLowerCase();

  return (
    text.includes(name) &&
    (text.includes("column") ||
      text.includes("schema cache") ||
      text.includes("does not exist") ||
      text.includes("could not find"))
  );
}

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { success: false, message: "Please sign in to cancel your order." },
        { status: 401 }
      );
    }

    const accessToken = authorization.slice("Bearer ".length).trim();

    if (!accessToken) {
      return NextResponse.json(
        { success: false, message: "Your session is invalid. Please sign in again." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return NextResponse.json(
        { success: false, message: "Your session has expired. Please sign in again." },
        { status: 401 }
      );
    }

    let body: { orderId?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid request body." },
        { status: 400 }
      );
    }

    const orderId = body.orderId;

    if (
      (typeof orderId !== "string" && typeof orderId !== "number") ||
      String(orderId).trim() === ""
    ) {
      return NextResponse.json(
        { success: false, message: "A valid order ID is required." },
        { status: 400 }
      );
    }

    const updateOrder = (statusColumn: "status" | "order_status") =>
      supabaseAdmin
        .from("orders")
        .update({ [statusColumn]: "cancelled" })
        .eq("id", String(orderId))
        .eq("user_id", user.id)
        .in(statusColumn, ["pending", "confirmed"])
        .select("id")
        .maybeSingle();

    let updateResult = await updateOrder("status");

    if (
      updateResult.error &&
      isMissingColumnError(updateResult.error.message, "status")
    ) {
      updateResult = await updateOrder("order_status");
    }

    if (updateResult.error) {
      console.error("Order cancellation failed:", updateResult.error.message);

      return NextResponse.json(
        { success: false, message: "Unable to cancel the order." },
        { status: 500 }
      );
    }

    if (!updateResult.data) {
      const { data: existingOrder, error: lookupError } = await supabaseAdmin
        .from("orders")
        .select("id")
        .eq("id", String(orderId))
        .eq("user_id", user.id)
        .maybeSingle();

      if (lookupError) {
        return NextResponse.json(
          {
            success: false,
            message: "Unable to verify the order.",
          },
          { status: 500 }
        );
      }

      if (!existingOrder) {
        return NextResponse.json(
          {
            success: false,
            message: "Order not found for your account.",
          },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: "This order is no longer eligible for cancellation.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Order cancelled successfully.",
      order: { id: updateResult.data.id, status: "cancelled" },
    });
  } catch (error) {
    console.error("POST /api/orders/cancel failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "An unexpected error occurred while cancelling the order.",
      },
      { status: 500 }
    );
  }
}
