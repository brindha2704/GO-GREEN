
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Verify the admin session.
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { message: "Product ID is required." },
        { status: 400 }
      );
    }

    // Validate the requested stock quantity.
    let body: { stock?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const stock = body.stock;

    if (
      typeof stock !== "number" ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        {
          message:
            "Stock must be a whole number greater than or equal to zero.",
        },
        { status: 400 }
      );
    }

    // Update the product stock in Supabase.
    const { data, error } = await supabaseAdmin
      .from("products")
      .update({ stock })
      .eq("id", id)
      .select("id, stock")
      .maybeSingle();

    if (error) {
      console.error("Inventory stock update error:", error);

      return NextResponse.json(
        {
          message: "Unable to update product stock.",
          details: error.message,
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Stock updated successfully.",
      product: data,
    });
  } catch (error) {
    console.error("Inventory PATCH error:", error);

    return NextResponse.json(
      { message: "Unexpected error updating stock." },
      { status: 500 }
    );
  }
}
