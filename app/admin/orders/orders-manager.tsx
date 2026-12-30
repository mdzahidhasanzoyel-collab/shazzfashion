"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Package,
  Printer,
  ShoppingBag,
  Trash2,
  UserRound,
  X,
} from "lucide-react"

export type OrderItem = {
  id: string
  name: string
  slug?: string | null
  price: number
  quantity: number
  image_url?: string | null
  size?: string | null
  color?: string | null
  age?: string | null
}

export type OrderRecord = {
  id: string
  order_number: string
  customer_name: string
  customer_phone: string
  customer_email?: string | null
  customer_address: string
  customer_note?: string | null
  items: OrderItem[]
  subtotal: number
  delivery_charge_note?: string | null
  payment_method?: string | null
  payment_provider?: string | null
  payment_amount?: number | null
  payment_transaction_id?: string | null
  payment_screenshot_path?: string | null
  payment_screenshot_url?: string | null
  payment_status?: string | null
  order_status: string
  created_at: string
}

function money(value: number) {
  return `\u09F3${Number(value || 0).toLocaleString("en-BD")}`
}

function paymentStatusColor(status: string) {
  switch ((status || "pending").toLowerCase()) {
    case "paid":
      return "bg-emerald-50 text-emerald-700"
    case "unpaid":
      return "bg-red-50 text-red-700"
    default:
      return "bg-amber-50 text-amber-700"
  }
}

