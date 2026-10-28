
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

async function getUser(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  return error ? null : data.user;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getUser(request);

  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    const body = await request.json();
    const recipient_name = String(body.recipient_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address_line = String(body.address_line ?? "").trim();
    const city = String(body.city ?? "").trim();
    const state = String(body.state ?? "").trim();
    const pincode = String(body.pincode ?? "").trim();
    const is_default = body.is_default === true;

    if (
      !recipient_name || !phone || !address_line || !city || !state ||
      !/^\d{6}$/.test(pincode)
    ) {
      return NextResponse.json({ error: "Complete all fields and enter a valid 6-digit PIN code." }, { status: 400 });
    }

    if (is_default) {
      await supabaseAdmin
        .from("customer_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);
    }

    const { data, error } = await supabaseAdmin
      .from("customer_addresses")
      .update({ recipient_name, phone, address_line, city, state, pincode, is_default })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id, recipient_name, phone, address_line, city, state, pincode, is_default")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Unable to update address." }, { status: 500 });
    }

    if (!data) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    return NextResponse.json({ address: data });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getUser(request);

  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { id } = await context.params;

  const { data, error } = await supabaseAdmin
    .from("customer_addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Unable to delete address." }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "Address not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
