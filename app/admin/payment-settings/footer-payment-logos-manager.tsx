"use client"

import { useState, type FormEvent } from "react"
import { createClient } from "@/lib/supabase/client"
import { Check, Pencil, Plus, Trash2, X } from "lucide-react"

type Category = "mobile_banking" | "cards" | "banking"

type FooterPaymentMethod = {
  id: string
  category: Category
  provider: string
  logo_url: string | null
  is_active: boolean
  sort_order: number
}

type FormState = {
  category: Category
  provider: string
  logo_url: string
  is_active: boolean
  sort_order: number
}

const emptyForm: FormState = {
  category: "mobile_banking",
  provider: "",
  logo_url: "",
  is_active: true,
  sort_order: 0,
}

const categories: { value: Category; label: string }[] = [
  { value: "mobile_banking", label: "Mobile Banking" },
  { value: "cards", label: "Cards" },
  { value: "banking", label: "Banking" },
]

const fieldClass =
  "mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#873b5a] focus:ring-2 focus:ring-[#873b5a]/10"

export default function FooterPaymentLogosManager({
  initialMethods,
}: {
  initialMethods: FooterPaymentMethod[]
}) {
  const [methods, setMethods] = useState(initialMethods)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  function startAdd() {
    setForm(emptyForm)
    setLogoFile(null)
    setEditingId(null)
    setError("")
    setMessage("")
    setShowForm(true)
  }

  function startEdit(method: FooterPaymentMethod) {
    setForm({
      category: method.category,
      provider: method.provider,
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
      let logoUrl = form.logo_url.trim()

      if (logoFile) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"]

        if (!allowedTypes.includes(logoFile.type)) {
          throw new Error("Logo must be JPG, PNG or WebP.")
        }

        if (logoFile.size > 2 * 1024 * 1024) {
          throw new Error("Logo image must not exceed 2 MB.")
        }

        const extension =
          logoFile.type === "image/jpeg"
            ? "jpg"
            : logoFile.type === "image/png"
              ? "png"
              : "webp"

        const supabase = createClient()
        const logoPath = `footer-payment-methods/${crypto.randomUUID()}.${extension}`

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

      const response = await fetch("/api/admin/footer-payment-methods", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          category: form.category,
          provider: form.provider.trim(),
          logo_url: logoUrl,
          is_active: form.is_active,
          sort_order: Number(form.sort_order) || 0,
        }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Footer payment method could not be saved.")
      }

      const saved = result.payment_method as FooterPaymentMethod

      setMethods((current) =>
        editingId
          ? current.map((method) => method.id === editingId ? saved : method)
          : [...current, saved]
      )

      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm)
      setLogoFile(null)
      setMessage(editingId ? "Footer payment logo updated." : "Footer payment logo added.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteMethod(id: string) {
    if (!window.confirm("Delete this footer payment logo?")) return

    setDeletingId(id)
    setError("")
    setMessage("")

    try {
      const response = await fetch("/api/admin/footer-payment-methods", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Footer payment logo could not be deleted.")
      }

      setMethods((current) => current.filter((method) => method.id !== id))
      setMessage("Footer payment logo deleted.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="mt-10 space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">
            Footer Payment Logos
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Manage the payment logos displayed in the storefront footer.
          </p>
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-[#873b5a] px-4 py-2.5 text-sm font-bold text-white hover:bg-black"
          >
            <Plus size={17} /> Add Payment Logo
          </button>
        )}
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={saveMethod}
          className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-gray-900">
              {editingId ? "Edit Payment Logo" : "Add Payment Logo"}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setError("")
              }}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-200"
              aria-label="Close form"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-gray-700">
              Provider Name
              <input
                required
                maxLength={80}
                value={form.provider}
                onChange={(event) =>
                  setForm({ ...form, provider: event.target.value })
                }
                placeholder="Enter payment provider name"
                className={fieldClass}
              />
            </label>

            <label className="text-sm font-semibold text-gray-700">
              Category
              <select
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value as Category })
                }
                className={fieldClass}
              >
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-gray-700 sm:col-span-2">
              Official Logo Image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  setLogoFile(event.target.files?.[0] ?? null)
                }
                className={`${fieldClass} py-2`}
              />
              <span className="mt-1 block text-xs font-normal text-gray-500">
                JPG, PNG or WebP. Maximum file size 2 MB.
              </span>
              {logoFile && (
                <span className="mt-1 block break-all text-xs text-[#873b5a]">
                  Selected: {logoFile.name}
                </span>
              )}
            </label>

            {!logoFile && form.logo_url && (
              <div className="flex items-center gap-3 sm:col-span-2">
                <img
                  src={form.logo_url}
                  alt="Current payment logo"
                  className="h-12 w-20 rounded border border-gray-200 bg-white object-contain p-1"
                />
                <span className="text-xs text-gray-500">
                  Current logo
                </span>
              </div>
            )}

            <label className="text-sm font-semibold text-gray-700">
              Display Order
              <input
                type="number"
                value={form.sort_order}
                onChange={(event) =>
                  setForm({ ...form, sort_order: Number(event.target.value) })
                }
                className={fieldClass}
              />
            </label>

            <label className="flex items-center gap-2 self-end pb-3 text-sm font-semibold text-gray-700">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm({ ...form, is_active: event.target.checked })
                }
                className="h-4 w-4 accent-[#873b5a]"
              />
              Show this logo in storefront footer
            </label>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#873b5a] px-5 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-60"
            >
              <Check size={17} />
              {saving ? "Saving..." : editingId ? "Update Logo" : "Save Logo"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setError("")
              }}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {methods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
            No footer payment logos have been added yet.
          </div>
        ) : (
          methods
            .slice()
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((method) => (
              <article
                key={method.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 p-4"
              >
                <div className="flex min-w-0 items-center gap-4">
                  {method.logo_url ? (
                    <img
                      src={method.logo_url}
                      alt={`${method.provider} logo`}
                      className="h-12 w-20 rounded border border-gray-100 bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-12 w-20 items-center justify-center rounded border border-gray-200 bg-gray-50 text-xs font-bold text-gray-400">
                      No logo
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="font-bold text-gray-900">{method.provider}</p>
                    <p className="text-xs text-gray-500">
                      {categories.find((item) => item.value === method.category)?.label}
                      {" · "}Order {method.sort_order}
                    </p>
                    <span className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${method.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {method.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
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
                    disabled={deletingId === method.id}
                    onClick={() => deleteMethod(method.id)}
                    aria-label={`Delete ${method.provider}`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))
        )}
      </div>

      <p className="text-xs leading-5 text-gray-500">
        Only active logos appear in the storefront footer. Logos are stored separately from customer checkout payment accounts.
      </p>
    </section>
  )
}