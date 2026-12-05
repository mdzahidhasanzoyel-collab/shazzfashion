import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import {
  sendConfiguredSms,
  type SmsProviderSettings,
} from "@/lib/sms/provider"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      )
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    if (adminError || !admin || admin.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Admin access required." },
        { status: 403 }
      )
    }

    const body: unknown = await request.json()

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid test request." },
        { status: 400 }
      )
    }

    const input = body as Record<string, unknown>
    const phone = typeof input.phone === "string" ? input.phone.trim() : ""

    if (!phone || phone.length > 30) {
      return NextResponse.json(
        { success: false, error: "Enter a valid test mobile number." },
        { status: 400 }
      )
    }

    const { data: row, error } = await supabase
      .from("sms_settings")
      .select(
        "sms_provider,sms_api_url,sms_api_key_encrypted,sms_sender_id,sms_http_method,sms_headers_template,sms_body_template,sms_success_status_codes,sms_success_pattern,message_template"
      )
      .eq("id", 1)
      .single()

    if (error || !row) {
      console.error("SMS test settings load failed:", error)
      return NextResponse.json(
        { success: false, error: "SMS settings could not be loaded." },
        { status: 500 }
      )
    }

    if (!row.sms_api_key_encrypted) {
      return NextResponse.json(
        { success: false, error: "Save an SMS API Key before testing." },
        { status: 400 }
      )
    }

    const settings: SmsProviderSettings = {
      sms_provider: row.sms_provider,
      sms_api_url: row.sms_api_url,
      sms_api_key_encrypted: row.sms_api_key_encrypted,
      sms_sender_id: row.sms_sender_id,
      sms_http_method: row.sms_http_method,
      sms_headers_template: row.sms_headers_template,
      sms_body_template: row.sms_body_template,
      sms_success_status_codes: row.sms_success_status_codes,
      sms_success_pattern: row.sms_success_pattern,
      message_template: row.message_template,
    }

    await sendConfiguredSms(settings, {
      number: phone,
      customer_name: "SHAZZ Test",
      order_number: "TEST-0001",
      total_amount: "100",
    })

    return NextResponse.json(
      {
        success: true,
        message: "Test SMS request was accepted by the configured provider.",
      },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error(
      "SMS test request failed:",
      error instanceof Error ? error.message : "Unknown error"
    )

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error
          ? error.message
          : "Test SMS could not be sent.",
      },
      { status: 400 }
    )
  }
}