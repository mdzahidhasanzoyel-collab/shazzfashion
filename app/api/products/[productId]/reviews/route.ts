import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type RouteContext = {
  params: Promise<{ productId: string }>
}

async function getProductId(context: RouteContext) {
  const { productId } = await context.params

  if (!UUID_PATTERN.test(productId)) {
    return null
  }

  return productId
}

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const productId = await getProductId(context)

  if (!productId) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 })
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from("customer_reviews")
    .select("id, customer_name, review_text, rating, created_at")
    .eq("product_id", productId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json(
      { error: "Unable to load product reviews." },
      { status: 500 }
    )
  }

  return NextResponse.json(
    { reviews: data ?? [] },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  )
}

export async function POST(
  request: Request,
  context: RouteContext
) {
  const productId = await getProductId(context)

  if (!productId) {
    return NextResponse.json({ error: "Invalid product." }, { status: 400 })
  }

  try {
    const body = await request.json()

    // Simple honeypot field for automated form submissions.
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ success: true }, { status: 201 })
    }

    const customerName =
      typeof body.customer_name === "string"
        ? body.customer_name.trim()
        : ""

    const reviewText =
      typeof body.review_text === "string"
        ? body.review_text.trim()
        : ""

    const rating = Number(body.rating)

    if (customerName.length < 2 || customerName.length > 100) {
      return NextResponse.json(
        { error: "Name must be 2–100 characters." },
        { status: 400 }
      )
    }

    if (reviewText.length < 5 || reviewText.length > 1200) {
      return NextResponse.json(
        { error: "Review must be 5–1200 characters." },
        { status: 400 }
      )
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please select a rating from 1 to 5." },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("is_active", true)
      .maybeSingle()

    if (productError || !product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      )
    }

    const { error } = await supabase
      .from("customer_reviews")
      .insert({
        product_id: productId,
        customer_name: customerName,
        review_text: reviewText,
        rating,
        sort_order: 0,
        verified_purchase: false,
        is_active: false,
      })

    if (error) {
      return NextResponse.json(
        { error: "Your review could not be submitted. Please try again." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        message: "Thank you! Your review is waiting for admin approval.",
      },
      { status: 201 }
    )
  } catch {
    return NextResponse.json(
      { error: "Invalid review submission." },
      { status: 400 }
    )
  }
}