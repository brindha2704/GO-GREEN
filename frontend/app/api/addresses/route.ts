
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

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
    return null;
  }

  return data.user;
}

async function readBody(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }

    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

const ADDRESS_FIELDS =
  "id, recipient_name, phone, address_line, city, state, pincode, is_default, created_at";

// GET: Retrieve the logged-in user's saved addresses.
export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to view your saved addresses." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("customer_addresses")
      .select(ADDRESS_FIELDS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Load addresses error:", error);

      return NextResponse.json(
        { error: "Unable to load addresses." },
        { status: 500 }
      );
    }

    return NextResponse.json({ addresses: data ?? [] });
  } catch (error) {
    console.error("Address GET error:", error);

    return NextResponse.json(
      { error: "Unexpected error while loading addresses." },
      { status: 500 }
    );
  }
}

// POST: Save a new address for the logged-in user.
export async function POST(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to save an address." },
        { status: 401 }
      );
    }

    const body = await readBody(request);

    if (!body) {
      return NextResponse.json(
        { error: "Invalid address request." },
        { status: 400 }
      );
    }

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
      !/^\d{6}$/.test(pincode)
    ) {
      return NextResponse.json(
        {
          error:
            "Complete all fields and enter a valid 6-digit PIN code.",
        },
        { status: 400 }
      );
    }

    if (!/^\d{10}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    // If this is the default address, clear the previous default
    // for this user before inserting the new address.
    if (is_default) {
      const { error: updateError } = await supabaseAdmin
        .from("customer_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .eq("is_default", true);

      if (updateError) {
        console.error("Default address error:", updateError);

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
      .select(ADDRESS_FIELDS)
      .single();

    if (error) {
      console.error("Save address error:", error);

      return NextResponse.json(
        { error: "Unable to save the address." },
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
    console.error("Address POST error:", error);

    return NextResponse.json(
      { error: "Unexpected error while saving the address." },
      { status: 500 }
    );
  }
}
