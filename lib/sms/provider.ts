import { isIP } from "node:net"
import { decryptSmsSecret } from "./crypto"

export type SmsProviderSettings = {
  sms_provider: "bulksmsbd" | "custom"
  sms_api_url: string | null
  sms_api_key_encrypted: string | null
  sms_sender_id: string | null
  sms_http_method: string
  sms_headers_template: string
  sms_body_template: string
  sms_success_status_codes: string
  sms_success_pattern: string | null
  message_template: string
}

export type SmsRecipient = {
  number: string
  customer_name?: string
  order_number?: string
  total_amount?: string | number
  payment_summary?: string
}

function normalizeBangladeshNumber(value: string): string {
  let number = value.replace(/[\s\-()+]/g, "")

  if (number.startsWith("00880")) {
    number = number.slice(2)
  } else if (number.startsWith("01")) {
    number = `88${number}`
  }

  if (!/^8801[3-9]\d{8}$/.test(number)) {
    throw new Error("Enter a valid Bangladesh mobile number.")
  }

  return number
}

function renderTemplate(
  template: string,
  values: Record<string, string>
): string {
  return template.replace(
    /\{([a-z_]+)\}/gi,
    (match, key: string) => values[key.toLowerCase()] ?? match
  )
}

function assertSafeHttpsUrl(value: string): URL {
  let url: URL

  try {
    url = new URL(value)
  } catch {
    throw new Error("Enter a valid SMS API URL.")
  }

  if (url.protocol !== "https:") {
    throw new Error("Custom SMS API must use HTTPS.")
  }

  const host = url.hostname.toLowerCase()

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "metadata.google.internal" ||
    (isIP(host) !== 0 && (
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("127.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.startsWith("169.254.")
    ))
  ) {
    throw new Error("Private or local SMS API addresses are not allowed.")
  }

  return url
}

function parseJsonTemplate(
  template: string,
  values: Record<string, string>
): Record<string, string> {
  let parsed: unknown

  try {
    parsed = JSON.parse(renderTemplate(template, values))
  } catch {
    throw new Error("SMS API template must contain valid JSON.")
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("SMS API template must be a JSON object.")
  }

  return parsed as Record<string, string>
}

async function fetchSmsProvider(
  input: string | URL,
  init: RequestInit
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === "AbortError" || error.name === "TimeoutError")
    ) {
      throw new Error("SMS provider request timed out.")
    }

    throw new Error("SMS provider request failed before receiving a response.")
  }
}

export async function sendConfiguredSms(
  settings: SmsProviderSettings,
  recipient: SmsRecipient
): Promise<string> {
  if (!settings.sms_api_key_encrypted) {
    throw new Error("SMS API Key has not been configured.")
  }

  const apiKey = decryptSmsSecret(settings.sms_api_key_encrypted)
  const number = normalizeBangladeshNumber(recipient.number)
  const paymentSummary =
    recipient.payment_summary ?? String(recipient.total_amount ?? "")
  const messageTemplate = settings.message_template
    .replace(
      "পেমেন্ট পদ্ধতি: ক্যাশ অন ডেলিভারি (COD)",
      "পেমেন্টের পরিমাণ: {payment_summary}"
    )
    .replace("মোট মূল্য: {total_amount} টাকা", "")
    .replace(
      "পণ্য ডেলিভারির সময় অনুগ্রহ করে টাকা প্রস্তুত রাখবেন।",
      ""
    )
  const templateWithPaymentSummary =
    /\{(?:payment_summary|total_amount)\}/i.test(messageTemplate)
      ? messageTemplate
      : `${messageTemplate.trimEnd()}\n{payment_summary}`

  const message = renderTemplate(templateWithPaymentSummary, {
    customer_name: recipient.customer_name ?? "Customer",
    order_number: recipient.order_number ?? "",
    total_amount: paymentSummary,
    payment_summary: paymentSummary,
    store_name: "SHAZZ Fashion",
  })

  if (!message.trim()) {
    throw new Error("SMS message cannot be empty.")
  }

  if (settings.sms_provider === "bulksmsbd") {
    const body = new URLSearchParams({
      api_key: apiKey,
      type: /[^\x00-\x7F]/.test(message) ? "unicode" : "text",
      senderid: settings.sms_sender_id ?? "",
      number,
      message,
    })

    const response = await fetchSmsProvider(
      "https://bulksmsbd.net/api/smsapi",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      }
    )

    const responseText = (await response.text()).slice(0, 1000)
    const trimmedResponse = responseText.trim()
    let responseCode = /^(\d{3})(?:\b|$)/.exec(trimmedResponse)?.[1] ?? null

    if (!responseCode) {
      try {
        const parsedResponse = JSON.parse(trimmedResponse) as {
          response_code?: number | string
        }

        responseCode = String(parsedResponse.response_code ?? "") || null
      } catch {
        responseCode = null
      }
    }

    if (!response.ok || responseCode !== "202") {
      throw new Error(
        `BulkSMSBD rejected the request (HTTP ${response.status}${responseCode ? `, code ${responseCode}` : ""}).`
      )
    }

    return `BulkSMSBD accepted the request (HTTP ${response.status}, code 202).`
  }

  if (!settings.sms_api_url) {
    throw new Error("Custom SMS API URL is missing.")
  }

  const url = assertSafeHttpsUrl(settings.sms_api_url)
  const method = settings.sms_http_method.toUpperCase()

  if (!["POST", "PUT"].includes(method)) {
    throw new Error("Custom SMS API method must be POST or PUT.")
  }

  const values = {
    api_key: apiKey,
    sender_id: settings.sms_sender_id ?? "",
    number,
    message,
  }

  const headers = parseJsonTemplate(
    settings.sms_headers_template,
    values
  )

  const requestBody = parseJsonTemplate(
    settings.sms_body_template,
    values
  )

  const response = await fetchSmsProvider(url, {
    method,
    headers,
    body: JSON.stringify(requestBody),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  })

  const responseText = (await response.text()).slice(0, 1000)
  const successCodes = settings.sms_success_status_codes
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isInteger(item))

  if (!response.ok || !successCodes.includes(response.status)) {
    throw new Error(
      `Custom SMS API returned HTTP ${response.status}.`
    )
  }

  if (
    settings.sms_success_pattern &&
    !responseText.includes(settings.sms_success_pattern)
  ) {
    throw new Error("SMS API response did not match the configured success pattern.")
  }

  return `Custom SMS API accepted the request (HTTP ${response.status}).`
}
