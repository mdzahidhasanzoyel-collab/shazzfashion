"use client"

import { useState, type FormEvent } from "react"
import { Check, Pencil, Plus, Trash2, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type PaymentMethod = {
  id: string
  method_type: "mobile_banking" | "bank"
  provider: string
  account_name: string | null
  account_number: string
  instructions: string | null
  logo_url: string | null
  is_active: boolean
  sort_order: number
}

type FormState = {
  method_type: "mobile_banking" | "bank"
  provider: string
  account_name: string
  account_number: string
  instructions: string
  logo_url: string
  is_active: boolean
  sort_order: number
}

const emptyForm: FormState = {
  method_type: "mobile_banking",
  provider: "",
  account_name: "",
  account_number: "",
  instructions: "",
  logo_url: "",
  is_active: true,
  sort_order: 0,
}

export default function PaymentSettingsManager({
  initialMethods,
}: {
  initialMethods: PaymentMethod[]
}) {
  const [methods, setMethods] = useState(initialMethods)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [logoFile, setLogoFile] = useState<File | null>(null)

  function startAdd() {
    setForm(emptyForm)
    setLogoFile(null)
    setEditingId(null)
    setError("")
    setMessage("")
    setShowForm(true)
  }

  function startEdit(method: PaymentMethod) {
    setForm({
      method_type: method.method_type,
      provider: method.provider,
      account_name: method.account_name ?? "",
      account_number: method.account_number,
      instructions: method.instructions ?? "",
      logo_url: method.logo_url ?? "",
      is_active: method.is_active,
      sort_order: method.sort_order ?? 0,
    })
    setLogoFile(null)
    setEditingId(method.id)
    setError("")
    setMessage("")
    setShowForm(true)
  }

  async function saveMethod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setMessage("")

    try {
      let logoUrl = form.logo_url

      if (logoFile) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"]

        if (!allowedTypes.includes(logoFile.type)) {
          throw new Error("Logo must be JPG, PNG or WebP.")
        }

        if (logoFile.size > 2 * 1024 * 1024) {
          throw new Error("Logo image must not exceed 2 MB.")
        }

        const extension =
          logoFile.type === "image/jpeg" ? "jpg" :
          logoFile.type === "image/png" ? "png" : "webp"

        const supabase = createClient()
        const logoPath = `payment-methods/${crypto.randomUUID()}.${extension}`

        const { data: uploadedLogo, error: uploadError } =
          await supabase.storage
            .from("shazz-payment-logos")
            .upload(logoPath, logoFile, {
              contentType: logoFile.type,
              cacheControl: "3600",
              upsert: false,
            })

        if (uploadError) {
          throw new Error(uploadError.message || "Logo upload failed.")
        }

        logoUrl = supabase.storage
          .from("shazz-payment-logos")
          .getPublicUrl(uploadedLogo.path).data.publicUrl
      }

      const response = await fetch("/api/admin/payment-methods", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          logo_url: logoUrl,
          id: editingId,
        }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not save payment method.")
      }

      const saved = result.payment_method as PaymentMethod
      setMethods((current) =>
        editingId
          ? current.map((item) => item.id === saved.id ? saved : item)
          : [...current, saved].sort((a, b) => a.sort_order - b.sort_order)
      )
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
      setLogoFile(null)
      setMessage(editingId ? "Payment method updated." : "Payment method added.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteMethod(id: string) {
    if (!window.confirm("Delete this payment account?")) return

    setError("")
    setMessage("")

    try {
      const response = await fetch("/api/admin/payment-methods", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })
      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not delete payment method.")
      }

      setMethods((current) => current.filter((item) => item.id !== id))
      setMessage("Payment method deleted.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.")
    }
  }

  const fieldClass =
    "mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-[#873b5a]"

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Payment Accounts</h2>
          <p className="text-sm text-gray-500">
            Add, edit, activate or remove payment accounts
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#873b5a] px-4 text-sm font-bold text-white hover:bg-black"
        >
          <Plus size={17} /> Add Payment Account
        </button>
      </div>

      {message && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {showForm && (
        <form onSubmit={saveMethod} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">{editingId ? "Edit Payment Account" : "Add Payment Account"}</h3>
            <button type="button" onClick={() => setShowForm(false)} aria-label="Close form">
              <X size={20} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Payment Type
              <select
                className={fieldClass}
                value={form.method_type}
                onChange={(e) => setForm({ ...form, method_type: e.target.value as FormState["method_type"] })}
              >
                <option value="mobile_banking">Mobile Banking</option>
                <option value="bank">Bank Payment</option>
              </select>
            </label>

            <label className="text-sm font-semibold">
              Provider / Bank Name
              <input
                required
                maxLength={80}
                className={fieldClass}
                placeholder="e.g. bKash, Nagad, Upay, Ucash"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
              />
            </label>

            <label className="text-sm font-semibold">
              Account Name (optional)
              <input
                className={fieldClass}
                value={form.account_name}
                onChange={(e) => setForm({ ...form, account_name: e.target.value })}
              />
            </label>

            <label className="text-sm font-semibold">
              Account Number
              <input
                required
                maxLength={100}
                className={fieldClass}
                placeholder="Enter receiving account number"
                value={form.account_number}
                onChange={(e) => setForm({ ...form, account_number: e.target.value })}
              />
            </label>

            <label className="text-sm font-semibold sm:col-span-2">
              Payment Instructions (optional)
              <textarea
                rows={3}
                className={`${fieldClass} py-3`}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              />
            </label>

            <div className="text-sm font-semibold sm:col-span-2">
              Official Logo Image (optional)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className={`${fieldClass} py-2`}
                onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
              />
              <p className="mt-1 text-xs font-normal text-gray-500">
                JPG, PNG or WebP. Maximum file size 2 MB.
              </p>
              {logoFile && (
                <p className="mt-1 break-all text-xs font-semibold text-[#873b5a]">
                  Selected: {logoFile.name}
                </p>
              )}
              {!logoFile && form.logo_url && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={form.logo_url}
                    alt="Current payment provider logo"
                    className="h-12 w-12 rounded border border-gray-200 object-contain p-1"
                  />
                  <span className="text-xs font-normal text-gray-500">
                    Current logo. Select a new image to replace it.
                  </span>
                </div>
              )}
            </div>

            <label className="text-sm font-semibold">
              Display Order
              <input
                type="number"
                className={fieldClass}
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
              />
            </label>

            <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="h-4 w-4 accent-[#873b5a]"
              />
              Active on Checkout
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#873b5a] px-5 text-sm font-bold text-white disabled:opacity-50"
            >
              <Check size={16} /> {saving ? "Saving..." : editingId ? "Save Changes" : "Add Account"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-11 rounded-lg border border-gray-300 px-5 text-sm font-bold"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {methods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
            No payment accounts added yet.
          </div>
        ) : methods.map((method) => (
          <article key={method.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex min-w-0 items-center gap-3">
              {method.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={method.logo_url} alt="" className="h-11 w-11 rounded-lg border border-gray-100 object-contain p-1" />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#f8edf2] text-sm font-extrabold text-[#873b5a]">
                  {method.provider.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-bold">{method.provider}</p>
                <p className="break-all text-sm text-gray-600">{method.account_number}</p>
                <p className="text-xs text-gray-400">
                  {method.method_type === "bank" ? "Bank Payment" : "Mobile Banking"}
                  {method.account_name ? ` · ${method.account_name}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${method.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                {method.is_active ? "Active" : "Inactive"}
              </span>
              <button
                type="button"
                onClick={() => startEdit(method)}
                aria-label={`Edit ${method.provider}`}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-[#873b5a] hover:bg-gray-50"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                onClick={() => deleteMethod(method.id)}
                aria-label={`Delete ${method.provider}`}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-red-600 hover:bg-red-50"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
      </div>

      <p className="text-xs leading-5 text-gray-500">
        Customer Checkout only displays active accounts. Add the bank account using provider name "Bank".
      </p>
    </div>
  )
}
