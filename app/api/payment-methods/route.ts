import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("payment_methods")
      .select(
        "id,method_type,provider,account_name,account_number,instructions,logo_url,is_active,sort_order"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })

    if (error) {
      console.error("Payment methods load failed:", error)
      return NextResponse.json(
        { success: false, error: "Payment methods could not be loaded." },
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
    console.error("Payment methods API error:", error)

    return NextResponse.json(
      { success: false, error: "Unexpected payment methods error." },
      { status: 500 }
    )
  }
}