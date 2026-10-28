
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function GET() {
  try {
    const authorized = await isAdminSessionValid();

    if (!authorized) {
      return NextResponse.json(
        { message: "Unauthorized. Please log in as admin." },
        { status: 401 }
      );
    }

    // Read customer profiles from Supabase.
    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, phone, address, pincode, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Load customers failed:", error.message);

      return NextResponse.json(
        { message: "Unable to load customers from the database." },
        { status: 500 }
      );
    }

    // Get email addresses for the profile IDs from Supabase Auth.
    const customers = await Promise.all(
      (profiles ?? []).map(async (profile) => {
        const { data, error: userError } =
          await supabaseAdmin.auth.admin.getUserById(profile.id);

        return {
          ...profile,
          email: userError ? null : data.user?.email ?? null,
        };
      })
    );

    return NextResponse.json({ customers });
  } catch (error) {
    console.error("Customers API error:", error);

    return NextResponse.json(
      { message: "An unexpected error occurred while loading customers." },
      { status: 500 }
    );
  }
}
