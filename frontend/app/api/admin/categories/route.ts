
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminSessionValid } from "@/lib/admin-session";

export async function GET() {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("id, name, description, created_at")
      .order("name");

    if (error) {
      console.error("Categories GET error:", error.message);

      return NextResponse.json(
        { message: "Unable to load categories.", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ categories: data ?? [] });
  } catch (error) {
    console.error("Categories GET error:", error);

    return NextResponse.json(
      { message: "Unexpected categories error." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    let body: { name?: unknown; description?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const name = String(body.name ?? "").trim();
    const description = String(body.description ?? "").trim();

    if (!name || name.length > 100) {
      return NextResponse.json(
        { message: "Category name is required and must not exceed 100 characters." },
        { status: 400 }
      );
    }

    if (description.length > 1000) {
      return NextResponse.json(
        { message: "Description must not exceed 1000 characters." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("categories")
      .insert({ name, description })
      .select("id, name, description, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { message: "This category already exists." },
          { status: 409 }
        );
      }

      console.error("Categories POST error:", error.message);

      return NextResponse.json(
        { message: "Unable to create category.", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Category added successfully.", category: data },
      { status: 201 }
    );
  } catch (error) {
    console.error("Categories POST error:", error);

    return NextResponse.json(
      { message: "Unexpected error creating category." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAdminSessionValid())) {
      return NextResponse.json(
        { message: "Admin session missing or expired." },
        { status: 401 }
      );
    }

    let body: { id?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const id = String(body.id ?? "").trim();

    if (!id) {
      return NextResponse.json(
        { message: "Category ID is required." },
        { status: 400 }
      );
    }

    const { data: category, error: findError } = await supabaseAdmin
      .from("categories")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      console.error("Category lookup error:", findError.message);

      return NextResponse.json(
        { message: "Unable to find category." },
        { status: 500 }
      );
    }

    if (!category) {
      return NextResponse.json(
        { message: "Category not found." },
        { status: 404 }
      );
    }

    // Prevent deleting a category still used by products.
    const { data: products, error: productError } = await supabaseAdmin
      .from("products")
      .select("id")
      .ilike("category", category.name)
      .limit(1);

    if (productError) {
      console.error("Category usage check error:", productError.message);

      return NextResponse.json(
        { message: "Unable to check whether products use this category." },
        { status: 500 }
      );
    }

    if (products && products.length > 0) {
      return NextResponse.json(
        {
          message:
            "This category is still assigned to products. Reassign those products before deleting it.",
        },
        { status: 409 }
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from("categories")
      .delete()
      .eq("id", id);

    if (deleteError) {
      console.error("Category delete error:", deleteError.message);

      return NextResponse.json(
        { message: "Unable to delete category.", details: deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Category deleted successfully.",
      id,
    });
  } catch (error) {
    console.error("Categories DELETE error:", error);

    return NextResponse.json(
      { message: "Unexpected error deleting category." },
      { status: 500 }
    );
  }
}
