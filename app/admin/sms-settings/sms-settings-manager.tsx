"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Check, MessageSquare, Send, ShieldCheck } from "lucide-react"

type SmsSettings = {
  enabled: boolean
  sms_provider: "bulksmsbd" | "custom"
  sms_api_url: string
  sms_sender_id: string
  sms_http_method: string
  sms_headers_template: string
  sms_body_template: string
  sms_success_status_codes: string
  sms_success_pattern: string
  message_template: string
  api_key_configured: boolean
}

const defaults: SmsSettings = {
  enabled: false,
  sms_provider: "bulksmsbd",
  sms_api_url: "",
  sms_sender_id: "",
  sms_http_method: "POST",
  sms_headers_template: '{"Content-Type":"application/json"}',
  sms_body_template: '{"number":"{number}","message":"{message}","sender_id":"{sender_id}","api_key":"{api_key}"}',
  sms_success_status_codes: "200,201,202",
  sms_success_pattern: "",
  message_template: `প্রিয় {customer_name},

আপনার SHAZZ Fashion-এর অর্ডার {order_number} সফলভাবে নিশ্চিত করা হয়েছে।

পেমেন্ট পদ্ধতি: ক্যাশ অন ডেলিভারি (COD)
মোট মূল্য: {total_amount} টাকা

পণ্য ডেলিভারির সময় অনুগ্রহ করে টাকা প্রস্তুত রাখবেন।

SHAZZ Fashion-এর সাথে থাকার জন্য ধন্যবাদ।`,
  api_key_configured: false,
}

