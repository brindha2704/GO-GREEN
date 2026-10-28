
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function GET() {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .select(
        "id, name, category, price, stock, image, is_active"
      )
      .order("id", { ascending: false });

    if (error) {
      console.error("Inventory GET error:", error.message);

      return NextResponse.json(
        { message: "Unable to load inventory." },
        { status: 500 }
      );
    }

    return NextResponse.json({ products: data ?? [] });
  } catch (error) {
    console.error("Inventory API error:", error);

    return NextResponse.json(
      { message: "Unexpected inventory error." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    let body: { id?: unknown; stock?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const id = String(body.id ?? "").trim();
    const stock = body.stock;

    if (!id || id.length > 100) {
      return NextResponse.json(
        { message: "A valid product ID is required." },
        { status: 400 }
      );
    }

    if (
      typeof stock !== "number" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { message: "Stock must be a non-negative whole number." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .update({ stock })
      .eq("id", id)
      .select("id, name, stock")
      .maybeSingle();

    if (error) {
      console.error("Inventory stock update error:", error.message);

      return NextResponse.json(
        { message: "Unable to update stock." },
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
