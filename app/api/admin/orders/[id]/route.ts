import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { sendConfiguredSms } from "@/lib/sms/provider"
import type { SmsProviderSettings } from "@/lib/sms/provider"

const allowedOrderStatuses = ["pending", "confirmed", "rejected"] as const
const allowedPaymentStatuses = ["pending", "paid", "unpaid"] as const

function formatPaymentSummary(label: string, amount: unknown): string {
  if (
    (typeof amount !== "number" && typeof amount !== "string") ||
    !String(amount).trim() ||
    !Number.isFinite(Number(amount)) ||
    Number(amount) < 0
  ) {
    throw new Error(`A valid amount is required for ${label}.`)
  }

  return `${label}: ৳${String(amount).trim()}`
}

export async function PATCH(
  request: Request,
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
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      )
    }

    const body = await request.json()

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid update request." },
        { status: 400 }
      )
    }

    const updates: {
      order_status?: (typeof allowedOrderStatuses)[number]
      payment_status?: (typeof allowedPaymentStatuses)[number]
    } = {}

    if (Object.prototype.hasOwnProperty.call(body, "order_status")) {
      const status = String(body.order_status).toLowerCase()

      if (!allowedOrderStatuses.includes(status as (typeof allowedOrderStatuses)[number])) {
        return NextResponse.json(
          { error: "Invalid order status." },
          { status: 400 }
        )
      }

      updates.order_status = status as (typeof allowedOrderStatuses)[number]
    }

    if (Object.prototype.hasOwnProperty.call(body, "payment_status")) {
      const status = String(body.payment_status).toLowerCase()

      if (!allowedPaymentStatuses.includes(status as (typeof allowedPaymentStatuses)[number])) {
        return NextResponse.json(
          { error: "Invalid payment status." },
          { status: 400 }
        )
      }

      updates.payment_status = status as (typeof allowedPaymentStatuses)[number]
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid status was provided." },
        { status: 400 }
      )
    }

    const { id } = await params

    // Read the current order before updating its status.
    const { data: previousOrder, error: orderReadError } = await supabase
      .from("orders")
      .select("order_status,customer_name,customer_phone,order_number,total,payment_method,payment_status,payment_amount")
      .eq("id", id)
      .maybeSingle()

    if (orderReadError) {
      console.error("Admin order lookup failed:", orderReadError)

      return NextResponse.json(
        { error: "Order could not be loaded." },
        { status: 500 }
      )
    }

    if (!previousOrder) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      )
    }

    const shouldSendConfirmationSms =
      updates.order_status === "confirmed" &&
      previousOrder.order_status !== "confirmed"

    const { data, error } = await supabase
      .from("orders")
      .update(updates)
      .eq("id", id)
      .select("id,order_status,payment_status")
      .single()

    if (error || !data) {
      console.error("Admin order status update failed:", error)

      return NextResponse.json(
        { error: "Order status could not be updated. Check the orders UPDATE policy." },
        { status: 500 }
      )
    }

    let smsStatus = "not_required"

    // SMS errors must never undo a successful order confirmation.
    if (shouldSendConfirmationSms) {
      try {
        const { data: smsSettings, error: settingsError } = await supabase
          .from("sms_settings")
          .select("enabled,sms_provider,sms_api_url,sms_api_key_encrypted,sms_sender_id,sms_http_method,sms_headers_template,sms_body_template,sms_success_status_codes,sms_success_pattern,message_template")
          .eq("id", 1)
          .single()

        if (settingsError || !smsSettings) {
          console.error("Order SMS settings could not be loaded:", settingsError)
          smsStatus = "settings_error"
        } else if (!smsSettings.enabled) {
          smsStatus = "disabled"
        } else {
          // Reserve the order ID before sending.
          // The unique order_id index prevents a second SMS attempt.
          const { data: smsLog, error: logInsertError } = await supabase
            .from("order_sms_logs")
            .insert({
              order_id: id,
              status: "sending",
            })
            .select("id")
            .single()

          if (logInsertError) {
            if (logInsertError.code === "23505") {
              smsStatus = "already_attempted"
            } else {
              console.error("Order SMS log reservation failed:", logInsertError)
              smsStatus = "log_error"
            }
          } else if (smsLog) {
            try {
              if (!previousOrder.customer_phone) {
                throw new Error("Customer phone number is missing.")
              }

              const paymentStatus = data.payment_status ?? previousOrder.payment_status
              const paymentSummary =
                paymentStatus === "paid"
                  ? formatPaymentSummary(
                      "Paid Amount",
                      previousOrder.payment_amount
                    )
                  : previousOrder.payment_method === "cod" &&
                      ["pending", "unpaid"].includes(paymentStatus)
                    ? formatPaymentSummary(
                        "COD Payable",
                        previousOrder.total
                      )
                    : formatPaymentSummary(
                        "Order Total",
                        previousOrder.total
                      )

              const providerSettings: SmsProviderSettings = {
                sms_provider: smsSettings.sms_provider,
                sms_api_url: smsSettings.sms_api_url,
                sms_api_key_encrypted: smsSettings.sms_api_key_encrypted,
                sms_sender_id: smsSettings.sms_sender_id,
                sms_http_method: smsSettings.sms_http_method,
                sms_headers_template: smsSettings.sms_headers_template,
                sms_body_template: smsSettings.sms_body_template,
                sms_success_status_codes: smsSettings.sms_success_status_codes,
                sms_success_pattern: smsSettings.sms_success_pattern,
                message_template: smsSettings.message_template,
              }

              const providerResponse = await sendConfiguredSms(
                providerSettings,
                {
                  number: previousOrder.customer_phone,
                  customer_name: previousOrder.customer_name ?? "Customer",
                  order_number: previousOrder.order_number ?? "",
                  total_amount: paymentSummary,
                  payment_summary: paymentSummary,
                }
              )

              const { error: logUpdateError } = await supabase
                .from("order_sms_logs")
                .update({
                  status: "sent",
                  provider_response: providerResponse.slice(0, 1000),
                  sent_at: new Date().toISOString(),
                })
                .eq("id", smsLog.id)

              if (logUpdateError) {
                console.error("SMS sent but success log update failed:", logUpdateError)
              }

              smsStatus = "sent"
            } catch (smsError) {
              const errorMessage =
                smsError instanceof Error
                  ? smsError.message
                  : "Unknown SMS sending error."

              console.error("Order confirmation SMS failed:", errorMessage)

              const { error: logUpdateError } = await supabase
                .from("order_sms_logs")
                .update({
                  status: "failed",
                  provider_response: errorMessage.slice(0, 1000),
                })
                .eq("id", smsLog.id)

              if (logUpdateError) {
                console.error("SMS failure log update failed:", logUpdateError)
              }

              smsStatus = "failed"
            }
          }
        }
      } catch (smsSystemError) {
        console.error("Order SMS automation error:", smsSystemError)
        smsStatus = "error"
      }
    }

    return NextResponse.json({
      success: true,
      order: data,
      sms_status: smsStatus,
    })
  } catch (error) {
    console.error("Admin order status API error:", error)

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    )
  }
}