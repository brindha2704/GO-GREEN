
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

const PRODUCT_IMAGE_BUCKET = "product-images";
const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select(
        "id, name, category, price, original_price, image, description, stock, rating, rating_count, is_active"
      )
      .order("id", { ascending: false });

    if (error) {
      console.error("Admin products Supabase error:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });

      return NextResponse.json(
        {
          error: "Unable to load products.",
          details: error.message,
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      products: data ?? [],
    });
  } catch (error) {
    console.error("Admin products unexpected error:", error);

    return NextResponse.json(
      {
        error: "Unexpected server error.",
        details:
          error instanceof Error ? error.message : "Unknown server error.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { error: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const imageEntry = formData.get("image");
    const image =
      imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null;

    if (imageEntry && !(imageEntry instanceof File)) {
      return NextResponse.json(
        { error: "The product image is invalid." },
        { status: 400 }
      );
    }

    if (
      image &&
      (!Object.hasOwn(IMAGE_EXTENSIONS, image.type) ||
        image.size > MAX_PRODUCT_IMAGE_SIZE)
    ) {
      return NextResponse.json(
        {
          error:
            "Choose a JPG, PNG, GIF, WebP, or AVIF image no larger than 5 MB.",
        },
        { status: 400 }
      );
    }

    const name = String(formData.get("name") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const priceValue = String(formData.get("price") ?? "").trim();
    const originalPriceValue = String(
      formData.get("original_price") ?? ""
    ).trim();
    const stockValue = String(formData.get("stock") ?? "").trim();
    const ratingValue = String(formData.get("rating") ?? "").trim();
    const ratingCountValue = String(
      formData.get("rating_count") ?? ""
    ).trim();
    const price = Number(priceValue);
    const originalPrice = Number(originalPriceValue);
    const stock = Number(stockValue);
    const rating = Number(ratingValue);
    const ratingCount = Number(ratingCountValue);

    if (
      !name ||
      name.length > 160 ||
      !category ||
      category.length > 100 ||
      description.length > 2000
    ) {
      return NextResponse.json(
        { error: "Enter a valid product name, category, and description." },
        { status: 400 }
      );
    }

    if (
      priceValue === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      originalPriceValue === "" ||
      !Number.isFinite(originalPrice) ||
      originalPrice < 0 ||
      stockValue === "" ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      ratingValue === "" ||
      !Number.isFinite(rating) ||
      rating < 0 ||
      rating > 5 ||
      ratingCountValue === "" ||
      !Number.isSafeInteger(ratingCount) ||
      ratingCount < 0
    ) {
      return NextResponse.json(
        { error: "Enter valid prices, stock, and rating values." },
        { status: 400 }
      );
    }

    let imagePath: string | null = null;
    let imageUrl: string | null = null;

    if (image) {
      const extension = IMAGE_EXTENSIONS[image.type];
      imagePath = `products/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from(PRODUCT_IMAGE_BUCKET)
        .upload(imagePath, await image.arrayBuffer(), {
          contentType: image.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Product image upload error:", uploadError.message);

        return NextResponse.json(
          { error: "Unable to upload the product image. Please try again." },
          { status: 500 }
        );
      }

      imageUrl = supabaseAdmin.storage
        .from(PRODUCT_IMAGE_BUCKET)
        .getPublicUrl(imagePath).data.publicUrl;
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .insert({
        name,
        category,
        description: description || null,
        price,
        original_price: originalPrice,
        stock,
        rating,
        rating_count: ratingCount,
        image: imageUrl,
        is_active: true,
      })
      .select(
        "id, name, category, price, original_price, image, description, stock, rating, rating_count, is_active"
      )
      .single();

    if (error) {
      console.error("Admin product creation error:", error.message);

      if (imagePath) {
        const { error: cleanupError } = await supabaseAdmin.storage
          .from(PRODUCT_IMAGE_BUCKET)
          .remove([imagePath]);

        if (cleanupError) {
          console.error(
            "Product image cleanup error:",
            cleanupError.message
          );
        }
      }

      return NextResponse.json(
        { error: "Unable to add product.", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, product: data },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin product creation error:", error);

    return NextResponse.json(
      { error: "Unexpected error adding product." },
      { status: 500 }
    );
  }
}
