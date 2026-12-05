import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

async function getAdminClient() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return { supabase: null, response: NextResponse.json(
      { error: "Unauthorized." }, { status: 401 }
    ) }
  }

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!admin || admin.role !== "admin") {
    return { supabase: null, response: NextResponse.json(
      { error: "Admin access required." }, { status: 403 }
    ) }
  }

  return { supabase, response: null }
}

function validateMethod(body: Record<string, unknown>) {
  const method_type = String(body.method_type ?? "")
  const provider = String(body.provider ?? "").trim()
  const account_number = String(body.account_number ?? "").trim()

  if (!["mobile_banking", "bank"].includes(method_type)) {
    return "Invalid payment type."
  }

  if (!provider || !account_number) {
    return "Provider and account number are required."
  }

  if (provider.length > 80 || account_number.length > 100) {
    return "Payment information is too long."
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
      .from("payment_methods")
      .insert({
        method_type: body.method_type,
        provider: String(body.provider).trim(),
        account_name: String(body.account_name ?? "").trim() || null,
        account_number: String(body.account_number).trim(),
        instructions: String(body.instructions ?? "").trim() || null,
        logo_url: String(body.logo_url ?? "").trim() || null,
        is_active: body.is_active !== false,
        sort_order: Number(body.sort_order) || 0,
      })
      .select("*")
      .single()

    if (error) {
      console.error("Payment method creation failed:", error)
      return NextResponse.json({ error: "Payment method could not be created." }, { status: 500 })
    }

    return NextResponse.json({ success: true, payment_method: data })
  } catch (error) {
    console.error("Payment method POST error:", error)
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
      .from("payment_methods")
      .update({
        method_type: body.method_type,
        provider: String(body.provider).trim(),
        account_name: String(body.account_name ?? "").trim() || null,
        account_number: String(body.account_number).trim(),
        instructions: String(body.instructions ?? "").trim() || null,
        logo_url: String(body.logo_url ?? "").trim() || null,
        is_active: body.is_active !== false,
        sort_order: Number(body.sort_order) || 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single()

    if (error || !data) {
      console.error("Payment method update failed:", error)
      return NextResponse.json({ error: "Payment method could not be updated." }, { status: 500 })
    }

    return NextResponse.json({ success: true, payment_method: data })
  } catch (error) {
    console.error("Payment method PATCH error:", error)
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
      .from("payment_methods")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Payment method deletion failed:", error)
      return NextResponse.json({ error: "Payment method could not be deleted." }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Payment method DELETE error:", error)
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 })
  }
}