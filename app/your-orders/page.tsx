"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ArrowRight, PackageSearch } from "lucide-react"

export default function YourOrdersPage() {
  const router = useRouter()

  const [orderNumber, setOrderNumber] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage("")

    if (!orderNumber.trim() || !customerPhone.trim()) {
      setErrorMessage("Please enter your Order ID and phone number.")
      return
    }

    setLoading(true)

    try {
      const response = await fetch("/api/your-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          order_number: orderNumber.trim(),
          customer_phone: customerPhone.trim(),
        }),
      })

      const result = await response.json()

      if (!response.ok || !result.success || !result.receipt_token) {
        setErrorMessage(
          result.error || "Your order could not be found. Please check your details."
        )
        return
      }

      router.push(`/receipt/${encodeURIComponent(result.receipt_token)}`)
    } catch {
      setErrorMessage("Unable to connect. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-[65vh] bg-white px-4 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-[520px]">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#873B5A] transition hover:text-black"
        >
          <ArrowLeft size={16} />
          Back to Shopping
        </Link>

        <section className="border border-[#873B5A]/20 bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-7 text-center">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#873B5A]/10 text-[#873B5A]">
              <PackageSearch size={27} />
            </span>

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#873B5A]">
              SHAZZ FASHION
            </p>

            <h1 className="text-2xl font-bold text-black sm:text-3xl">
              Your Orders
            </h1>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              Enter your Order ID and the phone number used when placing your order to view your latest order voucher and payment status.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="order-number"
                className="mb-2 block text-sm font-semibold text-gray-800"
              >
                Order ID
              </label>

              <input
                id="order-number"
                type="text"
                autoComplete="off"
                value={orderNumber}
                onChange={(event) => setOrderNumber(event.target.value)}
                placeholder="Enter your Order ID"
                required
                maxLength={100}
                className="h-12 w-full border border-gray-300 px-4 text-sm text-black outline-none transition focus:border-[#873B5A]"
              />
            </div>

            <div>
              <label
                htmlFor="customer-phone"
                className="mb-2 block text-sm font-semibold text-gray-800"
              >
                Customer Phone Number
              </label>

              <input
                id="customer-phone"
                type="tel"
                autoComplete="tel"
                value={customerPhone}
                onChange={(event) => setCustomerPhone(event.target.value)}
                placeholder="Enter the phone number used for your order"
                required
                maxLength={30}
                className="h-12 w-full border border-gray-300 px-4 text-sm text-black outline-none transition focus:border-[#873B5A]"
              />
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
              >
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2 bg-[#873B5A] px-5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Searching..." : "Find My Order"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="mt-6 text-center text-xs leading-5 text-gray-500">
            Your latest voucher will show the current order and payment status updated by our team.
          </p>
        </section>
      </div>
    </main>
  )
}
