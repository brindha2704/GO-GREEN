
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

const PRODUCT_IMAGE_BUCKET = "product-images";
const PRODUCT_IMAGE_PUBLIC_PATH = `/storage/v1/object/public/${PRODUCT_IMAGE_BUCKET}/`;

function getProductImagePath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;

  try {
    const pathname = new URL(imageUrl).pathname;

    if (!pathname.startsWith(PRODUCT_IMAGE_PUBLIC_PATH)) return null;

    const objectPath = decodeURIComponent(
      pathname.slice(PRODUCT_IMAGE_PUBLIC_PATH.length)
    );
    const segments = objectPath.split("/");

    if (
      !objectPath.startsWith("products/") ||
      segments.some(
        (segment) => !segment || segment === "." || segment === ".."
      )
    ) {
      return null;
    }

    return objectPath;
  } catch {
    return null;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Verify the admin session.
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { message: "Product ID is required." },
        { status: 400 }
      );
    }

    // Validate the requested stock quantity.
    let body: { stock?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const stock = body.stock;

    if (
      typeof stock !== "number" ||
      !Number.isSafeInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        {
          message:
            "Stock must be a whole number greater than or equal to zero.",
        },
        { status: 400 }
      );
    }

    // Update the product stock in Supabase.
    const { data, error } = await supabaseAdmin
      .from("products")
      .update({ stock })
      .eq("id", id)
      .select("id, stock")
      .maybeSingle();

    if (error) {
      console.error("Inventory stock update error:", error);

      return NextResponse.json(
        {
          message: "Unable to update product stock.",
          details: error.message,
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Stock updated successfully.",
      product: data,
    });
  } catch (error) {
    console.error("Inventory PATCH error:", error);

    return NextResponse.json(
      { message: "Unexpected error updating stock." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { error: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { id } = await context.params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { error: "Product ID is required." },
        { status: 400 }
      );
    }

    const { data: product, error: lookupError } = await supabaseAdmin
      .from("products")
      .select("id, image")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) {
      console.error(
        "Product lookup before deletion error:",
        lookupError.message
      );

      return NextResponse.json(
        { error: "Unable to load product before deletion." },
        { status: 500 }
      );
    }

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const imagePath = getProductImagePath(product.image);

    if (imagePath) {
      const { error: storageError } = await supabaseAdmin.storage
        .from(PRODUCT_IMAGE_BUCKET)
        .remove([imagePath]);

      if (storageError) {
        console.error("Product image deletion error:", storageError.message);

        return NextResponse.json(
          {
            error:
              "Unable to delete the product image. The product was not deleted.",
          },
          { status: 500 }
        );
      }
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Product deletion error:", error.message);

      return NextResponse.json(
        { error: "Unable to delete product." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Product deleted successfully.",
      id: data.id,
    });
  } catch (error) {
    console.error("Product deletion error:", error);

    return NextResponse.json(
      { error: "Unexpected error deleting product." },
      { status: 500 }
    );
  }
}
