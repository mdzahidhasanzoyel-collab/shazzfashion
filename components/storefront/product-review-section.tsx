"use client"

import { useCallback, useEffect, useState } from "react"
import { Star } from "lucide-react"

type ProductReview = {
  id: string
  customer_name: string
  review_text: string
  rating: number
  created_at: string
}

export default function ProductReviewSection({
  productId,
  productName,
}: {
  productId: string
  productName: string
}) {
  const [reviews, setReviews] = useState<ProductReview[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState("")
  const [reviewText, setReviewText] = useState("")
  const [rating, setRating] = useState(5)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")

  const loadReviews = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews`,
        { cache: "no-store" }
      )

      const result = await response.json()

      if (response.ok) {
        setReviews(result.reviews ?? [])
      }
    } catch {
      // Keep the review form available if loading reviews fails.
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    void loadReviews()
  }, [loadReviews])

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage("")

    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customer_name: name,
            review_text: reviewText,
            rating,
            website,
          }),
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || "Unable to submit review.")
      }

      setName("")
      setReviewText("")
      setRating(5)
      setWebsite("")
      setMessage(
        result.message ||
        "Thank you! Your review is waiting for admin approval."
      )
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="border-t border-black/10">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-10 sm:px-8 lg:grid-cols-2 lg:px-12">
        <div>
          <h2 className="font-serif text-3xl">Customer Reviews</h2>
          <p className="mt-2 text-sm text-black/60">
            Reviews for {productName}
          </p>

          {loading ? (
            <p className="mt-6 text-sm text-black/50">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <div className="mt-5 border border-black/10 p-6">
              <p className="text-sm font-semibold">No approved reviews yet</p>
              <p className="mt-2 text-sm leading-6 text-black/60">
                Be the first customer to share your experience with this product.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {reviews.map((review) => (
                <article
                  key={review.id}
                  className="border border-[#873B5A]/25 p-5"
                >
                  <div className="flex items-center gap-1 text-[#873B5A]">
                    {Array.from({ length: 5 }, (_, index) => (
                      <Star
                        key={index}
                        size={15}
                        fill={index < review.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-black">
                    {review.review_text}
                  </p>
                  <p className="mt-3 text-sm font-bold text-black">
                    {review.customer_name}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="text-lg font-bold text-black">Write a Review</h3>
          <p className="mt-1 text-sm leading-6 text-black/60">
            Share your genuine experience with this product.
            Your review will appear after admin approval.
          </p>

          <form onSubmit={submitReview} className="mt-5 space-y-4">
            <label className="block space-y-2 text-sm font-semibold">
              Your Name
              <input
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full border border-black/20 px-4 py-3 font-normal outline-none focus:border-[#873B5A]"
                placeholder="Enter your name"
              />
            </label>

            <div>
              <p className="mb-2 text-sm font-semibold">Your Rating</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                    className="text-[#873B5A]"
                  >
                    <Star
                      size={25}
                      fill={value <= rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-2 text-sm font-semibold">
              Your Review
              <textarea
                required
                minLength={5}
                maxLength={1200}
                rows={5}
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                className="w-full resize-y border border-black/20 px-4 py-3 font-normal outline-none focus:border-[#873B5A]"
                placeholder="Write about your experience..."
              />
            </label>

            <div
              aria-hidden="true"
              className="absolute -left-[10000px] h-px w-px overflow-hidden"
            >
              <label>
                Website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="bg-[#873B5A] px-6 py-3 text-sm font-bold text-white hover:bg-[#6f2e48] disabled:opacity-50"
            >
              {busy ? "Submitting..." : "Submit Review"}
            </button>

            {message && (
              <p role="status" className="text-sm font-semibold text-[#873B5A]">
                {message}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  )
}