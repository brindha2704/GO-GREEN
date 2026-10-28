
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

const SETTINGS_COLUMNS =
  "id, store_name, store_email, store_phone, store_address, currency, tax_percentage, shipping_fee, free_shipping_minimum, allow_orders, maintenance_mode, updated_at";

function toClientSettings(row: {
  id: number;
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address: string;
  currency: string;
  tax_percentage: number | string;
  shipping_fee: number | string;
  free_shipping_minimum: number | string;
  allow_orders: boolean;
  maintenance_mode: boolean;
  updated_at: string;
}) {
  return {
    id: row.id,
    storeName: row.store_name,
    storeEmail: row.store_email,
    storePhone: row.store_phone,
    storeAddress: row.store_address,
    currency: row.currency,
    taxPercentage: Number(row.tax_percentage),
    shippingFee: Number(row.shipping_fee),
    freeShippingMinimum: Number(row.free_shipping_minimum),
    allowOrders: row.allow_orders,
    maintenanceMode: row.maintenance_mode,
    updatedAt: row.updated_at,
  };
}

export async function GET() {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("store_settings")
      .select(SETTINGS_COLUMNS)
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Settings GET error:", error.message);
      return NextResponse.json(
        { message: "Unable to load store settings." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { message: "No settings record found. Run the setup SQL first." },
        { status: 404 }
      );
    }

    return NextResponse.json({ settings: toClientSettings(data) });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json(
      { message: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const storeName = String(body.storeName ?? "").trim();
    const storeEmail = String(body.storeEmail ?? "").trim();
    const storePhone = String(body.storePhone ?? "").trim();
    const storeAddress = String(body.storeAddress ?? "").trim();
    const currency = String(body.currency ?? "").trim().toUpperCase();

    const taxPercentage = Number(body.taxPercentage);
    const shippingFee = Number(body.shippingFee);
    const freeShippingMinimum = Number(body.freeShippingMinimum);

    if (!storeName || storeName.length > 150) {
      return NextResponse.json(
        { message: "Store name is required and must be under 150 characters." },
        { status: 400 }
      );
    }

    if (
      !["INR", "USD", "EUR", "GBP", "JPY"].includes(currency)
    ) {
      return NextResponse.json(
        { message: "Unsupported currency." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(taxPercentage) ||
      taxPercentage < 0 ||
      taxPercentage > 100
    ) {
      return NextResponse.json(
        { message: "Tax percentage must be between 0 and 100." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(shippingFee) ||
      shippingFee < 0 ||
      !Number.isFinite(freeShippingMinimum) ||
      freeShippingMinimum < 0
    ) {
      return NextResponse.json(
        { message: "Shipping amounts must be valid non-negative numbers." },
        { status: 400 }
      );
    }

    if (
      typeof body.allowOrders !== "boolean" ||
      typeof body.maintenanceMode !== "boolean"
    ) {
      return NextResponse.json(
        { message: "Order and maintenance settings must be true or false." },
        { status: 400 }
      );
    }

    const { data: existing, error: readError } = await supabaseAdmin
      .from("store_settings")
      .select("id")
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (readError) {
      console.error("Settings lookup error:", readError.message);
      return NextResponse.json(
        { message: "Unable to find store settings." },
        { status: 500 }
      );
    }

    if (!existing) {
      return NextResponse.json(
        { message: "Settings record is missing. Run the setup SQL again." },
        { status: 404 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("store_settings")
      .update({
        store_name: storeName,
        store_email: storeEmail,
        store_phone: storePhone,
        store_address: storeAddress,
        currency,
        tax_percentage: taxPercentage,
        shipping_fee: shippingFee,
        free_shipping_minimum: freeShippingMinimum,
        allow_orders: body.allowOrders,
        maintenance_mode: body.maintenanceMode,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select(SETTINGS_COLUMNS)
      .single();

    if (error) {
      console.error("Settings update error:", error.message);
      return NextResponse.json(
        { message: "Unable to save store settings." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Store settings saved successfully.",
      settings: toClientSettings(data),
    });
  } catch (error) {
    console.error("Settings PUT error:", error);
    return NextResponse.json(
      { message: "Unexpected server error." },
      { status: 500 }
    );
  }
}
