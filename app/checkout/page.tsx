"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import { ArrowLeft, Check, Copy, Printer, ShoppingBag } from "lucide-react"

type CartItem = {
  id: string | number
  name: string
  slug: string
  price: number
  quantity: number
  image_url?: string | null
  size?: string | null
  color?: string | null
  age?: string | null
}

type OrderReceipt = {
  customerName: string
  customerPhone: string
  customerEmail: string
  customerAddress: string
  customerNote: string
  items: CartItem[]
  subtotal: number
  deliveryRegion: "inside_dhaka" | "outside_dhaka"
  deliveryCharge: number
  total: number
  orderStatus: string
  paymentStatus: string
  receiptToken: string
  createdAt: string
}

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

const AGE_OPTIONS = [
  "0–1 Years",
  "1–2 Years",
  "2–3 Years",
  "3–5 Years",
  "5–8 Years",
  "8–12 Years",
  "12–16 Years",
  "Adult",
]

function readCart(): CartItem[] {
  try {
    const data = JSON.parse(localStorage.getItem("shazz-cart") ?? "[]")
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function money(value: number) {
  return `\u09F3${value.toLocaleString("en-BD")}`
}

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [address, setAddress] = useState("")
  const [note, setNote] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const [orderId, setOrderId] = useState("")
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null)
  const [copyMessage, setCopyMessage] = useState("")

  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true)
  const [paymentType, setPaymentType] = useState<"cod" | "mobile_banking" | "bank">("cod")
  const [paymentMethodId, setPaymentMethodId] = useState("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [transactionId, setTransactionId] = useState("")
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null)

  const [deliveryRegion, setDeliveryRegion] = useState<
    "inside_dhaka" | "outside_dhaka" | ""
  >("")
  const [deliveryRegionOpen, setDeliveryRegionOpen] = useState(false)
  const [ageOpenIndex, setAgeOpenIndex] = useState<number | null>(null)
  const [deliveryCharges, setDeliveryCharges] = useState({
    inside_dhaka: 0,
    outside_dhaka: 0,
  })
  const [deliverySettingsLoading, setDeliverySettingsLoading] = useState(true)
  const [deliverySettingsError, setDeliverySettingsError] = useState("")

  useEffect(() => {
    const refresh = () => setItems(readCart())
    refresh()
    window.addEventListener("shazz-cart-updated", refresh)
    window.addEventListener("storage", refresh)

    return () => {
      window.removeEventListener("shazz-cart-updated", refresh)
      window.removeEventListener("storage", refresh)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadPaymentMethods() {
      try {
        const response = await fetch("/api/payment-methods", {
          cache: "no-store",
        })
        const result = await response.json()

        if (active && response.ok && result.success) {
          setPaymentMethods(result.payment_methods ?? [])
        }
      } catch (error) {
        console.error("Payment methods could not be loaded:", error)
      } finally {
        if (active) setPaymentMethodsLoading(false)
      }
    }

    loadPaymentMethods()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadDeliverySettings() {
      try {
        const response = await fetch("/api/delivery-settings", {
          cache: "no-store",
        })
        const result = await response.json()

        if (!response.ok || !result.success || !result.charges) {
          throw new Error(result.error || "Delivery charges could not be loaded.")
        }

        if (active) {
          setDeliveryCharges({
            inside_dhaka: Number(result.charges.inside_dhaka),
            outside_dhaka: Number(result.charges.outside_dhaka),
          })
          setDeliverySettingsError("")
        }
      } catch (error) {
        if (active) {
          setDeliverySettingsError(
            error instanceof Error
              ? error.message
              : "Delivery charges could not be loaded."
          )
        }
      } finally {
        if (active) setDeliverySettingsLoading(false)
      }
    }

    loadDeliverySettings()

    return () => {
      active = false
    }
  }, [])

  function updateItem(
    index: number,
    field: "size" | "color" | "age",
    value: string
  ) {
    const next = items.map((item, itemIndex) =>
      itemIndex === index
        ? { ...item, [field]: value || null }
        : item
    )

    setItems(next)
    localStorage.setItem("shazz-cart", JSON.stringify(next))
    window.dispatchEvent(new Event("shazz-cart-updated"))
    setError("")
  }

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  )

  const deliveryCharge =
    deliveryRegion === "inside_dhaka"
      ? deliveryCharges.inside_dhaka
      : deliveryRegion === "outside_dhaka"
        ? deliveryCharges.outside_dhaka
        : 0

  const estimatedTotal = subtotal + deliveryCharge

  const availablePaymentMethods = paymentMethods.filter(
    (method) => method.method_type === paymentType
  )

  const selectedPaymentMethod = paymentMethods.find(
    (method) => method.id === paymentMethodId &&
      method.method_type === paymentType
  )

  const validScreenshot =
    !!paymentScreenshot &&
    paymentScreenshot.size > 0 &&
    paymentScreenshot.size <= 5 * 1024 * 1024 &&
    ["image/jpeg", "image/png", "image/webp"].includes(paymentScreenshot.type)


  const hasPaymentReference =
    !!transactionId.trim() || validScreenshot

  const paymentReady =
    !deliverySettingsLoading &&
    !deliverySettingsError &&
    !!deliveryRegion &&
    (
      paymentType === "cod" ||
      (
        !!selectedPaymentMethod &&
        Number(paymentAmount) > 0 &&
        Number.isFinite(Number(paymentAmount)) &&
        hasPaymentReference
      )
    )

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")

    if (saving) return

    if (!items.length || !name.trim() || !phone.trim() || !address.trim()) {
      setError("Please complete your name, phone number and delivery address.")
      return
    }

    if (deliverySettingsLoading || deliverySettingsError) {
      setError("Delivery charges are unavailable. Please refresh and try again.")
      return
    }

    if (!deliveryRegion) {
      setError("Please select your delivery region.")
      return
    }

    if (items.some((item) => !item.age || !AGE_OPTIONS.includes(item.age))) {
      setError("Please select an age group for every product.")
      return
    }

    if (!paymentReady) {
      setError(
        "Enter a valid payment amount and provide either a Transaction ID or a valid payment screenshot."
      )
      return
    }

    setSaving(true)

    try {
      const formData = new FormData()

      formData.append("customer_name", name.trim())
      formData.append("customer_phone", phone.trim())
      formData.append("customer_email", email.trim())
      formData.append("customer_address", address.trim())
      formData.append("customer_note", note.trim())
      formData.append("delivery_region", deliveryRegion)
      formData.append("payment_method", paymentType)

      formData.append(
        "items",
        JSON.stringify(
          items.map((item) => ({
            id: String(item.id),
            quantity: item.quantity,
            size: item.size || null,
            color: item.color || null,
            age: item.age,
          }))
        )
      )

      if (paymentType !== "cod") {
        formData.append("payment_method_id", paymentMethodId)
        formData.append("payment_amount", paymentAmount.trim())
        formData.append("payment_transaction_id", transactionId.trim())

        if (paymentScreenshot) {
          formData.append("payment_screenshot", paymentScreenshot)
        }
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        body: formData,
      })

      const result = await response.json()

      if (
        !response.ok ||
        !result.success ||
        !result.order_id ||
        !result.receipt_token ||
        !result.receipt
      ) {
        throw new Error(result.error || "Your order could not be saved.")
      }

      setOrderId(result.order_id)
      setReceipt({
        customerName: name.trim(),
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        customerAddress: address.trim(),
        customerNote: note.trim(),
        items: items.map((item) => ({ ...item })),
        subtotal: Number(result.receipt.subtotal),
        deliveryRegion: result.receipt.delivery_region,
        deliveryCharge: Number(result.receipt.delivery_charge),
        total: Number(result.receipt.total),
        orderStatus: result.receipt.order_status || "pending",
        paymentStatus: result.receipt.payment_status || "pending",
        receiptToken: result.receipt_token,
        createdAt: new Date().toLocaleString("en-BD"),
      })
      setCopyMessage("")

      localStorage.setItem("shazz-cart", "[]")
      window.dispatchEvent(new Event("shazz-cart-updated"))
      setItems([])
      setShowConfirmation(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      )
    } finally {
      setSaving(false)
    }
  }

  async function copyOrderId() {
    try {
      await navigator.clipboard.writeText(orderId)
      setCopyMessage("Order ID copied successfully.")
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = orderId
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()

      const copied = document.execCommand("copy")
      document.body.removeChild(textarea)
      setCopyMessage(
        copied ? "Order ID copied successfully." : "Please copy the Order ID manually."
      )
    }
  }

  return (
    <main className="min-h-[65vh] bg-white px-4 py-10 text-[#242124] sm:px-6 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-6xl print:hidden">
        <div className="mb-9 border-b border-[#873B5A]/20 pb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#873B5A]">
            SHAZZ
          </p>
          <h1 className="text-3xl font-semibold sm:text-4xl">Checkout</h1>
          <p className="mt-2 text-sm text-gray-500">
            Enter your delivery details to submit your order.
          </p>
        </div>

        {!items.length ? (
          <div className="flex flex-col items-center py-20 text-center">
            <ShoppingBag size={40} className="mb-5 text-[#873B5A]" />
            <h2 className="text-xl font-semibold">Your cart is empty</h2>
            <Link
              href="/"
              className="mt-7 bg-[#873B5A] px-8 py-4 text-xs font-bold uppercase text-white hover:bg-black"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
            <form onSubmit={placeOrder} className="space-y-5">
              <h2 className="text-lg font-semibold">Delivery Information</h2>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                  Full Name *
                </span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  className="h-12 w-full border border-gray-300 px-4 text-sm outline-none focus:border-[#873B5A]"
                />
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                    Phone Number *
                  </span>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                    placeholder="01XXXXXXXXX"
                    className="h-12 w-full border border-gray-300 px-4 text-sm outline-none focus:border-[#873B5A]"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                    Email Address
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Optional"
                    className="h-12 w-full border border-gray-300 px-4 text-sm outline-none focus:border-[#873B5A]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                  Full Delivery Address *
                </span>
                <textarea
                  required
                  rows={4}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  autoComplete="street-address"
                  placeholder="House, road, area, city and directions"
                  className="w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#873B5A]"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                  Delivery Region *
                </span>
                <select
                  value={deliveryRegion}
                  onChange={(e) => {
                    setDeliveryRegion(
                      e.target.value as "inside_dhaka" | "outside_dhaka" | ""
                    )
                    setError("")
                  }}
                  disabled={deliverySettingsLoading || !!deliverySettingsError}
                  className="hidden h-12 w-full border border-gray-300 bg-white px-4 text-sm outline-none focus:border-[#873B5A] disabled:bg-gray-100 sm:block"
                >
                  <option value="">Select delivery region</option>
                  <option value="inside_dhaka">Inside Dhaka</option>
                  <option value="outside_dhaka">Outside Dhaka</option>
                </select>

                <div className="relative sm:hidden">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={deliveryRegionOpen}
                    disabled={deliverySettingsLoading || !!deliverySettingsError}
                    onClick={() => setDeliveryRegionOpen((open) => !open)}
                    className="flex h-12 w-full items-center justify-between border border-gray-300 bg-white px-4 text-left text-sm outline-none focus:border-[#873B5A] disabled:bg-gray-100"
                  >
                    <span className={deliveryRegion ? "text-gray-900" : "text-gray-500"}>
                      {deliveryRegion === "inside_dhaka"
                        ? "Inside Dhaka"
                        : deliveryRegion === "outside_dhaka"
                          ? "Outside Dhaka"
                          : "Select delivery region"}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className={`h-4 w-4 shrink-0 transition-transform ${deliveryRegionOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>

                  {deliveryRegionOpen && (
                    <div
                      role="listbox"
                      aria-label="Delivery region"
                      className="mt-1 max-h-[35vh] w-full overflow-y-auto overscroll-contain border border-gray-200 bg-white shadow-lg"
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={deliveryRegion === "inside_dhaka"}
                        onClick={() => {
                          setDeliveryRegion("inside_dhaka")
                          setDeliveryRegionOpen(false)
                          setError("")
                        }}
                        className={`block min-h-12 w-full px-4 py-3 text-left text-sm ${
                          deliveryRegion === "inside_dhaka"
                            ? "bg-[#873B5A]/10 font-semibold text-[#873B5A]"
                            : "text-gray-800 hover:bg-gray-50"
                        }`}
                      >
                        Inside Dhaka
                      </button>
                      <button
                        type="button"
                        role="option"
                        aria-selected={deliveryRegion === "outside_dhaka"}
                        onClick={() => {
                          setDeliveryRegion("outside_dhaka")
                          setDeliveryRegionOpen(false)
                          setError("")
                        }}
                        className={`block min-h-12 w-full border-t border-gray-100 px-4 py-3 text-left text-sm ${
                          deliveryRegion === "outside_dhaka"
                            ? "bg-[#873B5A]/10 font-semibold text-[#873B5A]"
                            : "text-gray-800 hover:bg-gray-50"
                        }`}
                      >
                        Outside Dhaka
                      </button>
                    </div>
                  )}
                </div>
                {deliverySettingsLoading && (
                  <p className="mt-2 text-xs text-gray-500">
                    Loading delivery charges...
                  </p>
                )}
                {deliverySettingsError && (
                  <p className="mt-2 text-xs text-red-600">
                    {deliverySettingsError}
                  </p>
                )}
              </label>

              <label className="block">
                <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                  Order Note
                </span>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional instructions"
                  className="w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#873B5A]"
                />
              </label>

              <section className="space-y-4 border-t border-gray-200 pt-6">
                <div>
                  <h2 className="text-lg font-semibold">Payment Method</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Choose how you would like to pay for your order.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { value: "cod", label: "Cash on Delivery" },
                    { value: "mobile_banking", label: "Mobile Banking" },
                    { value: "bank", label: "Bank Payment" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setPaymentType(option.value as "cod" | "mobile_banking" | "bank")
                        setPaymentMethodId("")
                        setPaymentAmount("")
                        setTransactionId("")
                        setPaymentScreenshot(null)
                        setError("")
                      }}
                      className={`min-h-12 border px-3 py-3 text-xs font-bold transition ${
                        paymentType === option.value
                          ? "border-[#873B5A] bg-[#873B5A]/5 text-[#873B5A]"
                          : "border-gray-300 text-gray-600 hover:border-[#873B5A]"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {paymentType !== "cod" && (
                  <div className="space-y-4 border border-gray-200 p-4 sm:p-5">
                    <div>
                      <h3 className="text-sm font-bold">
                        {paymentType === "mobile_banking"
                          ? "Select Mobile Banking Provider"
                          : "Select Bank Account"}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Select an active account to see payment instructions.
                      </p>
                    </div>

                    {paymentMethodsLoading ? (
                      <p className="text-sm text-gray-500">Loading payment accounts...</p>
                    ) : availablePaymentMethods.length === 0 ? (
                      <p className="border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        No active account is available for this payment method.
                        Please choose another method or contact SHAZZ.
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {availablePaymentMethods.map((method) => (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() => {
                              setPaymentMethodId(method.id)
                              setError("")
                            }}
                            className={`flex min-h-16 items-center gap-3 border p-3 text-left ${
                              paymentMethodId === method.id
                                ? "border-[#873B5A] bg-[#873B5A]/5"
                                : "border-gray-200 hover:border-[#873B5A]"
                            }`}
                          >
                            {method.logo_url ? (
                              <img
                                src={method.logo_url}
                                alt={method.provider}
                                className="h-10 w-10 rounded object-contain"
                              />
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#873B5A]/10 text-[10px] font-bold text-[#873B5A]">
                                {method.provider.slice(0, 3).toUpperCase()}
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block text-sm font-bold">
                                {method.provider}
                              </span>
                              <span className="block break-all text-xs text-gray-500">
                                {method.account_number}
                              </span>
                            </span>
                            {paymentMethodId === method.id && (
                              <Check size={17} className="ml-auto shrink-0 text-[#873B5A]" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {selectedPaymentMethod && (
                      <div className="space-y-2 bg-gray-50 p-4 text-sm">
                        <p>
                          <span className="text-gray-500">Account name: </span>
                          <strong>{selectedPaymentMethod.account_name || "SHAZZ Fashion"}</strong>
                        </p>
                        <p className="break-all">
                          <span className="text-gray-500">Account number: </span>
                          <strong>{selectedPaymentMethod.account_number}</strong>
                        </p>
                        {selectedPaymentMethod.instructions && (
                          <p className="whitespace-pre-wrap text-xs leading-5 text-gray-600">
                            {selectedPaymentMethod.instructions}
                          </p>
                        )}
                      </div>
                    )}

                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                        Amount Paid (৳) *
                      </span>
                      <input
                        required
                        type="number"
                        min="1"
                        step="0.01"
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="Enter amount paid"
                        className="h-12 w-full border border-gray-300 px-4 text-sm outline-none focus:border-[#873B5A]"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                        Transaction ID (optional)
                      </span>
                      <input
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="Enter your Transaction ID"
                        className="h-12 w-full border border-gray-300 px-4 text-sm outline-none focus:border-[#873B5A]"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-2 block text-xs font-bold uppercase tracking-wider">
                        Payment Screenshot (optional)
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null
                          setPaymentScreenshot(file)
                          setError("")
                        }}
                        className="block w-full border border-gray-300 bg-white p-3 text-xs file:mr-3 file:border-0 file:bg-[#873B5A] file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
                      />
                      <span className="mt-2 block text-xs text-gray-500">
                        JPG, PNG or WebP. Maximum file size 5 MB. Transaction ID or screenshot — either one is sufficient.
                      </span>
                      {paymentScreenshot && (
                        <span className="mt-2 block break-all text-xs font-semibold text-[#873B5A]">
                          Selected: {paymentScreenshot.name}
                        </span>
                      )}
                    </label>

                    <p className="text-xs leading-5 text-gray-500">
                      Your payment will remain pending until SHAZZ verifies
                      the transaction and screenshot.
                    </p>
                  </div>
                )}

                {paymentType === "cod" && (
                  <p className="border border-gray-200 bg-gray-50 p-4 text-xs leading-5 text-gray-600">
                    Pay in cash when your order is delivered. No advance
                    payment or screenshot is required.
                  </p>
                )}
              </section>

              {error && (
                <p
                  role="alert"
                  className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || !paymentReady}
                className={`flex min-h-14 w-full items-center justify-center gap-3 px-6 text-sm font-bold uppercase tracking-wider text-white transition disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[260px] ${
                  paymentReady
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-gray-400"
                }`}
              >
                <ShoppingBag size={19} />
                {saving ? "Saving Your Order..." : "Confirm Order"}
              </button>

              <p className="text-xs leading-5 text-gray-500">
                Your order will be saved directly to SHAZZ. No WhatsApp
                redirection is required.
              </p>
            </form>

            <aside className="h-fit border border-[#873B5A]/20 p-6 sm:p-7">
              <h2 className="text-lg font-semibold">Your Order</h2>

              <div className="mt-5 max-h-[560px] space-y-6 overflow-y-auto">
                {items.map((item, index) => (
                  <div
                    key={`${item.id}-${index}`}
                    className="border-b border-gray-100 pb-5"
                  >
                    <div className="flex gap-3">
                      <div className="h-[82px] w-[66px] shrink-0 overflow-hidden bg-[#f7f4f5]">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center text-[10px] text-gray-400">
                            SHAZZ
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          Quantity: {item.quantity}
                        </p>
                        <p className="mt-2 text-sm font-semibold text-[#873B5A]">
                          {money(Number(item.price) * item.quantity)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3">
                      <label className="block">
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                          Size
                        </span>
                        <input
                          value={item.size ?? ""}
                          onChange={(e) =>
                            updateItem(index, "size", e.target.value)
                          }
                          placeholder="Enter size"
                          className="h-10 w-full border border-gray-300 bg-white px-3 text-xs outline-none focus:border-[#873B5A]"
                        />
                      </label>

                      <label className="block">
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
                          Color
                        </span>
                        <input
                          value={item.color ?? ""}
                          onChange={(e) =>
                            updateItem(index, "color", e.target.value)
                          }
                          placeholder="Enter color"
                          className="h-10 w-full border border-gray-300 bg-white px-3 text-xs outline-none focus:border-[#873B5A]"
                        />
                      </label>

                      <label className="block">
  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-gray-500">
    Age *
  </span>

  <select
    value={item.age ?? ""}
    onChange={(e) =>
      updateItem(index, "age", e.target.value)
    }
    className="hidden h-10 w-full border border-gray-300 bg-white px-3 text-xs outline-none focus:border-[#873B5A] sm:block"
  >
    <option value="">Choose age group</option>
    {AGE_OPTIONS.map((age) => (
      <option key={age} value={age}>
        {age}
      </option>
    ))}
  </select>

  <div className="relative w-full sm:hidden">
    <button
      type="button"
      aria-label="Choose age group"
      aria-haspopup="listbox"
      aria-expanded={ageOpenIndex === index}
      onClick={() =>
        setAgeOpenIndex((current) =>
          current === index ? null : index
        )
      }
      className="flex h-10 w-full items-center justify-between border border-gray-300 bg-white px-3 text-left text-xs outline-none focus:border-[#873B5A]"
    >
      <span className="truncate">
        {item.age || "Choose age group"}
      </span>
      <span aria-hidden="true" className="ml-2 shrink-0">⌄</span>
    </button>

    {ageOpenIndex === index && (
      <div
        role="listbox"
        aria-label="Available age groups"
        className="mt-1 max-h-[35vh] w-full overflow-y-auto overscroll-contain border border-gray-200 bg-white shadow-lg"
      >
        <button
          type="button"
          role="option"
          aria-selected={!item.age}
          onClick={() => {
            updateItem(index, "age", "")
            setAgeOpenIndex(null)
          }}
          className="block min-h-10 w-full border-b border-gray-100 px-3 py-3 text-left text-xs"
        >
          Choose age group
        </button>

        {AGE_OPTIONS.map((age) => (
          <button
            key={age}
            type="button"
            role="option"
            aria-selected={item.age === age}
            onClick={() => {
              updateItem(index, "age", age)
              setAgeOpenIndex(null)
            }}
            className="block min-h-10 w-full border-b border-gray-100 px-3 py-3 text-left text-xs last:border-b-0"
          >
            {age}
          </button>
        ))}
      </div>
    )}
  </div>
</label>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-between border-t border-gray-200 pt-5 text-sm">
                <span className="text-gray-500">Subtotal</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span className="text-gray-500">Delivery Charge</span>
                <strong>
                  {deliveryRegion ? money(deliveryCharge) : "Select region"}
                </strong>
              </div>

              <div className="mt-5 flex justify-between border-t border-gray-200 pt-5">
                <strong>Estimated Total</strong>
                <strong className="text-lg text-[#873B5A]">
                  {money(estimatedTotal)}
                </strong>
              </div>

              <p className="mt-3 text-xs leading-5 text-gray-500">
                {deliveryRegion === "inside_dhaka"
                  ? "Delivery within Dhaka."
                  : deliveryRegion === "outside_dhaka"
                    ? "Delivery outside Dhaka."
                    : "Select your delivery region to calculate the delivery charge."}
              </p>

              <Link
                href="/cart"
                className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#873B5A] hover:text-black"
              >
                <ArrowLeft size={14} /> Back to Cart
              </Link>
            </aside>
          </div>
        )}
      </div>

      {showConfirmation && receipt && (
        <div
          className="fixed inset-0 z-[100] overflow-y-auto bg-black/60 p-3 sm:p-6 print:static print:overflow-visible print:bg-white print:p-0"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-order-invoice-title"
            className="mx-auto my-4 w-full max-w-3xl bg-white shadow-2xl print:my-0 print:max-w-none print:shadow-none"
          >
            <div className="flex items-center justify-between bg-[#873B5A] px-5 py-4 text-white print:hidden">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em]">
                  SHAZZ
                </p>
                <p className="mt-1 text-sm">Order Confirmation</p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmation(false)}
                className="px-3 py-2 text-xs font-bold uppercase tracking-wider hover:bg-white/15"
              >
                Close
              </button>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-start">
                <div>
                  <p className="text-2xl font-bold tracking-[0.18em] text-[#873B5A]">
                    SHAZZ
                  </p>
                  <h2
                    id="customer-order-invoice-title"
                    className="mt-2 text-lg font-semibold"
                  >
                    Customer Order Invoice
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Thank you for shopping with us.
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Order Reference
                  </p>
                  <p className="mt-1 break-all text-sm font-bold text-[#873B5A]">
                    {orderId}
                  </p>
                  <p className="mt-2 text-xs text-gray-500">
                    Date: {receipt.createdAt}
                  </p>
                  <button
                    type="button"
                    onClick={copyOrderId}
                    className="mt-3 inline-flex min-h-9 items-center gap-2 border border-[#873B5A] px-3 text-xs font-bold uppercase tracking-wider text-[#873B5A] hover:bg-[#873B5A] hover:text-white print:hidden"
                  >
                    <Copy size={14} />
                    Copy Order ID
                  </button>
                  {copyMessage && (
                    <p role="status" className="mt-2 text-xs text-[#873B5A] print:hidden">
                      {copyMessage}
                    </p>
                  )}
                </div>
              </div>

              <section>
                <h3 className="mb-3 border-b border-gray-200 pb-2 text-sm font-bold uppercase tracking-wider">
                  Customer Information
                </h3>
                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">Full Name</p>
                    <p className="mt-1 font-semibold">{receipt.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="mt-1 font-semibold">{receipt.customerPhone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="mt-1 break-all font-semibold">
                      {receipt.customerEmail || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Order Status</p>
                    <p className="mt-1 font-semibold capitalize text-amber-700">
                      {receipt.orderStatus}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Payment Status</p>
                    <p className={`mt-1 font-semibold capitalize ${
                      receipt.paymentStatus === "paid"
                        ? "text-green-700"
                        : receipt.paymentStatus === "unpaid"
                          ? "text-red-700"
                          : "text-amber-700"
                    }`}>
                      {receipt.paymentStatus}
                    </p>
                  </div>

                  {/* SHAZZ_ONLINE_PAYMENT_NOTICE_V1 */}
                  {receipt.paymentStatus === "pending" && paymentType !== "cod" && (
                    <div className="sm:col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                      <p className="font-bold">Important Notice</p>
                      <p className="mt-1">Your payment is currently awaiting verification. Please revisit your order receipt shortly to check for the latest update.</p>
                      <p className="mt-2">For assistance or to receive updates regarding your payment confirmation and order status, please contact us directly via WhatsApp or phone.</p>
                    </div>
                  )}
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500">Delivery Address</p>
                    <p className="mt-1 whitespace-pre-wrap font-semibold">
                      {receipt.customerAddress}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500">Order Note</p>
                    <p className="mt-1 whitespace-pre-wrap font-semibold">
                      {receipt.customerNote || "—"}
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="mb-3 border-b border-gray-200 pb-2 text-sm font-bold uppercase tracking-wider">
                  Ordered Products
                </h3>

                <div className="space-y-4">
                  {receipt.items.map((item, index) => (
                    <div
                      key={`${item.id}-${index}`}
                      className="flex gap-3 border-b border-gray-100 pb-4 last:border-0"
                    >
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-20 w-16 shrink-0 bg-gray-100 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-16 shrink-0 items-center justify-center bg-gray-100 text-[10px] text-gray-400">
                          SHAZZ
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{item.name}</p>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                          <span>Size: {item.size || "—"}</span>
                          <span>Color: {item.color || "—"}</span>
                          <span>Age: {item.age || "—"}</span>
                          <span>Qty: {item.quantity}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs">
                          <span className="text-gray-500">
                            Unit Price: {money(Number(item.price))}
                          </span>
                          <strong className="text-[#873B5A]">
                            {money(Number(item.price) * item.quantity)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="ml-auto w-full border-t border-gray-200 pt-4 sm:max-w-sm">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <strong>{money(receipt.subtotal)}</strong>
                </div>
                <div className="mt-3 flex justify-between gap-4 text-sm">
                  <span className="text-gray-500">
                    Delivery ({receipt.deliveryRegion === "inside_dhaka" ? "Inside Dhaka" : "Outside Dhaka"})
                  </span>
                  <strong>{money(receipt.deliveryCharge)}</strong>
                </div>
                <div className="mt-4 flex justify-between gap-4 border-t border-gray-200 pt-4">
                  <strong>Total</strong>
                  <strong className="text-lg text-[#873B5A]">
                    {money(receipt.total)}
                  </strong>
                </div>
              </section>

              <div className="border-t border-gray-200 pt-4 text-center">
                <Link
                  href={`/receipt/${receipt.receiptToken}`}
                  className="mb-4 inline-flex text-xs font-bold uppercase tracking-wider text-[#873B5A] underline hover:text-black"
                >
                  View Latest Order & Payment Status
                </Link>
                <p className="text-sm font-semibold text-[#873B5A]">
                  Thank you for shopping with SHAZZ Fashion.
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  We appreciate your order.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 print:hidden">
                <button
                  type="button"
                  onClick={() => setShowConfirmation(false)}
                  className="min-h-12 border border-[#873B5A] px-4 text-xs font-bold uppercase tracking-wider text-[#873B5A] hover:bg-[#873B5A] hover:text-white"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#873B5A] px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-black"
                >
                  <Printer size={15} />
                  Print
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
