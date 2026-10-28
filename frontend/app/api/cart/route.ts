
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type CartBody = {
  id?: string | number;
  product_id?: string | number;
  productId?: string | number;
  quantity?: string | number;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function parsePositiveInteger(value: unknown): number | null {
  if (
    (typeof value !== "string" &&
      typeof value !== "number") ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 1) {
    return null;
  }

  return number;
}

async function readBody(
  request: NextRequest
): Promise<CartBody | null> {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }

    return body as CartBody;
  } catch {
    return null;
  }
}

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

// GET: Retrieve the logged-in user's cart.
export async function GET(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return jsonError("Please log in to view your cart.", 401);
    }

    const { data: cartItems, error } = await supabaseAdmin
      .from("cart_items")
      .select("id, user_id, product_id, quantity, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Get cart error:", error);
      return jsonError("Failed to load cart items.", 500);
    }

    if (!cartItems?.length) {
      return NextResponse.json({ cart: [] });
    }

    const productIds = [
      ...new Set(cartItems.map((item) => item.product_id)),
    ];

    const { data: products, error: productsError } =
      await supabaseAdmin
        .from("products")
        .select("*")
        .in("id", productIds);

    if (productsError) {
      console.error("Get cart products error:", productsError);
      return jsonError("Failed to load cart products.", 500);
    }

    const productMap = new Map(
      (products ?? []).map((product) => [
        String(product.id),
        product,
      ])
    );

    const cart = cartItems.map((item) => ({
      ...item,
      product: productMap.get(String(item.product_id)) ?? null,
    }));

    return NextResponse.json({ cart });
  } catch (error) {
    console.error("Cart GET error:", error);
    return jsonError("An unexpected error occurred.", 500);
  }
}

// POST: Add a product or increase its existing quantity.
export async function POST(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return jsonError(
        "Please log in before adding items to your cart.",
        401
      );
    }

    const body = await readBody(request);

    if (!body) {
      return jsonError("Invalid request body.", 400);
    }

    const productId = parsePositiveInteger(
      body.product_id ?? body.productId
    );

    const quantity = parsePositiveInteger(body.quantity ?? 1);

    if (productId === null || quantity === null) {
      return jsonError(
        "A valid product ID and quantity are required.",
        400
      );
    }

    // Check that the product exists and is available.
    const { data: product, error: productError } =
      await supabaseAdmin
        .from("products")
        .select("id, stock, is_active")
        .eq("id", productId)
        .maybeSingle();

    if (productError) {
      console.error("Find product error:", productError);
      return jsonError("Could not check this product.", 500);
    }

    if (!product || product.is_active === false) {
      return jsonError("This product is unavailable.", 404);
    }

    const stock =
      product.stock == null ? null : Number(product.stock);

    if (
      stock !== null &&
      (!Number.isSafeInteger(stock) || stock < 0)
    ) {
      console.error("Invalid stock value for product:", productId);
      return jsonError("Product stock is configured incorrectly.", 500);
    }

    // Find the existing row for this user and product.
    const { data: existingItem, error: existingError } =
      await supabaseAdmin
        .from("cart_items")
        .select("id, quantity")
        .eq("user_id", user.id)
        .eq("product_id", productId)
        .maybeSingle();

    if (existingError) {
      console.error("Find cart item error:", existingError);
      return jsonError("Could not check your cart.", 500);
    }

    const newQuantity = existingItem
      ? Number(existingItem.quantity) + quantity
      : quantity;

    if (!Number.isSafeInteger(newQuantity)) {
      return jsonError("The requested quantity is too large.", 400);
    }

    if (stock !== null && newQuantity > stock) {
      return jsonError(
        `Only ${stock} item(s) are currently available.`,
        400
      );
    }

    if (existingItem) {
      const { data, error } = await supabaseAdmin
        .from("cart_items")
        .update({ quantity: newQuantity })
        .eq("id", existingItem.id)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        console.error("Update cart item error:", error);
        return jsonError("Failed to update cart item.", 500);
      }

      return NextResponse.json({
        message: "Cart quantity updated successfully.",
        cartItem: data,
      });
    }

    const { data, error } = await supabaseAdmin
      .from("cart_items")
      .insert({
        user_id: user.id,
        product_id: productId,
        quantity,
      })
      .select()
      .single();

    if (error) {
      console.error("Insert cart item error:", error);
      return jsonError("Failed to save item to cart.", 500);
    }

    return NextResponse.json(
      {
        message: "Product added to cart successfully.",
        cartItem: data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Cart POST error:", error);
    return jsonError("An unexpected error occurred.", 500);
  }
}

