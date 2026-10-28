
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function GET() {
  try {
    const isValid = await isAdminSessionValid();

    if (!isValid) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("enquiries")
      .select("id, name, email, phone, subject, message, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Enquiries GET error:", error.message);

      return NextResponse.json(
        { message: "Unable to load enquiries." },
        { status: 500 }
      );
    }

    const enquiries = (data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      subject: item.subject,
      message: item.message,
      created_at: item.created_at,
    }));

    return NextResponse.json({
      reviews: [],
      enquiries,
    });
  } catch (error) {
    console.error("Admin reviews API error:", error);

    return NextResponse.json(
      { message: "Unexpected server error." },
      { status: 500 }
    );
  }
}
