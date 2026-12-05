import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    let body: { order_number?: unknown; customer_phone?: unknown }

    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { success: false, error: "Please enter valid order details." },
        { status: 400 }
      )
    }

    const orderNumber =
      typeof body.order_number === "string" ? body.order_number.trim() : ""

    const customerPhone =
      typeof body.customer_phone === "string" ? body.customer_phone.trim() : ""

    if (!orderNumber || !customerPhone) {
      return NextResponse.json(
        { success: false, error: "Order ID and phone number are required." },
        { status: 400 }
      )
    }

    if (orderNumber.length > 100 || customerPhone.length > 30) {
      return NextResponse.json(
        { success: false, error: "Please check your order details." },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    const { data, error } = await supabase.rpc(
      "get_order_receipt_token",
      {
        p_order_number: orderNumber,
        p_customer_phone: customerPhone,
      }
    )

    if (error) {
      console.error("Your Orders lookup failed:", error)

      return NextResponse.json(
        { success: false, error: "Unable to search your order right now. Please try again." },
        { status: 500 }
      )
    }

    if (typeof data !== "string" || !data.trim()) {
      return NextResponse.json(
        { success: false, error: "No order found. Please check your Order ID and phone number." },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { success: true, receipt_token: data },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (error) {
    console.error("Your Orders API error:", error)

    return NextResponse.json(
      { success: false, error: "Something went wrong. Please try again." },
      { status: 500 }
    )
  }
}
