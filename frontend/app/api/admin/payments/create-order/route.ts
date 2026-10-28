import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request: NextRequest) {
  try {
    // 1. Read Razorpay credentials from frontend/.env.local.
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (!keyId || !keySecret) {
      console.error("Razorpay environment variables are missing.");

      return NextResponse.json(
        { message: "Razorpay keys are missing. Check frontend/.env.local." },
        { status: 500 }
      );
    }

    // 2. Authenticate the customer.
    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { message: "Please sign in to continue." },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { message: "Your session is invalid. Please sign in again." },
        { status: 401 }
      );
    }

    // 3. Validate the request.
    const body = await request.json();
    const addressId = body.address_id;
    const rawItems = body.items;

    if (
      addressId === undefined ||
      addressId === null ||
      !Array.isArray(rawItems) ||
      rawItems.length === 0
    ) {
      return NextResponse.json(
        { message: "A delivery address and cart items are required." },
        { status: 400 }
      );
    }

    // 4. Verify that the address belongs to the customer.
    const { data: address, error: addressError } = await supabaseAdmin
      .from("customer_addresses")
      .select("id")
      .eq("id", addressId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (addressError || !address) {
      console.error("Address lookup error:", addressError?.message);

      return NextResponse.json(
        { message: "Please select a valid delivery address." },
        { status: 400 }
      );
    }

    // 5. Validate quantities and combine duplicate products.
    const quantities = new Map<string, number>();

    for (const item of rawItems) {
      const productId = String(item?.product_id ?? item?.id ?? "");
      const quantity = Number(item?.quantity);

      if (
        !productId.trim() ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > 100
      ) {
        return NextResponse.json(
          { message: "One or more cart items are invalid." },
          { status: 400 }
        );
      }

      const combined = (quantities.get(productId) ?? 0) + quantity;

      if (combined > 100) {
        return NextResponse.json(
          { message: "Maximum quantity per product is 100." },
          { status: 400 }
        );
      }

      quantities.set(productId, combined);
    }

    // 6. Load trusted prices from Supabase.
    const productIds = [...quantities.keys()];

    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, stock, is_active")
      .in("id", productIds);

    if (
      productsError ||
      !products ||
      products.length !== productIds.length
    ) {
      console.error("Product lookup error:", productsError?.message);

      return NextResponse.json(
        { message: "Some products are unavailable." },
        { status: 400 }
      );
    }

    let totalPaise = 0;

    const orderItems: {
      product_id: string | number;
      product_name: string;
      quantity: number;
      unit_price: number;
    }[] = [];

    for (const product of products) {
      const quantity = quantities.get(String(product.id)) ?? 0;
      const price = Number(product.price);

      if (
        product.is_active === false ||
        !Number.isFinite(price) ||
        price <= 0
      ) {
        return NextResponse.json(
          { message: `Product ${product.name} is unavailable.` },
          { status: 400 }
        );
      }

      if (
        product.stock !== null &&
        product.stock !== undefined &&
        (!Number.isFinite(Number(product.stock)) ||
          Number(product.stock) < quantity)
      ) {
        return NextResponse.json(
          { message: `Insufficient stock for ${product.name}.` },
          { status: 400 }
        );
      }

      const unitPricePaise = Math.round(price * 100);

      if (!Number.isSafeInteger(unitPricePaise)) {
        return NextResponse.json(
          { message: `Invalid price for ${product.name}.` },
          { status: 400 }
        );
      }

      totalPaise += unitPricePaise * quantity;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        quantity,
        unit_price: price,
      });
    }

    if (
      !Number.isSafeInteger(totalPaise) ||
      totalPaise <= 0 ||
      totalPaise > 100000000
    ) {
      return NextResponse.json(
        { message: "The order total is invalid." },
        { status: 400 }
      );
    }

    // 7. Create the Razorpay order.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: totalPaise,
      currency: "INR",
      receipt: `gg_${randomBytes(12).toString("hex")}`,
      notes: {
        user_id: user.id,
        address_id: String(addressId),
      },
    });

    // 8. Insert the pending order into Supabase.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: user.id,
        total_amount: totalPaise / 100,
        payment_method: "UPI",
        address_id: addressId,
      })
      .select("id, user_id, total_amount, payment_method")
      .single();

    if (orderError || !order) {
      // Print the actual database error in the VS Code terminal.
      console.error("Create online order error:", orderError);

      return NextResponse.json(
        {
          message: "Could not save the order in Supabase.",
          details: orderError?.message ?? "No order record was returned.",
          code: orderError?.code ?? null,
        },
        { status: 500 }
      );
    }

    // 9. Insert the order items.
    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(
        orderItems.map((item) => ({
          order_id: order.id,
          ...item,
        }))
      );

    if (itemsError) {
      console.error("Save order items error:", itemsError);

      await supabaseAdmin.from("orders").delete().eq("id", order.id);

      return NextResponse.json(
        {
          message: "Unable to save order items.",
          details: itemsError.message,
          code: itemsError.code,
        },
        { status: 500 }
      );
    }

    // 10. Save the payment as pending.
    const { error: paymentError } = await supabaseAdmin
      .from("order_payments")
      .insert({
        order_id: order.id,
        payment_method: "Razorpay",
        amount: totalPaise / 100,
        payment_status: "pending",
        razorpay_order_id: razorpayOrder.id,
      });

    if (paymentError) {
      console.error("Save payment record error:", paymentError);

      await supabaseAdmin.from("orders").delete().eq("id", order.id);

      return NextResponse.json(
        {
          message: "Unable to save the payment record.",
          details: paymentError.message,
          code: paymentError.code,
        },
        { status: 500 }
      );
    }

    // 11. Return the details required by Razorpay Checkout.
    return NextResponse.json({
      success: true,
      key_id: keyId,
      razorpay_order_id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      order_id: String(order.id),
      customer: {
        name: user.user_metadata?.full_name ?? "",
        email: user.email ?? "",
        contact: user.phone ?? "",
      },
    });
  } catch (error) {
    console.error("Create Razorpay order error:", error);

    return NextResponse.json(
      {
        message: "Unable to create the online payment order.",
        details:
          error instanceof Error
            ? error.message
            : "Unexpected server error.",
      },
      { status: 500 }
    );
  }
}
