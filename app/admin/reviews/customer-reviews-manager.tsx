"use client"

import { useState } from "react"
import { Star, Pencil, Trash2, Eye, EyeOff, Save, X } from "lucide-react"

type Review = {
  id: string
  customer_name: string
  review_text: string
  rating: number
  verified_purchase: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  product_id?: string | null
  product_name?: string | null
}

const emptyForm = {
  customer_name: "",
  review_text: "",
  rating: 5,
  verified_purchase: false,
  is_active: true,
  sort_order: 0,
}

export default function CustomerReviewsManager({ initialReviews }: { initialReviews: Review[] }) {
  const [reviews, setReviews] = useState(initialReviews)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")

  function startEdit(review: Review) {
    setEditingId(review.id)
    setForm({
      customer_name: review.customer_name,
      review_text: review.review_text,
      rating: review.rating,
      verified_purchase: review.verified_purchase,
      is_active: review.is_active,
      sort_order: review.sort_order,
    })
    setMessage("")
  }

  function resetForm() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function saveReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")

    try {
      const response = await fetch("/api/admin/customer-reviews", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...form, id: editingId } : form),
      })

      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Could not save review.")

      if (editingId) {
        setReviews((current) => current.map((item) => item.id === editingId ? { ...result.review, product_name: item.product_name } : item))
      } else {
        setReviews((current) => [...current, result.review])
      }

      resetForm()
      setMessage("Review saved successfully.")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.")
    } finally {
      setBusy(false)
    }
  }

  async function toggleReview(review: Review) {
    setBusy(true)
    setMessage("")

    try {
      const response = await fetch("/api/admin/customer-reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: review.id, is_active: !review.is_active }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Could not update review.")
      setReviews((current) => current.map((item) => item.id === review.id ? { ...result.review, product_name: item.product_name } : item))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Update failed.")
    } finally {
      setBusy(false)
    }
  }

  async function deleteReview(review: Review) {
    if (!window.confirm(`Delete the review from ${review.customer_name}? This cannot be undone.`)) return

    setBusy(true)
    setMessage("")

    try {
      const response = await fetch(`/api/admin/customer-reviews?id=${encodeURIComponent(review.id)}`, {
        method: "DELETE",
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Could not delete review.")
      setReviews((current) => current.filter((item) => item.id !== review.id))
      if (editingId === review.id) resetForm()
      setMessage("Review deleted.")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete failed.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-[#ead9e0] bg-white p-5 shadow-sm md:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">{editingId ? "Edit Customer Review" : "Add Customer Review"}</h2>
            <p className="mt-1 text-sm text-gray-500">Publish genuine customer feedback on your storefront.</p>
          </div>
          {editingId && <button type="button" onClick={resetForm} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><X size={19} /></button>}
        </div>

        <form onSubmit={saveReview} className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm font-semibold text-gray-700">
            Customer Name
            <input required minLength={2} maxLength={100} value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#873b5a]" placeholder="Customer's real name" />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-gray-700">
            Rating
            <select value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-[#873b5a]">
              {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} out of 5 stars</option>)}
            </select>
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-gray-700 md:col-span-2">
            Customer Review
            <textarea required minLength={5} maxLength={1200} rows={4} value={form.review_text} onChange={(e) => setForm({ ...form, review_text: e.target.value })} className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 font-normal outline-none focus:border-[#873b5a]" placeholder="Enter the customer's genuine feedback..." />
          </label>

          <label className="space-y-1.5 text-sm font-semibold text-gray-700">
            Display Order
            <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#873b5a]" />
          </label>

          <div className="flex flex-wrap items-center gap-5 pt-6 text-sm font-medium text-gray-700">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#873b5a]" /> Show publicly</label>

          </div>

          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button disabled={busy} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#873b5a] px-5 py-3 text-sm font-bold text-white hover:bg-[#6f2e48] disabled:opacity-50"><Save size={17} />{busy ? "Saving..." : editingId ? "Update Review" : "Save Review"}</button>
            {editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-bold text-gray-600">Cancel</button>}
          </div>
        </form>

        {message && <p role="status" className="mt-4 text-sm font-semibold text-[#873b5a]">{message}</p>}
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">Customer Reviews</h2>
            <p className="mt-1 text-sm text-gray-500">{reviews.length} review(s) · Sorted by display order</p>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#d9bdc8] bg-white p-8 text-center text-sm text-gray-500">No customer reviews yet. Add a genuine customer review above.</div>
        ) : reviews.map((review) => (
          <article key={review.id} className="rounded-2xl border border-[#ead9e0] bg-white p-4 md:p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-gray-900">{review.customer_name}</h3>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                    review.is_active
                      ? "bg-green-50 text-green-700"
                      : review.product_id
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-500"
                  }`}>
                    {review.is_active
                      ? "VISIBLE"
                      : review.product_id
                        ? "PENDING APPROVAL"
                        : "HIDDEN"}
                  </span>

                </div>
                <div className="mt-1 flex items-center gap-1 text-amber-500">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < review.rating ? "currentColor" : "none"} />)}</div>
                {review.product_id && (
                  <p className="mt-2 text-xs font-semibold text-[#873b5a]">
                    Product: {review.product_name || "Product unavailable"}
                  </p>
                )}
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{review.review_text}</p>
                <p className="mt-2 text-xs text-gray-400">Display order: {review.sort_order}</p>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button disabled={busy} onClick={() => toggleReview(review)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 hover:border-[#873b5a] hover:text-[#873b5a]">{review.is_active ? <EyeOff size={15} /> : <Eye size={15} />}{review.is_active ? "Hide" : "Show"}</button>
                <button disabled={busy} onClick={() => startEdit(review)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 hover:border-[#873b5a] hover:text-[#873b5a]"><Pencil size={15} />Edit</button>
                <button disabled={busy} onClick={() => deleteReview(review)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 size={15} />Delete</button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
