
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select(
        "id, name, category, price, original_price, image, description, stock, rating, rating_count, is_active"
      )
      .eq("is_active", true)
      .order("id", { ascending: false });

    if (error) {
      console.error("Products API database error:", error);

      return NextResponse.json(
        {
          error: "Unable to load products.",
          details: error.message,
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      products: data ?? [],
    });
  } catch (error) {
    console.error("Products API error:", error);

    return NextResponse.json(
      {
        error: "Products API failed.",
        details:
          error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
