import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type CartItem = {
  id?: string | number;
  product_id?: string | number;
  quantity: number;
};

type OrderItem = {
  product_id: string;
  name: string;
  quantity: number;
  price: number;
};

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
    console.error("Payment authentication error:", error?.message);
    return null;
  }

  return data.user;
}

export async function POST(request: NextRequest) {
  let createdOrderId: string | null = null;
  let createdUserId: string | null = null;

  try {
    // 1. Validate Razorpay credentials.
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
  console.error("Missing Razorpay environment variables.");

  return NextResponse.json(
    { error: "Payment configuration is missing on the server." },
    { status: 500 }
  );
}

    // 2. Authenticate the customer.
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in again." },
        { status: 401 }
      );
    }

    const userId = user.id;

    // 3. Read checkout information.
    const body = await request.json();

    const addressId = String(
      body.address_id ?? body.addressId ?? ""
    ).trim();

    const items = body.items as CartItem[];

    if (!addressId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          error: "Select a delivery address and add products to your cart.",
        },
        { status: 400 }
      );
    }

    // 4. Verify that the address belongs to this customer.
    const { data: address, error: addressError } = await supabaseAdmin
      .from("customer_addresses")
      .select("id, recipient_name, phone, address_line, city, state, pincode")
      .eq("id", addressId)
      .eq("user_id", userId)
      .maybeSingle();

    if (addressError) {
      console.error("Address lookup error:", addressError);

      return NextResponse.json(
        {
          error: "Unable to verify the delivery address.",
          details: addressError.message,
          code: addressError.code,
        },
        { status: 500 }
      );
    }

    if (!address) {
      return NextResponse.json(
        { error: "Choose a valid saved delivery address." },
        { status: 400 }
      );
    }

    // 5. Validate quantities and combine duplicate products.
    const quantities = new Map<string, number>();

    for (const item of items) {
      if (!item || typeof item !== "object") {
        return NextResponse.json(
          { error: "Invalid cart item." },
          { status: 400 }
        );
      }

      const productId = String(
        item.product_id ?? item.id ?? ""
      ).trim();

      const quantity = Number(item.quantity);

      if (
        !productId ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 100
      ) {
        return NextResponse.json(
          { error: "Invalid product or quantity in your cart." },
          { status: 400 }
        );
      }

      const combinedQuantity =
        (quantities.get(productId) ?? 0) + quantity;

      if (combinedQuantity > 100) {
        return NextResponse.json(
          { error: "A product quantity cannot exceed 100." },
          { status: 400 }
        );
      }

      quantities.set(productId, combinedQuantity);
    }

    // 6. Fetch product prices and stock from Supabase.
    const productIds = [...quantities.keys()];

    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, stock, is_active")
      .in("id", productIds);

    if (productsError) {
      console.error("Product lookup error:", productsError);

      return NextResponse.json(
        {
          error: "Unable to load cart products.",
          details: productsError.message,
          code: productsError.code,
        },
        { status: 500 }
      );
    }

    if (!products || products.length !== productIds.length) {
      return NextResponse.json(
        {
          error: "Some products are unavailable. Refresh your cart.",
        },
        { status: 400 }
      );
    }

    // 7. Calculate the trusted total.
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const product of products) {
      const quantity = quantities.get(String(product.id)) ?? 0;
      const price = Number(product.price);
      const stock = Number(product.stock ?? 0);

      if (
        quantity < 1 ||
        product.is_active === false ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        return NextResponse.json(
          { error: `${product.name} is unavailable.` },
          { status: 400 }
        );
      }

      if (!Number.isFinite(stock) || quantity > stock) {
        return NextResponse.json(
          {
            error: `Only ${Math.max(0, stock)} units of ${product.name} are available.`,
          },
          { status: 400 }
        );
      }

      orderItems.push({
        product_id: String(product.id),
        name: product.name,
        quantity,
        price,
      });

      totalAmount += price * quantity;
    }

    totalAmount = Math.round(
      (totalAmount + Number.EPSILON) * 100
    ) / 100;

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return NextResponse.json(
        { error: "The order total must be greater than zero." },
        { status: 400 }
      );
    }

    const amountInPaise = Math.round(totalAmount * 100);

    // 8. Create an order with Razorpay.
    const razorpayResponse = await fetch(
      "https://api.razorpay.com/v1/orders",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: "INR",
          receipt: `gg_${Date.now()}`,
          notes: {
            user_id: userId,
            address_id: addressId,
          },
        }),
        cache: "no-store",
      }
    );

    const razorpayData = await razorpayResponse.json().catch(() => null);

    if (!razorpayResponse.ok || !razorpayData?.id) {
      console.error("Razorpay order creation failed:", razorpayData);

      return NextResponse.json(
        {
          error: "Unable to create the online payment order.",
          details:
            razorpayData?.error?.description ??
            razorpayData?.error?.reason ??
            "Razorpay rejected the request. Check your test API credentials.",
        },
        { status: 502 }
      );
    }

    const razorpayOrderId = String(razorpayData.id);

    // 9. Save the order in Supabase.
    // The value UPI matches your previously reported orders constraint.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId,
        total_amount: totalAmount,
        payment_method: "UPI",
      })
      .select("id, user_id, total_amount, payment_method")
      .single();

    if (orderError || !order) {
      console.error("Save order error:", orderError);

      return NextResponse.json(
        {
          error: "Could not save the order in Supabase.",
          details: orderError?.message ?? "No order was returned.",
          code: orderError?.code ?? null,
          hint: orderError?.hint ?? null,
        },
        { status: 500 }
      );
    }

    createdOrderId = String(order.id);
    createdUserId = userId;

    // 10. Attach the delivery address.
    const { error: addressSaveError } = await supabaseAdmin
      .from("orders")
      .update({ address_id: address.id })
      .eq("id", order.id)
      .eq("user_id", userId);

    if (addressSaveError) {
      console.error("Save order address error:", addressSaveError);

      throw new Error(
        `Could not save the delivery address: ${addressSaveError.message}`
      );
    }

    // 11. Save order items.
    const orderItemRows = orderItems.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.name,
      quantity: item.quantity,
      unit_price: item.price,
    }));

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemRows);

    if (itemsError) {
      console.error("Save order items error:", itemsError);

      throw new Error(
        `Could not save order items: ${itemsError.message}`
      );
    }

    // 12. Save the pending payment record.
    // Confirm that order_payments allows payment_method = "Razorpay".
    const { error: paymentError } = await supabaseAdmin
      .from("order_payments")
      .insert({
        order_id: order.id,
        payment_method: "Razorpay",
        amount: totalAmount,
        payment_status: "pending",
        razorpay_order_id: razorpayOrderId,
      });

    if (paymentError) {
      console.error("Save payment record error:", paymentError);

      throw new Error(
        `Could not save payment: ${paymentError.message}`
      );
    }

    // 13. Return details required by the payment page.
    return NextResponse.json(
      {
        message: "Payment order created successfully.",
        key_id: keyId,
        order_id: order.id,
        razorpay_order_id: razorpayOrderId,
        amount: amountInPaise,
        currency: "INR",
        total_amount: totalAmount,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/payment/create-order error:", error);

    // Best-effort cleanup of a partially saved database order.
    if (createdOrderId && createdUserId) {
      const { error: cleanupError } = await supabaseAdmin
        .from("orders")
        .delete()
        .eq("id", createdOrderId)
        .eq("user_id", createdUserId);

      if (cleanupError) {
        console.error("Order cleanup failed:", cleanupError);
      }
    }

    return NextResponse.json(
      {
        error: "Unable to create the payment order.",
        details:
          error instanceof Error
            ? error.message
            : "Unknown server error.",
      },
      { status: 500 }
    );
  }
}