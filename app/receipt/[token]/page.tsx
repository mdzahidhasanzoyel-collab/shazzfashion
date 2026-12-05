import Link from "next/link"
import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

type ReceiptItem = {
  id: string
  name: string
  slug?: string
  price: number
  quantity: number
  size?: string | null
  color?: string | null
  age?: string | null
}

type Receipt = {
  order_number: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  customer_address: string
  customer_note: string | null
  items: ReceiptItem[]
  subtotal: number
  delivery_region: string
  delivery_charge: number
  total: number
  order_status: string
  payment_status: string
  payment_method: string | null
  created_at: string
}

function money(value: number) {
  return `\u09F3${Number(value || 0).toLocaleString("en-BD")}`
}

function statusStyle(status: string) {
  switch (status) {
    case "confirmed":
    case "paid":
      return "bg-green-100 text-green-800"
    case "rejected":
    case "unpaid":
      return "bg-red-100 text-red-800"
    default:
      return "bg-amber-100 text-amber-800"
  }
}

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  if (!token || token.length > 100) {
    notFound()
  }

  const supabase = await createClient()

  const { data, error } = await supabase.rpc(
    "get_public_order_receipt",
    { p_receipt_token: token }
  )

  if (error) {
    console.error("Receipt lookup failed:", error)
    notFound()
  }

  const receipt = (
    Array.isArray(data) ? data[0] : data
  ) as Receipt | null

  if (!receipt) {
    notFound()
  }

  const items = Array.isArray(receipt.items) ? receipt.items : []

  return (
    <main className="min-h-screen bg-white px-4 py-10 text-gray-900 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 text-center">
          <Link
            href="/"
            className="text-3xl font-extrabold tracking-[0.18em] text-[#873B5A]"
          >
            SHAZZ
          </Link>
          <h1 className="mt-5 text-2xl font-bold">Order Receipt</h1>
          <p className="mt-2 text-sm text-gray-500">
            Thank you for shopping with SHAZZ Fashion.
          </p>
        </div>

        <section className="rounded-2xl border border-gray-200 p-5 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Order Number
              </p>
              <p className="mt-1 text-xl font-bold">
                {receipt.order_number}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {new Date(receipt.created_at).toLocaleString("en-BD", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              <span className={`h-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(receipt.order_status)}`}>
                Order: {statusLabel(receipt.order_status)}
              </span>
              <span className={`h-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(receipt.payment_status)}`}>
                Payment: {statusLabel(receipt.payment_status)}
              </span>
            </div>
          </div>

          {/* SHAZZ_ONLINE_PAYMENT_NOTICE_V1 */}
          {receipt.payment_status === "pending" && receipt.payment_method !== "cod" && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
              <p className="font-bold">Important Notice</p>
              <p className="mt-1">Your payment is currently awaiting verification. Please revisit your order receipt shortly to check for the latest update.</p>
              <p className="mt-2">For assistance or to receive updates regarding your payment confirmation and order status, please contact us directly via WhatsApp or phone.</p>
            </div>
          )}

          <div className="grid gap-6 border-b border-gray-200 py-6 sm:grid-cols-2">
            <div>
              <h2 className="mb-3 text-sm font-bold">Customer Information</h2>
              <p className="text-sm">{receipt.customer_name}</p>
              <p className="mt-1 text-sm text-gray-600">{receipt.customer_phone}</p>
              {receipt.customer_email && (
                <p className="mt-1 break-all text-sm text-gray-600">
                  {receipt.customer_email}
                </p>
              )}
            </div>

            <div>
              <h2 className="mb-3 text-sm font-bold">Delivery Address</h2>
              <p className="whitespace-pre-line text-sm text-gray-600">
                {receipt.customer_address}
              </p>
              <p className="mt-2 text-sm text-gray-500">
                {receipt.delivery_region === "inside_dhaka"
                  ? "Inside Dhaka"
                  : "Outside Dhaka"}
              </p>
            </div>
          </div>

          <div className="border-b border-gray-200 py-6">
            <h2 className="mb-4 text-sm font-bold">Order Items</h2>

            <div className="space-y-4">
              {items.map((item, index) => (
                <div
                  key={`${item.id}-${index}`}
                  className="flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{item.name}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Qty: {item.quantity}
                      {item.size ? ` Â· Size: ${item.size}` : ""}
                      {item.color ? ` Â· Color: ${item.color}` : ""}
                      {item.age ? ` Â· Age: ${item.age}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {money(item.price)} Ã— {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold">
                    {money(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-b border-gray-200 py-6 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">{money(receipt.subtotal)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-gray-600">Delivery Charge</span>
              <span className="font-medium">{money(receipt.delivery_charge)}</span>
            </div>
            <div className="flex justify-between gap-4 border-t border-gray-200 pt-4 text-lg font-bold">
              <span>Total</span>
              <span className="text-[#873B5A]">{money(receipt.total)}</span>
            </div>
          </div>

          <div className="pt-5">
            <p className="text-sm text-gray-600">
              Payment Method:{" "}
              <span className="font-semibold text-gray-900">
                {receipt.payment_method === "cod"
                  ? "Cash on Delivery"
                  : receipt.payment_method === "mobile_banking"
                    ? "Mobile Banking"
                    : receipt.payment_method === "bank"
                      ? "Bank Payment"
                      : receipt.payment_method || "Not specified"}
              </span>
            </p>

            {receipt.customer_note && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-gray-500">
                  Customer Note
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-gray-700">
                  {receipt.customer_note}
                </p>
              </div>
            )}
          </div>
        </section>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex rounded-lg bg-[#873B5A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#6f2f49]"
          >
            Continue Shopping
          </Link>
          <p className="mt-4 text-xs text-gray-400">
            SHAZZ Fashion
          </p>
        </div>
      </div>
    </main>
  )
}
