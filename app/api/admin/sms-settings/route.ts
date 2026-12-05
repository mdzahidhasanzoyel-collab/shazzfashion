import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { encryptSmsSecret } from "@/lib/sms/crypto"

export const dynamic = "force-dynamic"

async function getAdminClient() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { response: NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    ) }
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (adminError || !admin || admin.role !== "admin") {
    return { response: NextResponse.json(
      { success: false, error: "Admin access required." },
      { status: 403 }
    ) }
  }

  return { supabase }
}

function validJsonObject(value: unknown): boolean {
  if (typeof value !== "string" || value.length > 12000) return false

  try {
    const parsed: unknown = JSON.parse(value)
    return !!parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
  } catch {
    return false
  }
}

function safeSettings(row: Record<string, unknown>) {
  return {
    enabled: Boolean(row.enabled),
    sms_provider: row.sms_provider,
    sms_api_url: row.sms_api_url ?? "",
    sms_sender_id: row.sms_sender_id ?? "",
    sms_http_method: row.sms_http_method ?? "POST",
    sms_headers_template: row.sms_headers_template,
    sms_body_template: row.sms_body_template,
    sms_success_status_codes: row.sms_success_status_codes,
    sms_success_pattern: row.sms_success_pattern ?? "",
    message_template: row.message_template,
    api_key_configured: Boolean(row.sms_api_key_encrypted),
  }
}

export async function GET() {
  try {
    const auth = await getAdminClient()
    if (auth.response) return auth.response

    const { data, error } = await auth.supabase
      .from("sms_settings")
      .select("enabled,sms_provider,sms_api_url,sms_sender_id,sms_http_method,sms_headers_template,sms_body_template,sms_success_status_codes,sms_success_pattern,message_template,sms_api_key_encrypted")
      .eq("id", 1)
      .single()

    if (error || !data) {
      console.error("SMS settings load failed:", error)
      return NextResponse.json(
        { success: false, error: "SMS settings could not be loaded." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, settings: safeSettings(data) },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error("SMS settings GET error:", error)
    return NextResponse.json(
      { success: false, error: "Unexpected SMS settings error." },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await getAdminClient()
    if (auth.response) return auth.response

    const body: unknown = await request.json()

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid settings payload." },
        { status: 400 }
      )
    }

    const input = body as Record<string, unknown>

    if (
      typeof input.enabled !== "boolean" ||
      !["bulksmsbd", "custom"].includes(String(input.sms_provider)) ||
      typeof input.sms_sender_id !== "string" ||
      input.sms_sender_id.length > 120 ||
      typeof input.sms_api_key !== "string" ||
      input.sms_api_key.length > 4096 ||
      typeof input.sms_api_url !== "string" ||
      input.sms_api_url.length > 2000 ||
      typeof input.sms_http_method !== "string" ||
      !["POST", "PUT"].includes(input.sms_http_method.toUpperCase()) ||
      typeof input.sms_headers_template !== "string" ||
      typeof input.sms_body_template !== "string" ||
      !validJsonObject(input.sms_headers_template) ||
      !validJsonObject(input.sms_body_template) ||
      typeof input.sms_success_status_codes !== "string" ||
      typeof input.sms_success_pattern !== "string" ||
      input.sms_success_pattern.length > 500 ||
      typeof input.message_template !== "string" ||
      !input.message_template.trim() ||
      input.message_template.length > 1000
    ) {
      return NextResponse.json(
        { success: false, error: "Please check all SMS settings fields." },
        { status: 400 }
      )
    }

    const codes = input.sms_success_status_codes
      .split(",")
      .map((value) => Number(value.trim()))

    if (
      !codes.length ||
      codes.some((code) =>
        !Number.isInteger(code) || code < 100 || code > 599
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Enter valid HTTP success status codes." },
        { status: 400 }
      )
    }

    const provider = input.sms_provider as "bulksmsbd" | "custom"

    if (provider === "custom") {
      let url: URL

      try {
        url = new URL(input.sms_api_url)
      } catch {
        return NextResponse.json(
          { success: false, error: "Enter a valid Custom API URL." },
          { status: 400 }
        )
      }

      if (url.protocol !== "https:") {
        return NextResponse.json(
          { success: false, error: "Custom API URL must use HTTPS." },
          { status: 400 }
        )
      }
    }

    const { data: existing, error: existingError } = await auth.supabase
      .from("sms_settings")
      .select("sms_api_key_encrypted")
      .eq("id", 1)
      .single()

    if (existingError || !existing) {
      return NextResponse.json(
        { success: false, error: "SMS settings row id=1 was not found." },
        { status: 500 }
      )
    }

    const nextKey = input.sms_api_key.trim()
      ? encryptSmsSecret(input.sms_api_key.trim())
      : existing.sms_api_key_encrypted

    if (input.enabled && !nextKey) {
      return NextResponse.json(
        { success: false, error: "Configure an API Key before enabling SMS." },
        { status: 400 }
      )
    }

    const updates = {
      enabled: input.enabled,
      sms_provider: provider,
      sms_api_url: input.sms_api_url.trim() || null,
      sms_api_key_encrypted: nextKey,
      sms_sender_id: input.sms_sender_id.trim() || null,
      sms_http_method: input.sms_http_method.toUpperCase(),
      sms_headers_template: input.sms_headers_template,
      sms_body_template: input.sms_body_template,
      sms_success_status_codes: input.sms_success_status_codes,
      sms_success_pattern: input.sms_success_pattern.trim() || null,
      message_template: input.message_template.trim(),
    }

    const { data, error } = await auth.supabase
      .from("sms_settings")
      .update(updates)
      .eq("id", 1)
      .select("enabled,sms_provider,sms_api_url,sms_sender_id,sms_http_method,sms_headers_template,sms_body_template,sms_success_status_codes,sms_success_pattern,message_template,sms_api_key_encrypted")
      .single()

    if (error || !data) {
      console.error("SMS settings save failed:", error)
      return NextResponse.json(
        { success: false, error: "SMS settings could not be saved." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, settings: safeSettings(data) },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error("SMS settings PUT error:", error)
    return NextResponse.json(
      { success: false, error: "Unexpected SMS settings save error." },
      { status: 500 }
    )
  }
}