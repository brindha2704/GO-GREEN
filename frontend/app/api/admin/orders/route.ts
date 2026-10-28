
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

type OrderStatus = (typeof STATUSES)[number];

function isMissingColumnError(message: string, column: string) {
  const text = message.toLowerCase();
  const name = column.toLowerCase();

  return (
    text.includes(name) &&
    (text.includes("column") ||
      text.includes("schema cache") ||
      text.includes("does not exist") ||
      text.includes("could not find"))
  );
}

function errorResponse(message: string, status: number, details?: string) {
  return NextResponse.json(
    { success: false, message, ...(details ? { details } : {}) },
    { status }
  );
}

function getProductImage(product: Record<string, any> | undefined) {
  if (!product) return null;

  const possibleImages = [
    product.image,
    product.image_url,
    product.imageUrl,
    product.product_image,
    product.product_image_url,
    product.thumbnail,
    product.thumbnail_url,
    product.photo,
    product.images?.[0],
  ];

  const image = possibleImages.find(
    (value) => typeof value === "string" && value.trim() !== ""
  );

  return image ? String(image).trim() : null;
}

export async function GET() {
  try {
    if (!(await isAdminSessionValid())) {
      return errorResponse("Admin authentication required.", 401);
    }

    const [ordersResult, itemsResult, paymentsResult, productsResult] =
      await Promise.all([
        supabaseAdmin
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false }),

        supabaseAdmin.from("order_items").select("*"),

        supabaseAdmin.from("order_payments").select("*"),

        supabaseAdmin.from("products").select("*"),
      ]);

    if (ordersResult.error) {
      console.error("Orders query failed:", ordersResult.error.message);
      return errorResponse(
        "Unable to load orders.",
        500,
        ordersResult.error.message
      );
    }

    if (itemsResult.error) {
      console.error("Order items query failed:", itemsResult.error.message);
      return errorResponse(
        "Unable to load order items.",
        500,
        itemsResult.error.message
      );
    }

    if (paymentsResult.error) {
      console.error(
        "Order payments query failed:",
        paymentsResult.error.message
      );
      return errorResponse(
        "Unable to load order payments.",
        500,
        paymentsResult.error.message
      );
    }

    if (productsResult.error) {
      console.error(
        "Products query failed:",
        productsResult.error.message
      );
      return errorResponse(
        "Unable to load product images.",
        500,
        productsResult.error.message
      );
    }

    const items = itemsResult.data ?? [];
    const payments = paymentsResult.data ?? [];
    const products = productsResult.data ?? [];

    const productMap = new Map(
      products.map((product: Record<string, any>) => [
        String(product.id),
        product,
      ])
    );

    const orders = (ordersResult.data ?? []).map((order) => ({
      ...order,

      items: items
        .filter(
          (item) => String(item.order_id) === String(order.id)
        )
        .map((item: Record<string, any>) => {
          const productId =
            item.product_id ??
            item.productId ??
            item.product?.id;

          const product =
            productId != null
              ? productMap.get(String(productId))
              : undefined;

          const image =
            getProductImage(product) ??
            getProductImage(item.product) ??
            getProductImage(item);

          return {
            ...item,
            product_name:
              item.product_name ??
              item.name ??
              item.product?.name ??
              product?.name ??
              "Product",
            image,
            image_url: image,
            product_image: image,
          };
        }),

      payments: payments.filter(
        (payment) => String(payment.order_id) === String(order.id)
      ),
    }));

    return NextResponse.json({ success: true, orders });
  } catch (error) {
    console.error("GET /api/admin/orders failed:", error);

    return errorResponse(
      "Unable to load orders.",
      500,
      error instanceof Error ? error.message : "Unknown server error"
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdminSessionValid())) {
      return errorResponse("Admin authentication required.", 401);
    }

    let body: { id?: unknown; status?: unknown };

    try {
      body = await request.json();
    } catch {
      return errorResponse("Invalid JSON request body.", 400);
    }

    const id = body.id;
    const status = body.status;

    if (
      (typeof id !== "string" && typeof id !== "number") ||
      String(id).trim() === ""
    ) {
      return errorResponse("A valid order ID is required.", 400);
    }

    if (
      typeof status !== "string" ||
      !STATUSES.includes(status as OrderStatus)
    ) {
      return errorResponse(
        `Invalid status. Allowed values: ${STATUSES.join(", ")}.`,
        400
      );
    }

    const firstUpdate = await supabaseAdmin
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (!firstUpdate.error) {
      if (!firstUpdate.data) {
        return errorResponse("Order not found.", 404);
      }

      return NextResponse.json({
        success: true,
        message: "Order status updated successfully.",
        order: firstUpdate.data,
      });
    }

    if (!isMissingColumnError(firstUpdate.error.message, "status")) {
      console.error("Order status update failed:", firstUpdate.error.message);

      return errorResponse(
        "Unable to update order status.",
        500,
        firstUpdate.error.message
      );
    }

    const secondUpdate = await supabaseAdmin
      .from("orders")
      .update({ order_status: status })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (secondUpdate.error) {
      console.error(
        "Order status fallback update failed:",
        secondUpdate.error.message
      );

      return errorResponse(
        "Unable to update order status.",
        500,
        secondUpdate.error.message
      );
    }

    if (!secondUpdate.data) {
      return errorResponse("Order not found.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "Order status updated successfully.",
      order: secondUpdate.data,
    });
  } catch (error) {
    console.error("PATCH /api/admin/orders failed:", error);

    return errorResponse(
      "Unable to update order status.",
      500,
      error instanceof Error ? error.message : "Unknown server error"
    );
  }
}
