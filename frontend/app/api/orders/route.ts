
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

const PAYMENT_METHOD = "Cash on Delivery";

type RequestedItem = {
  product_id?: unknown;
  id?: unknown;
  quantity?: unknown;
};

type ProductRecord = {
  id: string | number;
  name: string;
  price: number | string;
  stock?: number | null;
  is_active?: boolean | null;
  [key: string]: unknown;
};

type OrderItem = {
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  image: string | null;
};

async function getUser(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7).trim();

  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);

  if (error || !data.user) {
    console.error("Order authentication error:", error?.message);
    return null;
  }

  return data.user;
}

function getProductImage(product: ProductRecord): string | null {
  const possibleFields = [
    "image_url",
    "image",
    "imageUrl",
    "product_image",
    "image_path",
    "thumbnail",
    "thumbnail_url",
  ];

  for (const field of possibleFields) {
    const value = product[field];

    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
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

    const userId = user.id;

    // 2. Read and validate the request.
    let body: {
      address_id?: unknown;
      addressId?: unknown;
      items?: unknown;
      payment_method?: unknown;
      paymentMethod?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const addressId = String(
      body.address_id ?? body.addressId ?? ""
    ).trim();

    const items = body.items;

    if (!addressId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          error:
            "Select a delivery address and add products to your cart.",
        },
        { status: 400 }
      );
    }

    const requestedPaymentMethod = String(
      body.payment_method ?? body.paymentMethod ?? "COD"
    ).trim();

    if (
      !["COD", "Cash on Delivery", "Cash on delivery"].includes(
        requestedPaymentMethod
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Online payment is not enabled. Please choose Cash on Delivery.",
        },
        { status: 400 }
      );
    }

    // 3. Verify the saved address belongs to this customer.
    const { data: address, error: addressError } = await supabaseAdmin
      .from("customer_addresses")
      .select("id")
      .eq("id", addressId)
      .eq("user_id", userId)
      .maybeSingle();

    if (addressError) {
      console.error("Address lookup error:", addressError);

      return NextResponse.json(
        {
          error: "Unable to verify your delivery address.",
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

    // 4. Validate quantities and combine duplicate products.
    const quantities = new Map<string, number>();

    for (const item of items as RequestedItem[]) {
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
          { error: "Invalid product or quantity." },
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

    // 5. Fetch current product details, prices and image fields.
    // select("*") avoids assuming a specific image-column name.
    const productIds = [...quantities.keys()];

    const { data: productData, error: productsError } =
      await supabaseAdmin
        .from("products")
        .select("*")
        .in("id", productIds);

    if (productsError) {
      console.error("Product lookup error:", productsError);

      return NextResponse.json(
        {
          error: "Unable to load products.",
          details: productsError.message,
          code: productsError.code,
        },
        { status: 500 }
      );
    }

    const products = (productData ?? []) as ProductRecord[];

    if (products.length !== productIds.length) {
      return NextResponse.json(
        {
          error:
            "Some products could not be found. Refresh your cart.",
        },
        { status: 400 }
      );
    }

    // 6. Prepare order items using current database prices.
    const orderItems: OrderItem[] = [];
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
        product_id: String(product.id),
        product_name: String(product.name),
        quantity,
        unit_price: price,
        image: getProductImage(product),
      });

      total += price * quantity;
    }

    total = Math.round((total + Number.EPSILON) * 100) / 100;

    // 7. Create the order.
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId,
        total_amount: total,
        payment_method: PAYMENT_METHOD,
        address_id: address.id,
      })
      .select(
        "id, user_id, total_amount, payment_method, address_id, order_status, created_at"
      )
      .single();

    if (orderError || !order) {
      console.error("Create order error:", orderError);

      return NextResponse.json(
        {
          error: "Unable to save the order.",
          details: orderError?.message,
          code: orderError?.code,
          hint: orderError?.hint,
        },
        { status: 500 }
      );
    }

    createdOrderId = String(order.id);
    createdUserId = userId;

    // 8. Save order items using your existing table columns.
    // Images are returned in the API response, not inserted into
    // order_items, so no image column is required there.
    const rows = orderItems.map((item) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
    }));

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(rows);

    if (itemsError) {
      console.error("Save order items error:", itemsError);
      await cleanupOrder(order.id, userId);
      createdOrderId = null;

      return NextResponse.json(
        {
          error: "Unable to save the order items.",
          details: itemsError.message,
          code: itemsError.code,
        },
        { status: 500 }
      );
    }

    // 9. Save the pending COD payment record.
    const { error: paymentError } = await supabaseAdmin
      .from("order_payments")
      .insert({
        order_id: order.id,
        payment_method: PAYMENT_METHOD,
        amount: total,
        payment_status: "pending",
      });

    if (paymentError) {
      console.error("Save payment record error:", paymentError);
      await cleanupOrder(order.id, userId);
      createdOrderId = null;

      return NextResponse.json(
        {
          error: "Unable to save the payment record.",
          details: paymentError.message,
          code: paymentError.code,
        },
        { status: 500 }
      );
    }

    // 10. Return the order and product images to the checkout client.
    return NextResponse.json(
      {
        message: "Order placed successfully.",
        order: {
          ...order,
          order_status: order.order_status ?? "pending",
          status: order.order_status ?? "pending",
        },
        items: orderItems,
        payment: {
          payment_method: PAYMENT_METHOD,
          amount: total,
          payment_status: "pending",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);

    if (createdOrderId && createdUserId) {
      await cleanupOrder(createdOrderId, createdUserId);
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

async function cleanupOrder(orderId: string, userId: string) {
  // Remove the incomplete order after a failed order-creation step.
  const { error } = await supabaseAdmin
    .from("orders")
    .delete()
    .eq("id", orderId)
    .eq("user_id", userId);

  if (error) {
    console.error("Order cleanup error:", error);
  }
}
