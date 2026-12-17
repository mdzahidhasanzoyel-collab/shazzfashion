import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("customer_reviews")
    .select("id, product_id, customer_name, review_text, rating, sort_order, created_at")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 500 })
  }

  const reviews = data ?? []

  const productIds = Array.from(
    new Set(reviews.map((review) => review.product_id).filter(Boolean))
  )

  let products: {
    id: string
    name: string
    slug: string
    image_url: string | null
  }[] = []

  if (productIds.length > 0) {
    const { data: productData, error: productError } = await supabase
      .from("products")
      .select("id, name, slug, image_url")
      .in("id", productIds)

    if (!productError) {
      products = productData ?? []
    }
  }

  const productMap = new Map(
    products.map((product) => [product.id, product])
  )

  const enrichedReviews = reviews.map((review) => {
    const product = review.product_id
      ? productMap.get(review.product_id)
      : undefined

    return {
      ...review,
      product_name: product?.name ?? null,
      product_slug: product?.slug ?? null,
      product_image_url: product?.image_url ?? null,
    }
  })

  return NextResponse.json({ reviews: enrichedReviews }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  })
}
