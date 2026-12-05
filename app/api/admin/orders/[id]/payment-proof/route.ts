import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 })
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    if (adminError || !admin || admin.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 })
    }

    const { id } = await params

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("payment_screenshot_path")
      .eq("id", id)
      .maybeSingle()

    if (orderError) {
      console.error("Payment proof order lookup failed:", orderError)
      return NextResponse.json({ error: "Unable to find order." }, { status: 500 })
    }

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 })
    }

    const proofPath = order.payment_screenshot_path

    if (!proofPath) {
      return NextResponse.json({ url: null })
    }

    const { data: signedProof, error: signingError } = await supabase.storage
      .from("shazz-payment-proofs")
      .createSignedUrl(proofPath, 60 * 60)

    if (signingError || !signedProof?.signedUrl) {
      console.error("Payment proof signing failed:", signingError)
      return NextResponse.json(
        { error: "Payment screenshot could not be loaded." },
        { status: 500 }
      )
    }

    return NextResponse.json({ url: signedProof.signedUrl })
  } catch (error) {
    console.error("Payment proof API error:", error)
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 })
  }
}