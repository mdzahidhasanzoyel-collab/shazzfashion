import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("customer_reviews")
    .select("id, customer_name, review_text, rating, sort_order, created_at")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  if (error) {
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 500 })
  }

  return NextResponse.json({ reviews: data ?? [] }, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  })
}
