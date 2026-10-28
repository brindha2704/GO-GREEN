
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

async function getUser(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return null;
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    console.error("Address authentication error:", error?.message);
    return null;
  }

  return data.user;
}

// GET: Load addresses belonging to the signed-in customer.
export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to view your addresses." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("customer_addresses")
      .select(
        "id, recipient_name, phone, address_line, city, state, pincode, is_default, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Load addresses database error:", error);

      return NextResponse.json(
        {
          error: "Unable to load addresses.",
          details: error.message,
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { addresses: data ?? [] },
      { status: 200 }
    );
  } catch (error) {
    console.error("Addresses GET error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while loading addresses." },
      { status: 500 }
    );
  }
}

// POST: Save a new address for the signed-in customer.
export async function POST(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to save an address." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const recipient_name = String(body.recipient_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address_line = String(body.address_line ?? "").trim();
    const city = String(body.city ?? "").trim();
    const state = String(body.state ?? "").trim();
    const pincode = String(body.pincode ?? "").trim();
    const is_default = body.is_default === true;

    if (
      !recipient_name ||
      !phone ||
      !address_line ||
      !city ||
      !state ||
      !pincode
    ) {
      return NextResponse.json(
        { error: "Please complete all address fields." },
        { status: 400 }
      );
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    if (!/^[0-9]{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit PIN code." },
        { status: 400 }
      );
    }

    // If this is the default address, unset the previous default.
    if (is_default) {
      const { error: defaultError } = await supabaseAdmin
        .from("customer_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);

      if (defaultError) {
        console.error("Update default address error:", defaultError);

        return NextResponse.json(
          { error: "Unable to update the default address." },
          { status: 500 }
        );
      }
    }

    const { data, error } = await supabaseAdmin
      .from("customer_addresses")
      .insert({
        user_id: user.id,
        recipient_name,
        phone,
        address_line,
        city,
        state,
        pincode,
        is_default,
      })
      .select(
        "id, recipient_name, phone, address_line, city, state, pincode, is_default, created_at"
      )
      .single();

    if (error) {
      console.error("Save address database error:", error);

      return NextResponse.json(
        {
          error: "Unable to save the address.",
          details: error.message,
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: "Address saved successfully.",
        address: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Addresses POST error:", error);

    return NextResponse.json(
      { error: "Invalid address request." },
      { status: 400 }
    );
  }
}
