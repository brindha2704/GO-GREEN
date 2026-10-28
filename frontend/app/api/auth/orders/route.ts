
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
    console.error("Order authentication error:", error?.message);
    return null;
  }

  return data.user;
}

export async function POST(request: NextRequest) {
  let createdOrderId: string | null = null;
  let createdUserId: string | null = null;

  try {
    // 1. Authenticate the customer.
    const user = await getUser(request);

    if (!user) {
      return NextResponse.json(
        { error: "Please sign in again." },
        { status: 401 }
      );
    }

    // Keep a non-null user ID for all later operations.
    const userId = user.id;

    // 2. Read checkout data.
    const body = await request.json();

    const addressId = String(
      body.address_id ?? body.addressId ?? ""
    ).trim();

    const items = body.items;

    if (!addressId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          error:
            "Select a saved delivery address and add products to your cart.",
        },
        { status: 400 }
      );
    }

    // This endpoint supports Cash on Delivery.
    const paymentMethod = "Cash on Delivery";

    // 3. Verify the address belongs to the signed-in customer.
    const { data: address, error: addressError } = await supabaseAdmin
      .from("customer_addresses")
      .select(
        "id, recipient_name, phone, address_line, city, state, pincode"
      )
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

    // 4. Validate and combine duplicate cart items.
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

      const combined = (quantities.get(productId) ?? 0) + quantity;

      if (combined > 100) {
        return NextResponse.json(
          { error: "A product quantity cannot exceed 100." },
          { status: 400 }
        );
      }

      quantities.set(productId, combined);
    }

    // 5. Load trusted prices and stock from the database.
    const productIds = [...quantities.keys()];

    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, image, stock, is_active")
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
          error: "Some cart products are unavailable. Refresh your cart.",
        },
        { status: 400 }
      );
    }

    // 6. Validate products and calculate the order total.
    const orderItems: Array<{
      product_id: number | string;
      name: string;
      quantity: number;
      price: number;
    }> = [];

    let total = 0;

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
        product_id: product.id,
        name: product.name,
        quantity,
        price,
      });

      total += price * quantity;
    }

    total = Math.round((total + Number.EPSILON) * 100) / 100;

    // Cleanup helper uses userId, which is guaranteed to be a string.
    async function cleanupOrder(orderId: string) {
      const { error } = await supabaseAdmin
        .from("orders")
        .delete()
        .eq("id", orderId)
        .eq("user_id", userId);

      if (error) {
        console.error("Order cleanup error:", error);
      }
    }

    // 7. Create the order.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId,
        total_amount: total,
        payment_method: paymentMethod,
      })
      .select("id, user_id, total_amount, payment_method")
      .single();

    if (orderError || !order) {
      console.error("Create order database error:", orderError);

      return NextResponse.json(
        {
          error: "Unable to save the order.",
          details: orderError?.message ?? "No order was returned.",
          code: orderError?.code ?? null,
          hint: orderError?.hint ?? null,
        },
        { status: 500 }
      );
    }

    createdOrderId = String(order.id);
    createdUserId = userId;

    // 8. Attach the delivery address.
    const { error: addressSaveError } = await supabaseAdmin
      .from("orders")
      .update({ address_id: address.id })
      .eq("id", order.id)
      .eq("user_id", userId);

    if (addressSaveError) {
      console.error("Attach address to order error:", addressSaveError);

      await cleanupOrder(String(order.id));
      createdOrderId = null;

      return NextResponse.json(
        {
          error: "Unable to attach the delivery address to your order.",
          details: addressSaveError.message,
          code: addressSaveError.code,
        },
        { status: 500 }
      );
    }

    // 9. Save the products using your existing order_items columns.
    const orderItemRows = orderItems.map((item) => ({
      order_id: order.id,
      product_id: String(item.product_id),
      product_name: item.name,
      quantity: item.quantity,
      unit_price: item.price,
    }));

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(orderItemRows);

    if (itemsError) {
      console.error("Save order items error:", itemsError);

      await cleanupOrder(String(order.id));
      createdOrderId = null;

      return NextResponse.json(
        {
          error: "Unable to save the order items.",
          details: itemsError.message,
          code: itemsError.code,
          hint: itemsError.hint,
        },
        { status: 500 }
      );
    }

    // 10. Save the payment record.
    const { error: paymentError } = await supabaseAdmin
      .from("order_payments")
      .insert({
        order_id: order.id,
        payment_method: paymentMethod,
        amount: total,
        payment_status: "pending",
      });

    if (paymentError) {
      console.error("Save payment record error:", paymentError);

      await cleanupOrder(String(order.id));
      createdOrderId = null;

      return NextResponse.json(
        {
          error: "Unable to save the payment record.",
          details: paymentError.message,
          code: paymentError.code,
          hint: paymentError.hint,
        },
        { status: 500 }
      );
    }

    // 11. Return success after all records have been saved.
    return NextResponse.json(
      {
        message: "Order placed successfully.",
        order: {
          ...order,
          address_id: address.id,
          delivery_address: address,
          items: orderItems,
          status: "pending",
          payment_status: "pending",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders unexpected error:", error);

    // Best-effort cleanup if an unexpected error occurs.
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
        error: "Unable to process the order.",
        details:
          error instanceof Error
            ? error.message
            : "Unknown server error.",
      },
      { status: 500 }
    );
  }
}
