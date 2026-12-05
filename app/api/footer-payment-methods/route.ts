import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("footer_payment_methods")
      .select("id,category,provider,logo_url,sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })

    if (error) {
      console.error("Footer payment methods load failed:", error)
      return NextResponse.json(
        { success: false, error: "Footer payment methods could not be loaded." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, payment_methods: data ?? [] },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (error) {
    console.error("Footer payment methods API error:", error)
    return NextResponse.json(
      { success: false, error: "Unexpected server error." },
      { status: 500 }
    )
  }
}