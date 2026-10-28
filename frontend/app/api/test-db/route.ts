
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Supabase database test failed:", error.message);

      return NextResponse.json(
        {
          connected: false,
          message: "Database query failed. Check the server logs.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      connected: true,
      message: "Supabase database query successful.",
      productsQuerySuccessful: true,
      sampleRowsReturned: data.length,
    });
  } catch (error) {
    console.error("Database test error:", error);

    return NextResponse.json(
      {
        connected: false,
        message: "Unable to connect to the database.",
      },
      { status: 500 }
    );
  }
}