// PATCH: Set a cart item's quantity.
export async function PATCH(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return jsonError("Please log in to update your cart.", 401);
    }

    const body = await readBody(request);

    if (!body) {
      return jsonError("Invalid request body.", 400);
    }

    const rawId = body.id;
    const cartItemId =
      rawId === undefined || rawId === null
        ? ""
        : String(rawId).trim();

    const rawProductId = body.product_id ?? body.productId;
    const productId =
      rawProductId === undefined || rawProductId === null
        ? null
        : parsePositiveInteger(rawProductId);

    const quantity = parsePositiveInteger(body.quantity);

    if (
      (!cartItemId && productId === null) ||
      (rawProductId !== undefined &&
        rawProductId !== null &&
        productId === null) ||
      quantity === null
    ) {
      return jsonError(
        "Provide a valid cart item ID or product ID and quantity.",
        400
      );
    }

    // Find only a cart item owned by the authenticated user.
    let findQuery = supabaseAdmin
      .from("cart_items")
      .select("id, product_id, quantity")
      .eq("user_id", user.id);

    findQuery = cartItemId
      ? findQuery.eq("id", cartItemId)
      : findQuery.eq("product_id", productId!);

    const { data: item, error: findError } =
      await findQuery.maybeSingle();

    if (findError) {
      console.error("Find cart item for update error:", findError);
      return jsonError("Failed to find cart item.", 500);
    }

    if (!item) {
      return jsonError("Cart item not found.", 404);
    }

    // Verify stock before changing the quantity.
    const { data: product, error: productError } =
      await supabaseAdmin
        .from("products")
        .select("id, stock, is_active")
        .eq("id", item.product_id)
        .maybeSingle();

    if (productError) {
      console.error("Check stock for update error:", productError);
      return jsonError("Could not check product stock.", 500);
    }

    if (!product || product.is_active === false) {
      return jsonError("This product is unavailable.", 404);
    }

    const stock =
      product.stock == null ? null : Number(product.stock);

    if (
      stock !== null &&
      (!Number.isSafeInteger(stock) || stock < 0)
    ) {
      return jsonError("Product stock is configured incorrectly.", 500);
    }

    if (stock !== null && quantity > stock) {
      return jsonError(
        `Only ${stock} item(s) are currently available.`,
        400
      );
    }

    const { data, error } = await supabaseAdmin
      .from("cart_items")
      .update({ quantity })
      .eq("id", item.id)
      .eq("user_id", user.id)
      .select()
      .maybeSingle();

    if (error) {
      console.error("Update cart error:", error);
      return jsonError("Failed to update cart quantity.", 500);
    }

    if (!data) {
      return jsonError("Cart item not found.", 404);
    }

    return NextResponse.json({
      message: "Cart quantity updated successfully.",
      cartItem: data,
    });
  } catch (error) {
    console.error("Cart PATCH error:", error);
    return jsonError("An unexpected error occurred.", 500);
  }
}

// DELETE: Remove a cart item.
export async function DELETE(request: NextRequest) {
  try {
    const user = await getUser(request);

    if (!user) {
      return jsonError("Please log in to remove cart items.", 401);
    }

    const body = await readBody(request);

    if (!body) {
      return jsonError("Invalid request body.", 400);
    }

    const rawId = body.id;
    const cartItemId =
      rawId === undefined || rawId === null
        ? ""
        : String(rawId).trim();

    const rawProductId = body.product_id ?? body.productId;
    const productId =
      rawProductId === undefined || rawProductId === null
        ? null
        : parsePositiveInteger(rawProductId);

    if (
      (!cartItemId && productId === null) ||
      (rawProductId !== undefined &&
        rawProductId !== null &&
        productId === null)
    ) {
      return jsonError(
        "Provide a valid cart item ID or product ID.",
        400
      );
    }

    let query = supabaseAdmin
      .from("cart_items")
      .delete()
      .eq("user_id", user.id);

    query = cartItemId
      ? query.eq("id", cartItemId)
      : query.eq("product_id", productId!);

    const { data, error } = await query.select("id");

    if (error) {
      console.error("Delete cart item error:", error);
      return jsonError("Failed to remove cart item.", 500);
    }

    if (!data?.length) {
      return jsonError("Cart item not found.", 404);
    }

    return NextResponse.json({
      message: "Product removed from cart successfully.",
    });
  } catch (error) {
    console.error("Cart DELETE error:", error);
    return jsonError("An unexpected error occurred.", 500);
  }
}
