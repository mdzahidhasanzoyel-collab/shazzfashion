import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

const categories = ["mobile_banking", "cards", "banking"]

async function getAdminClient() {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      supabase: null,
      response: NextResponse.json({ error: "Unauthorized." }, { status: 401 }),
    }
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!admin || admin.role !== "admin") {
    return {
      supabase: null,
      response: NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      ),
    }
  }

  return { supabase, response: null }
}

function validateMethod(body: Record<string, unknown>) {
  const category = String(body.category ?? "")
  const provider = String(body.provider ?? "").trim()
  const logoUrl = String(body.logo_url ?? "").trim()

  if (!categories.includes(category)) {
    return "Invalid payment category."
  }

  if (!provider || provider.length > 80) {
    return "Provider name is required and must be under 80 characters."
  }

  if (logoUrl.length > 2000) {
    return "Logo URL is too long."
  }

  return null
}

export async function POST(request: Request) {
  try {
    const { supabase, response } = await getAdminClient()
    if (response) return response

    const body = await request.json()
    const validationError = validateMethod(body)

    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const { data, error } = await supabase!
      .from("footer_payment_methods")
      .insert({
        category: body.category,
        provider: String(body.provider).trim(),
        logo_url: String(body.logo_url ?? "").trim() || null,
        is_active: body.is_active !== false,
        sort_order: Number(body.sort_order) || 0,
      })
      .select("*")
      .single()

    if (error) {
      console.error("Footer payment creation failed:", error)
      return NextResponse.json(
        { error: "Footer payment method could not be created." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, payment_method: data })
  } catch (error) {
    console.error("Footer payment POST error:", error)
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { supabase, response } = await getAdminClient()
    if (response) return response

    const body = await request.json()
    const id = String(body.id ?? "")

    if (!id) {
      return NextResponse.json({ error: "Payment method ID is required." }, { status: 400 })
    }

    const validationError = validateMethod(body)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const { data, error } = await supabase!
      .from("footer_payment_methods")
      .update({
        category: body.category,
        provider: String(body.provider).trim(),
        logo_url: String(body.logo_url ?? "").trim() || null,
        is_active: body.is_active !== false,
        sort_order: Number(body.sort_order) || 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single()

    if (error || !data) {
      console.error("Footer payment update failed:", error)
      return NextResponse.json(
        { error: "Footer payment method could not be updated." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, payment_method: data })
  } catch (error) {
    console.error("Footer payment PATCH error:", error)
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { supabase, response } = await getAdminClient()
    if (response) return response

    const body = await request.json()
    const id = String(body.id ?? "")

    if (!id) {
      return NextResponse.json({ error: "Payment method ID is required." }, { status: 400 })
    }

    const { error } = await supabase!
      .from("footer_payment_methods")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Footer payment deletion failed:", error)
      return NextResponse.json(
        { error: "Footer payment method could not be deleted." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Footer payment DELETE error:", error)
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 })
  }
}