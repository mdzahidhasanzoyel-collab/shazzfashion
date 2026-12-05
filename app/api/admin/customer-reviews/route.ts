import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

async function getAdminClient() {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return supabase
}

export async function GET() {
  const auth = await getAdminClient()
  if (auth instanceof NextResponse) return auth

  const { data, error } = await auth
    .from("customer_reviews")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const productIds = [
    ...new Set(
      (data ?? [])
        .map((review) => review.product_id)
        .filter((id): id is string => Boolean(id))
    ),
  ]

  let productNames = new Map<string, string>()

  if (productIds.length > 0) {
    const { data: products, error: productsError } = await auth
      .from("products")
      .select("id, name")
      .in("id", productIds)

    if (productsError) {
      return NextResponse.json(
        { error: "Unable to load reviewed product names." },
        { status: 500 }
      )
    }

    productNames = new Map(
      (products ?? []).map((product) => [product.id, product.name])
    )
  }

  const reviews = (data ?? []).map((review) => ({
    ...review,
    product_name: review.product_id
      ? productNames.get(review.product_id) ?? "Product unavailable"
      : null,
  }))

  return NextResponse.json({ reviews }, {
    headers: { "Cache-Control": "no-store" },
  })
}

export async function POST(request: Request) {
  const auth = await getAdminClient()
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const customer_name = typeof body.customer_name === "string" ? body.customer_name.trim() : ""
    const review_text = typeof body.review_text === "string" ? body.review_text.trim() : ""
    const rating = Number(body.rating)
    const sort_order = Number(body.sort_order ?? 0)

    if (customer_name.length < 2 || customer_name.length > 100) {
      return NextResponse.json({ error: "Customer name must be 2–100 characters." }, { status: 400 })
    }

    if (review_text.length < 5 || review_text.length > 1200) {
      return NextResponse.json({ error: "Review must be 5–1200 characters." }, { status: 400 })
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5." }, { status: 400 })
    }

    const { data, error } = await auth
      .from("customer_reviews")
      .insert({
        customer_name,
        review_text,
        rating,
        sort_order: Number.isFinite(sort_order) ? sort_order : 0,
        verified_purchase: false,
        is_active: body.is_active !== false,
      })
      .select("*")
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ review: data }, { status: 201 })
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }
}

export async function PATCH(request: Request) {
  const auth = await getAdminClient()
  if (auth instanceof NextResponse) return auth

  try {
    const body = await request.json()
    const id = typeof body.id === "string" ? body.id : ""

    if (!id) return NextResponse.json({ error: "Review ID is required." }, { status: 400 })

    const updates: Record<string, unknown> = {}

    if (body.customer_name !== undefined) {
      if (typeof body.customer_name !== "string" || body.customer_name.trim().length < 2 || body.customer_name.trim().length > 100) {
        return NextResponse.json({ error: "Invalid customer name." }, { status: 400 })
      }
      updates.customer_name = body.customer_name.trim()
    }

    if (body.review_text !== undefined) {
      if (typeof body.review_text !== "string" || body.review_text.trim().length < 5 || body.review_text.trim().length > 1200) {
        return NextResponse.json({ error: "Invalid review text." }, { status: 400 })
      }
      updates.review_text = body.review_text.trim()
    }

    if (body.rating !== undefined) {
      const rating = Number(body.rating)
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json({ error: "Invalid rating." }, { status: 400 })
      }
      updates.rating = rating
    }

    if (body.sort_order !== undefined) {
      const sort = Number(body.sort_order)
      if (!Number.isFinite(sort)) return NextResponse.json({ error: "Invalid sort order." }, { status: 400 })
      updates.sort_order = sort
    }

    if (body.is_active !== undefined) updates.is_active = body.is_active === true
    updates.updated_at = new Date().toISOString()

    const { data, error } = await auth
      .from("customer_reviews")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ review: data })
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }
}

export async function DELETE(request: Request) {
  const auth = await getAdminClient()
  if (auth instanceof NextResponse) return auth

  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) return NextResponse.json({ error: "Review ID is required." }, { status: 400 })

  const { error } = await auth
    .from("customer_reviews")
    .delete()
    .eq("id", id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
