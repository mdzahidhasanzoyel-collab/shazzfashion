"use client"

import { useState, type FormEvent } from "react"
import { Check, MapPin } from "lucide-react"

type Charges = {
  inside_dhaka: number
  outside_dhaka: number
}

export default function DeliverySettingsManager({
  initialCharges,
}: {
  initialCharges: Charges
}) {
  const [charges, setCharges] = useState<Charges>(initialCharges)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function saveCharges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage("")
    setError("")

    try {
      if (
        !Number.isFinite(charges.inside_dhaka) ||
        !Number.isFinite(charges.outside_dhaka) ||
        charges.inside_dhaka < 0 ||
        charges.outside_dhaka < 0
      ) {
        throw new Error("Please enter valid non-negative delivery charges.")
      }

      const response = await fetch("/api/delivery-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(charges),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Delivery charges could not be saved.")
      }

      setMessage("Delivery charges saved successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.")
    } finally {
      setSaving(false)
    }
  }

  const fieldClass =
    "mt-2 min-h-12 w-full rounded-lg border border-gray-300 bg-white px-4 text-base font-semibold outline-none focus:border-[#873b5a]"

  return (
    <form
      onSubmit={saveCharges}
      className="space-y-5 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
    >
      <div>
        <h2 className="text-lg font-bold">Regional Delivery Charges</h2>
        <p className="mt-1 text-sm text-gray-500">
          Set the delivery fee customers will pay according to their selected region.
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

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          <span className="flex items-center gap-2">
            <MapPin size={17} className="text-[#873b5a]" />
            Inside Dhaka
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            required
            className={fieldClass}
            value={charges.inside_dhaka}
            onChange={(event) =>
              setCharges((current) => ({
                ...current,
                inside_dhaka: event.target.value === "" ? 0 : Number(event.target.value),
              }))
            }
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            Delivery charge in BDT (৳)
          </span>
        </label>

        <label className="block text-sm font-semibold">
          <span className="flex items-center gap-2">
            <MapPin size={17} className="text-[#873b5a]" />
            Outside Dhaka
          </span>
          <input
            type="number"
            min="0"
            step="0.01"
            required
            className={fieldClass}
            value={charges.outside_dhaka}
            onChange={(event) =>
              setCharges((current) => ({
                ...current,
                outside_dhaka: event.target.value === "" ? 0 : Number(event.target.value),
              }))
            }
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            Delivery charge in BDT (৳)
          </span>
        </label>
      </div>

      <div className="border-t border-gray-100 pt-5">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#873b5a] px-6 text-sm font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check size={17} />
          {saving ? "Saving..." : "Save Delivery Charges"}
        </button>
      </div>
    </form>
  )
}