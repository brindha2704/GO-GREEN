
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name ?? "")
      .trim()
      .replace(/\s+/g, " ");

    const password = String(body.password ?? "");

    if (!name || !password) {
      return NextResponse.json(
        { error: "Enter your registered name and password." },
        { status: 400 }
      );
    }

    const { data: profiles, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name")
      .ilike("full_name", name)
      .limit(2);

    if (profileError) {
      console.error("Profile lookup error:", profileError.message);

      return NextResponse.json(
        { error: "Unable to check your account." },
        { status: 500 }
      );
    }

    if (!profiles || profiles.length === 0) {
      return NextResponse.json(
        { error: "Incorrect name or password." },
        { status: 401 }
      );
    }

    if (profiles.length > 1) {
      return NextResponse.json(
        { error: "Multiple accounts use this name. Please use a unique name." },
        { status: 409 }
      );
    }

    const userId = profiles[0].id;

    const { data: userResult, error: userError } =
      await supabaseAdmin.auth.admin.getUserById(userId);

    if (userError || !userResult.user?.email) {
      return NextResponse.json(
        { error: "Unable to find the account for this name." },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !anonKey) {
      console.error("Missing Supabase public environment variables.");

      return NextResponse.json(
        { error: "Login service is not configured." },
        { status: 500 }
      );
    }

    const authClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: authData, error: authError } =
      await authClient.auth.signInWithPassword({
        email: userResult.user.email,
        password,
      });

    if (authError || !authData.user || !authData.session) {
      return NextResponse.json(
        { error: "Incorrect name or password." },
        { status: 401 }
      );
    }

    const { error: historyError } = await supabaseAdmin
      .from("login_history")
      .insert({
        user_id: authData.user.id,
        email: authData.user.email,
        login_status: "success",
      });

    if (historyError) {
      console.error("Login history error:", historyError.message);
    }

    return NextResponse.json({
      success: true,
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      },
    });
  } catch (error) {
    console.error("Name login error:", error);

    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