export default function SmsSettingsManager() {
  const [settings, setSettings] = useState<SmsSettings>(defaults)
  const [apiKey, setApiKey] = useState("")
  const [testPhone, setTestPhone] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [testMessage, setTestMessage] = useState("")

  useEffect(() => {
    let active = true

    async function loadSettings() {
      try {
        const response = await fetch("/api/admin/sms-settings", {
          cache: "no-store",
        })
        const result = await response.json()

        if (!response.ok || !result.success) {
          throw new Error(result.error || "SMS settings could not be loaded.")
        }

        if (active) {
          setSettings({ ...defaults, ...result.settings })
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Settings load failed.")
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadSettings()
    return () => {
      active = false
    }
  }, [])

  function update<K extends keyof SmsSettings>(key: K, value: SmsSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage("")
    setError("")
    setTestMessage("")

    try {
      const payload = {
        ...settings,
        sms_api_key: apiKey,
      }

      const response = await fetch("/api/admin/sms-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "SMS settings could not be saved.")
      }

      setSettings({ ...defaults, ...result.settings })
      setApiKey("")
      setMessage("SMS settings saved successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected save error.")
    } finally {
      setSaving(false)
    }
  }

  async function sendTestSms() {
    setTesting(true)
    setTestMessage("")
    setError("")
    setMessage("")

    try {
      if (!testPhone.trim()) {
        throw new Error("Enter a mobile number for the test SMS.")
      }

      const response = await fetch("/api/admin/sms-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: testPhone.trim() }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Test SMS could not be sent.")
      }

      setTestMessage(result.message || "Test SMS request accepted by provider.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test SMS failed.")
    } finally {
      setTesting(false)
    }
  }

  const fieldClass =
    "mt-2 min-h-12 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm outline-none focus:border-[#873b5a]"

  const labelClass = "block text-sm font-semibold text-gray-800"

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-6 text-sm text-gray-500">
        Loading SMS settings...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveSettings}
        className="space-y-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
      >
        <div>
          <h2 className="text-lg font-bold">SMS Provider Configuration</h2>
          <p className="mt-1 text-sm text-gray-500">
            Configure your SMS company or connect your own Custom API.
          </p>
        </div>

        {message && (
          <p className="rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <label className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">
          <span>
            <span className="block text-sm font-bold">Enable SMS</span>
            <span className="mt-1 block text-xs text-gray-500">
              Turn on SMS automation after saving provider credentials.
            </span>
          </span>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(event) => update("enabled", event.target.checked)}
            className="h-5 w-5 accent-[#873b5a]"
          />
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            SMS Provider
            <select
              className={fieldClass}
              value={settings.sms_provider}
              onChange={(event) =>
                update("sms_provider", event.target.value as SmsSettings["sms_provider"])
              }
            >
              <option value="bulksmsbd">BulkSMSBD</option>
              <option value="custom">Custom API</option>
            </select>
          </label>

          <label className={labelClass}>
            Sender ID
            <input
              className={fieldClass}
              value={settings.sms_sender_id}
              maxLength={120}
              onChange={(event) => update("sms_sender_id", event.target.value)}
              placeholder="Your approved Sender ID"
            />
          </label>
        </div>

        {settings.sms_provider === "custom" && (
          <div className="rounded-xl border border-purple-100 bg-purple-50/50 p-4">
            <h3 className="text-sm font-bold">Custom API Connection</h3>
            <label className={`${labelClass} mt-4`}>
              HTTPS API URL
              <input
                className={fieldClass}
                type="url"
                value={settings.sms_api_url}
                onChange={(event) => update("sms_api_url", event.target.value)}
                placeholder="https://your-sms-provider.com/api/send"
              />
            </label>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                HTTP Method
                <select
                  className={fieldClass}
                  value={settings.sms_http_method}
                  onChange={(event) => update("sms_http_method", event.target.value)}
                >
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                </select>
              </label>

              <label className={labelClass}>
                Success HTTP Status Codes
                <input
                  className={fieldClass}
                  value={settings.sms_success_status_codes}
                  onChange={(event) =>
                    update("sms_success_status_codes", event.target.value)
                  }
                  placeholder="200,201,202"
                />
              </label>
            </div>

            <label className={`${labelClass} mt-4`}>
              Request Headers JSON
              <textarea
                rows={4}
                className={`${fieldClass} py-3 font-mono text-xs`}
                value={settings.sms_headers_template}
                onChange={(event) =>
                  update("sms_headers_template", event.target.value)
                }
              />
            </label>

            <label className={`${labelClass} mt-4`}>
              Request Body JSON
              <textarea
                rows={5}
                className={`${fieldClass} py-3 font-mono text-xs`}
                value={settings.sms_body_template}
                onChange={(event) =>
                  update("sms_body_template", event.target.value)
                }
              />
            </label>

            <label className={`${labelClass} mt-4`}>
              Optional Success Response Text
              <input
                className={fieldClass}
                value={settings.sms_success_pattern}
                onChange={(event) =>
                  update("sms_success_pattern", event.target.value)
                }
                placeholder="Optional text that must appear in response"
              />
            </label>
          </div>
        )}

        <div>
          <label className={labelClass}>
            API Key
            <input
              className={fieldClass}
              type="password"
              autoComplete="new-password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={settings.api_key_configured ? "Saved key configured — leave blank to keep it" : "Enter SMS API key"}
            />
          </label>
          <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
            <ShieldCheck size={15} className="text-[#873b5a]" />
            {settings.api_key_configured
              ? "An encrypted API key is already saved. Leave this field blank to keep it."
              : "No API key saved yet. Enter a key before enabling SMS."}
          </p>
        </div>

        <div className="border-t border-gray-100 pt-5">
          <h3 className="text-sm font-bold">Order Confirmation Message</h3>
          <p className="mt-1 text-xs text-gray-500">
            আপনি এই মেসেজ সম্পূর্ণ নিজের মতো পরিবর্তন করতে পারবেন। Available placeholders: {"{customer_name}"}, {"{order_number}"}, {"{total_amount}"}, {"{store_name}"}।
          </p>
          <textarea
            rows={4}
            required
            maxLength={1000}
            className={`${fieldClass} py-3`}
            value={settings.message_template}
            onChange={(event) => update("message_template", event.target.value)}
          />
        </div>

        <div className="border-t border-gray-100 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#873b5a] px-6 text-sm font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check size={17} />
            {saving ? "Saving..." : "Save SMS Settings"}
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#873b5a] text-white">
            <MessageSquare size={19} />
          </div>
          <div>
            <h2 className="text-lg font-bold">Test SMS Connection</h2>
            <p className="text-xs text-gray-500">
              Save your settings before sending a test message.
            </p>
          </div>
        </div>

        {testMessage && (
          <p className="mt-4 rounded-lg bg-green-50 p-3 text-sm font-semibold text-green-700">
            {testMessage}
          </p>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className={labelClass}>
            Test Mobile Number
            <input
              className={fieldClass}
              type="tel"
              value={testPhone}
              onChange={(event) => setTestPhone(event.target.value)}
              placeholder="01XXXXXXXXX"
            />
          </label>

          <button
            type="button"
            onClick={sendTestSms}
            disabled={testing || !settings.api_key_configured}
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#873b5a] px-5 text-sm font-bold text-[#873b5a] transition hover:bg-[#873b5a] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={16} />
            {testing ? "Sending..." : "Send Test SMS"}
          </button>
        </div>

        <p className="mt-3 text-xs text-amber-700">
          A test message may incur charges from your SMS provider. Provider acceptance does not guarantee delivery.
        </p>
      </section>
    </div>
  )
}