function formatDate(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleString("en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}
// SHAZZ_ORDER_STATUS_EXPORT_V1
function statusColor(status: string) {
  switch ((status || "pending").toLowerCase()) {
    case "confirmed":
      return "bg-emerald-50 text-emerald-700"
    case "rejected":
      return "bg-red-50 text-red-700"
    default:
      return "bg-amber-50 text-amber-700"
  }
}

function escapeExportHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export default function OrdersManager({
  orders: initialOrders,
  loadError,
}: {
  orders: OrderRecord[]
  loadError: string | null
}) {
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders)
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null)
  const [paymentProofLoadingId, setPaymentProofLoadingId] = useState<string | null>(null)
  const [paymentProofError, setPaymentProofError] = useState<string | null>(null)
  const [isClearingOrders, setIsClearingOrders] = useState(false)
  const [showClearOrdersConfirmation, setShowClearOrdersConfirmation] = useState(false)

  async function openOrderDetails(order: OrderRecord) {
    setSelectedOrder({ ...order, payment_screenshot_url: null })
    setPaymentProofError(null)

    if (!order.payment_screenshot_path) {
      return
    }

    setPaymentProofLoadingId(order.id)

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}/payment-proof`,
        { method: "GET", cache: "no-store" }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Unable to load payment screenshot.")
      }

      setSelectedOrder((current) =>
        current?.id === order.id
          ? { ...current, payment_screenshot_url: result.url ?? null }
          : current
      )
    } catch (error) {
      setPaymentProofError(
        error instanceof Error ? error.message : "Unable to load payment screenshot."
      )
    } finally {
      setPaymentProofLoadingId(null)
    }
  }

  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.subtotal || 0),
    0
  )

  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null)
  const [paymentStatusUpdatingId, setPaymentStatusUpdatingId] = useState<string | null>(null)

  // SHAZZ_ORDER_STATUS_EXPORT_V1
  async function updateOrderStatus(orderId: string, status: string) {
    setStatusUpdatingId(orderId)

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_status: status }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Unable to update order status.")
      }

      const updatedOrder = result.order as Pick<OrderRecord, "id" | "order_status" | "payment_status">

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                order_status: updatedOrder.order_status,
                payment_status: updatedOrder.payment_status,
              }
            : order
        )
      )

      setSelectedOrder((currentOrder) =>
        currentOrder?.id === orderId
          ? {
              ...currentOrder,
              order_status: updatedOrder.order_status,
              payment_status: updatedOrder.payment_status,
            }
          : currentOrder
      )

      // SHAZZ_SMS_RESULT_ALERT_V1
      if (status === "confirmed") {
        alert("Order confirmed. SMS status: " + JSON.stringify(result.sms_status ?? null, null, 2))
      }
      setStatusUpdatingId(null)
    } catch (error) {
      alert(error instanceof Error ? error.message : "Status update failed.")
      setStatusUpdatingId(null)
    }
  }

  async function updatePaymentStatus(orderId: string, status: string) {
    setPaymentStatusUpdatingId(orderId)

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment_status: status }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Unable to update payment status.")
      }

      const updatedOrder = result.order as Pick<OrderRecord, "id" | "order_status" | "payment_status">

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                order_status: updatedOrder.order_status,
                payment_status: updatedOrder.payment_status,
              }
            : order
        )
      )

      setSelectedOrder((currentOrder) =>
        currentOrder?.id === orderId
          ? {
              ...currentOrder,
              order_status: updatedOrder.order_status,
              payment_status: updatedOrder.payment_status,
            }
          : currentOrder
      )

      setPaymentStatusUpdatingId(null)
    } catch (error) {
      alert(error instanceof Error ? error.message : "Payment status update failed.")
      setPaymentStatusUpdatingId(null)
    }
  }

  async function clearAllOrders() {
    if (!orders.length || isClearingOrders) {
      return
    }

    setIsClearingOrders(true)

    try {
      const response = await fetch("/api/admin/orders", { method: "POST" })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Unable to remove orders from Order Management.")
      }

      setOrders([])
      setSelectedOrder(null)
      setShowClearOrdersConfirmation(false)
      alert("Orders have been removed from Order Management.")
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to clear orders.")
    } finally {
      setIsClearingOrders(false)
    }
  }

  function getExportRows() {
    return orders.map((order) => [
      order.order_number,
      order.customer_name,
      order.customer_phone,
      order.customer_email || "",
      order.customer_address,
      (order.items ?? []).map((item) =>
        `${item.name} x${item.quantity} | Size: ${item.size || "N/A"} | Color: ${item.color || "N/A"} | Age: ${item.age || "N/A"}`
      ).join("; "),
      Number(order.subtotal || 0),
      order.order_status || "pending",
      formatDate(order.created_at),
    ])
  }

  const exportHeaders = [
    "Order ID",
    "Customer",
    "Phone",
    "Email",
    "Address",
    "Products",
    "Subtotal",
    "Status",
    "Date",
  ]

  function downloadExport(content: string, mime: string, filename: string) {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  function exportCsv() {
    const rows = [exportHeaders, ...getExportRows()]
    const csv = "\uFEFF" + rows.map((row) =>
      row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
    ).join("\r\n")

    downloadExport(csv, "text/csv;charset=utf-8", "shazz-orders.csv")
  }

  function exportExcel() {
    const rows = [exportHeaders, ...getExportRows()]
    const table = rows.map((row, index) =>
      `<tr>${row.map((value) =>
        `<${index === 0 ? "th" : "td"}>${escapeExportHtml(value)}</${index === 0 ? "th" : "td"}>`
      ).join("")}</tr>`
    ).join("")

    const excelFile = `
      <html>
        <head><meta charset="UTF-8"></head>
        <body>
          <table border="1">
            <thead>${table.split("</tr>")[0]}</tr></thead>
            <tbody>${table.split("</tr>").slice(1).join("</tr>")}</tbody>
          </table>
        </body>
      </html>
    `

    downloadExport(
      excelFile,
      "application/vnd.ms-excel;charset=utf-8",
      "shazz-orders.xls"
    )
  }

  function exportPdf() {
    const rows = getExportRows()
    const printWindow = window.open("", "_blank")

    if (!printWindow) {
      alert("Please allow pop-ups to print the order report.")
      return
    }

    const tableRows = rows.map((row) =>
      `<tr>${row.map((value) => `<td>${escapeExportHtml(value)}</td>`).join("")}</tr>`
    ).join("")

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>SHAZZ Orders Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #222; }
            h1 { color: #873b5a; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th, td { border: 1px solid #ddd; padding: 7px; text-align: left; }
            th { background: #873b5a; color: white; }
            tr { break-inside: avoid; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <h1>SHAZZ Fashion - Orders Report</h1>
          <p>Total orders: ${orders.length}</p>
          <table>
            <thead><tr>${exportHeaders.map((value) => `<th>${escapeExportHtml(value)}</th>`).join("")}</tr></thead>
            <tbody>${tableRows}</tbody>
          </table>
        </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
  }

  return (
    <main className="min-h-screen bg-[#f8f7f8] px-4 py-7 text-gray-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#873b5a] hover:text-black"
            >
              <ArrowLeft size={15} />
              Dashboard
            </Link>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#873b5a]">
              SHAZZ ADMIN CONSOLE
            </p>
            <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Order Management
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              View customer orders and complete product details.
            </p>
          </div>

          <div className="flex h-12 items-center gap-2 rounded-xl bg-[#873b5a] px-5 text-sm font-bold text-white">
            <ShoppingBag size={18} />
            {orders.length} Orders
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            Unable to load orders: {loadError}
          </div>
        )}

        <section className="mb-7 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-[#873b5a]">
              <ShoppingBag size={20} />
              <span className="text-sm font-semibold text-gray-500">
                Total Orders
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold">{orders.length}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3 text-[#873b5a]">
              <Package size={20} />
              <span className="text-sm font-semibold text-gray-500">
                Total Order Subtotal
              </span>
            </div>
            <p className="mt-3 text-3xl font-extrabold">
              {money(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Delivery charges are not included.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-5 sm:px-6">
            <h2 className="font-extrabold">All Customer Orders</h2>
            <p className="mt-1 text-xs text-gray-500">
              Newest orders appear first.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={exportCsv} disabled={!orders.length}
                className="inline-flex min-h-10 items-center gap-2 border border-[#873b5a] px-3 text-xs font-bold text-[#873b5a] hover:bg-[#873b5a] hover:text-white disabled:opacity-40">
                <Download size={14} /> CSV / Google Sheets
              </button>
              <button type="button" onClick={exportExcel} disabled={!orders.length}
                className="inline-flex min-h-10 items-center gap-2 border border-emerald-700 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-700 hover:text-white disabled:opacity-40">
                <FileSpreadsheet size={14} /> Excel
              </button>
              <button type="button" onClick={exportPdf} disabled={!orders.length}
                className="inline-flex min-h-10 items-center gap-2 border border-red-700 px-3 text-xs font-bold text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40">
                <FileText size={14} /> PDF
              </button>
              <button
                type="button"
                onClick={() => setShowClearOrdersConfirmation(true)}
                disabled={!orders.length || isClearingOrders}
                className="inline-flex min-h-10 items-center gap-2 border border-red-700 px-3 text-xs font-bold text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40"
              >
                <Trash2 size={14} />
                {isClearingOrders ? "Clearing..." : "Clear All Orders"}
              </button>
            </div>
          </div>

          {!orders.length ? (
            <div className="px-5 py-20 text-center">
              <ShoppingBag
                size={42}
                className="mx-auto mb-4 text-[#873b5a]"
              />
              <h3 className="text-lg font-bold">No orders yet</h3>
              <p className="mt-2 text-sm text-gray-500">
                Customer orders will appear here after successful checkout.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#faf7f8] text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Products</th>
                      <th className="px-5 py-4">Subtotal</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#fffafd]">
                        <td className="max-w-[150px] px-5 py-4">
                          <p className="truncate text-xs font-bold text-[#873b5a]">
                            {order.order_number}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {order.customer_name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {order.customer_phone}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {order.items?.length ?? 0} items
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Qty:{" "}
                            {order.items?.reduce(
                              (sum, item) => sum + Number(item.quantity || 0),
                              0
                            ) ?? 0}
                          </p>
                        </td>
                        <td className="px-5 py-4 font-bold">
                          {money(order.subtotal)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-gray-500">
                          {formatDate(order.created_at)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col items-start gap-2">
                            <span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${statusColor(order.order_status)}`}>
                              {order.order_status || "pending"}
                            </span>
                            <select
                              aria-label={`Change status for ${order.order_number}`}
                              value={(order.order_status || "pending").toLowerCase()}
                              disabled={statusUpdatingId === order.id}
                              onChange={(event) => updateOrderStatus(order.id, event.target.value)}
                              className="min-h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-xs font-semibold disabled:opacity-50"
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="rejected">Rejected</option>
                            </select>
                            <span className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize ${paymentStatusColor(order.payment_status || "pending")}`}>
                              Payment: {order.payment_status || "pending"}
                            </span>
                            <select
                              aria-label={`Change payment status for ${order.order_number}`}
                              value={(order.payment_status || "pending").toLowerCase()}
                              disabled={paymentStatusUpdatingId === order.id}
                              onChange={(event) => updatePaymentStatus(order.id, event.target.value)}
                              className="min-h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-xs font-semibold disabled:opacity-50"
                            >
                              <option value="pending">Payment Pending</option>
                              <option value="paid">Paid</option>
                              <option value="unpaid">Unpaid</option>
                            </select>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => void openOrderDetails(order)}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#873b5a] px-3 py-2 text-xs font-bold text-white hover:bg-black"
                          >
                            <Eye size={14} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-gray-100 md:hidden">
                {orders.map((order) => (
                  <article key={order.id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all text-xs font-bold text-[#873b5a]">
                          {order.order_number}
                        </p>
                        <h3 className="mt-2 font-bold">
                          {order.customer_name}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          {order.customer_phone}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold capitalize ${statusColor(order.order_status)}`}>
                          {order.order_status || "pending"}
                        </span>
                        <select
                          aria-label={`Change status for ${order.order_number}`}
                          value={(order.order_status || "pending").toLowerCase()}
                          disabled={statusUpdatingId === order.id}
                          onChange={(event) => updateOrderStatus(order.id, event.target.value)}
                          className="min-h-9 max-w-[125px] rounded-md border border-gray-200 bg-white px-2 text-xs font-semibold disabled:opacity-50"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold capitalize ${paymentStatusColor(order.payment_status || "pending")}`}>
                          Payment: {order.payment_status || "pending"}
                        </span>
                        <select
                          aria-label={`Change payment status for ${order.order_number}`}
                          value={(order.payment_status || "pending").toLowerCase()}
                          disabled={paymentStatusUpdatingId === order.id}
                          onChange={(event) => updatePaymentStatus(order.id, event.target.value)}
                          className="min-h-9 max-w-[125px] rounded-md border border-gray-200 bg-white px-2 text-xs font-semibold disabled:opacity-50"
                        >
                          <option value="pending">Payment Pending</option>
                          <option value="paid">Paid</option>
                          <option value="unpaid">Unpaid</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap justify-between gap-3 text-xs">
                      <span className="text-gray-500">
                        {order.items?.length ?? 0} products
                      </span>
                      <strong className="text-sm">
                        {money(order.subtotal)}
                      </strong>
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      {formatDate(order.created_at)}
                    </p>

                    <button
                      type="button"
                      onClick={() => void openOrderDetails(order)}
                      className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 bg-[#873b5a] px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-black"
                    >
                      <Eye size={15} />
                      View Order Details
                    </button>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/60 p-3 sm:p-6 print:static print:overflow-visible print:bg-white print:p-0">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-detail-title"
            className="mx-auto my-4 w-full max-w-3xl bg-white shadow-2xl print:my-0 print:max-w-none print:shadow-none"
          >
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-7 print:hidden">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#873b5a]">
                  SHAZZ ADMIN
                </p>
                <h2 className="mt-1 text-lg font-extrabold">
                  Order Details
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="flex h-10 w-10 items-center justify-center border border-gray-200 text-gray-600 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div id="order-print-area" className="space-y-6 p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-200 pb-5">
                <div>
                  <p className="text-xl font-extrabold tracking-wider">
                    SHAZZ
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Customer Order Invoice
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-bold uppercase text-gray-400">
                    Order Reference
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 sm:justify-end">
                    <p className="break-all text-xs font-bold text-[#873b5a]">
                      {selectedOrder.order_number}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(selectedOrder.order_number)}
                      className="inline-flex min-h-8 items-center gap-1 border border-[#873b5a] px-2 text-[10px] font-bold uppercase tracking-wider text-[#873b5a] hover:bg-[#873b5a] hover:text-white"
                    >
                      <Copy size={12} />
                      Copy Order ID
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {formatDate(selectedOrder.created_at)}
                  </p>
                </div>
              </div>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
                  <UserRound size={17} className="text-[#873b5a]" />
                  Customer Information
                </h3>
                <div className="grid gap-3 rounded-xl bg-[#faf7f8] p-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">Full Name</p>
                    <p className="mt-1 font-semibold">
                      {selectedOrder.customer_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Phone</p>
                    <p className="mt-1 font-semibold">
                      {selectedOrder.customer_phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Email</p>
                    <p className="mt-1 break-all font-semibold">
                      {selectedOrder.customer_email || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Order Status</p>
                    <p className="mt-1 font-semibold capitalize">
                      {selectedOrder.order_status || "pending"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-gray-500">Delivery Address</p>
                    <p className="mt-1 whitespace-pre-wrap font-semibold">
                      {selectedOrder.customer_address}
                    </p>
                  </div>
                  {selectedOrder.customer_note && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-gray-500">Order Note</p>
                      <p className="mt-1 whitespace-pre-wrap font-semibold">
                        {selectedOrder.customer_note}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <section>
                <h3 className="mb-3 text-sm font-extrabold">
                  Payment Information
                </h3>

                <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-gray-500">Payment Method</p>
                    <p className="mt-1 font-semibold capitalize">
                      {(selectedOrder.payment_method || "Not provided").replaceAll("_", " ")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Provider</p>
                    <p className="mt-1 font-semibold">
                      {selectedOrder.payment_provider || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Amount Paid</p>
                    <p className="mt-1 font-semibold">
                      {selectedOrder.payment_amount != null
                        ? money(Number(selectedOrder.payment_amount))
                        : "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Transaction ID</p>
                    <p className="mt-1 break-all font-semibold">
                      {selectedOrder.payment_transaction_id || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Payment Status</p>
                    <span className={`mt-1 inline-flex rounded-full px-3 py-1.5 text-xs font-bold capitalize ${paymentStatusColor(selectedOrder.payment_status || "pending")}`}>
                      {selectedOrder.payment_status || "pending"}
                    </span>
                    <select
                      aria-label={`Change payment status for ${selectedOrder.order_number}`}
                      value={(selectedOrder.payment_status || "pending").toLowerCase()}
                      disabled={paymentStatusUpdatingId === selectedOrder.id}
                      onChange={(event) => updatePaymentStatus(selectedOrder.id, event.target.value)}
                      className="mt-2 min-h-9 w-full rounded-md border border-gray-200 bg-white px-2 text-xs font-semibold disabled:opacity-50"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="unpaid">Unpaid</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="mb-2 text-xs text-gray-500">Payment Screenshot</p>
                    {paymentProofLoadingId === selectedOrder.id ? (
                      <p className="text-sm text-gray-500">Loading payment screenshot...</p>
                    ) : paymentProofError ? (
                      <div className="space-y-2">
                        <p className="text-sm text-red-600">{paymentProofError}</p>
                        <button
                          type="button"
                          onClick={() => void openOrderDetails(selectedOrder)}
                          className="text-sm font-bold text-[#873b5a] underline"
                        >
                          Retry loading screenshot
                        </button>
                      </div>
                    ) : selectedOrder.payment_screenshot_url ? (
                      <div className="space-y-2">
                        <a
                          href={selectedOrder.payment_screenshot_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block text-sm font-bold text-[#873b5a] underline hover:text-black"
                        >
                          View Full Payment Screenshot
                        </a>
                        <img
                          src={selectedOrder.payment_screenshot_url}
                          alt="Customer payment proof"
                          className="max-h-80 max-w-full rounded-lg border border-gray-200 object-contain"
                        />
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">
                        No payment screenshot uploaded.
                      </p>
                    )}
                  </div>
                </div>
              </section>

              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold">
                  <Package size={17} className="text-[#873b5a]" />
                  Ordered Products
                </h3>

                <div className="space-y-3">
                  {(selectedOrder.items ?? []).map((item, index) => (
                    <div
                      key={`${item.id}-${index}`}
                      className="flex gap-3 border border-gray-200 p-3 sm:gap-4 sm:p-4"
                    >
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="h-20 w-16 shrink-0 bg-gray-100 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{item.name}</p>
                        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-gray-600 sm:grid-cols-4">
                          <p>
                            Size:{" "}
                            <strong className="text-gray-900">
                              {item.size || "N/A"}
                            </strong>
                          </p>
                          <p>
                            Color:{" "}
                            <strong className="text-gray-900">
                              {item.color || "N/A"}
                            </strong>
                          </p>
                          <p>
                            Age:{" "}
                            <strong className="text-gray-900">
                              {item.age || "N/A"}
                            </strong>
                          </p>
                          <p>
                            Qty:{" "}
                            <strong className="text-gray-900">
                              {item.quantity}
                            </strong>
                          </p>
                        </div>
                        <div className="mt-3 flex justify-between gap-3 border-t border-gray-100 pt-2 text-xs">
                          <span className="text-gray-500">
                            Unit price: {money(item.price)}
                          </span>
                          <strong>
                            {money(Number(item.price) * Number(item.quantity))}
                          </strong>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="ml-auto max-w-sm space-y-3 border-t border-gray-200 pt-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <strong>{money(selectedOrder.subtotal)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Delivery Charge</span>
                  <span className="text-xs text-gray-500">
                    {selectedOrder.delivery_charge_note || "To be confirmed"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-3 text-base">
                  <strong>Total before delivery</strong>
                  <strong className="text-[#873b5a]">
                    {money(selectedOrder.subtotal)}
                  </strong>
                </div>
              </section>

              <p className="border-t border-gray-200 pt-4 text-center text-[10px] text-gray-400">
                Thank you for shopping with SHAZZ Fashion.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-7 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="min-h-11 border border-gray-300 px-6 text-xs font-bold uppercase tracking-wider text-gray-700 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-11 items-center justify-center gap-2 bg-[#873b5a] px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-black"
              >
                <Printer size={15} />
                Print Order
              </button>
            </div>
          </section>
        </div>
      )}

      {showClearOrdersConfirmation && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-orders-title"
            className="w-full max-w-md bg-white p-6 shadow-2xl"
          >
            <h2 id="clear-orders-title" className="text-lg font-extrabold">
              Have you exported all orders? Do you want to remove all orders from Order Management?
            </h2>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowClearOrdersConfirmation(false)}
                disabled={isClearingOrders}
                className="min-h-11 border border-gray-300 px-6 text-sm font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => void clearAllOrders()}
                disabled={isClearingOrders}
                className="min-h-11 bg-red-700 px-6 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50"
              >
                Yes
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
