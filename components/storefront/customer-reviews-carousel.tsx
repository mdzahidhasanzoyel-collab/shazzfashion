"use client"

import { useEffect, useState } from "react"
import { Star } from "lucide-react"
import { usePauseAutoSlides } from "@/components/storefront/use-pause-auto-slides"

type CustomerReview = {
  id: string
  product_id?: string | null
  customer_name: string
  review_text: string
  rating: number
  sort_order: number
  created_at: string
  product_name?: string | null
  product_slug?: string | null
  product_image_url?: string | null
}

export default function CustomerReviewsCarousel() {
  const isScrolling = usePauseAutoSlides()
  const [reviews, setReviews] = useState<CustomerReview[]>([])
  const [visibleCount, setVisibleCount] = useState(4)
  const [currentPage, setCurrentPage] = useState(0)

  useEffect(() => {
    let active = true

    async function loadReviews() {
      try {
        const response = await fetch("/api/customer-reviews", {
          cache: "no-store",
        })

        if (!response.ok) return

        const result: { reviews?: CustomerReview[] } = await response.json()

        if (active && Array.isArray(result.reviews)) {
          setReviews(result.reviews)
        }
      } catch {
        // Keep the section hidden if reviews cannot be loaded.
      }
    }

    void loadReviews()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)")
    const tablet = window.matchMedia("(min-width: 640px)")

    const updateVisibleCount = () => {
      setVisibleCount(desktop.matches ? 4 : tablet.matches ? 2 : 1)
    }

    updateVisibleCount()

    desktop.addEventListener("change", updateVisibleCount)
    tablet.addEventListener("change", updateVisibleCount)

    return () => {
      desktop.removeEventListener("change", updateVisibleCount)
      tablet.removeEventListener("change", updateVisibleCount)
    }
  }, [])

  const pageCount = Math.max(1, Math.ceil(reviews.length / visibleCount))
  const safePage = Math.min(currentPage, pageCount - 1)
  const visibleReviews = reviews.slice(
    safePage * visibleCount,
    safePage * visibleCount + visibleCount
  )

  useEffect(() => {
    if (isScrolling || pageCount <= 1) return

    const timer = window.setInterval(() => {
      setCurrentPage((page) => (page >= pageCount - 1 ? 0 : page + 1))
    }, 5000)

    return () => window.clearInterval(timer)
  }, [pageCount, isScrolling])

  if (reviews.length === 0) return null

  return (
    <section
      aria-labelledby="customer-reviews-heading"
      className="mx-auto w-full max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <div className="mb-8 text-center">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[#873B5A]">
          Customer Feedback
        </p>
        <h2
          id="customer-reviews-heading"
          className="text-2xl font-extrabold text-black sm:text-3xl"
        >
          What Our Customers Say
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Real experiences shared by our customers
        </p>
      </div>

      <div key={safePage} className="shazz-review-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {visibleReviews.map((review) => (
          <article
            key={review.id}
            role={review.product_slug ? "link" : undefined}
            tabIndex={review.product_slug ? 0 : undefined}
            onClick={() => {
              if (review.product_slug) {
                window.location.href = `/products/${review.product_slug}`
              }
            }}
            onKeyDown={(event) => {
              if (
                review.product_slug &&
                (event.key === "Enter" || event.key === " ")
              ) {
                event.preventDefault()
                window.location.href = `/products/${review.product_slug}`
              }
            }}
            className="shazz-review-card flex min-w-0 flex-col rounded-xl border border-[#873B5A]/25 bg-[#FFF1F6] p-5 transition-colors duration-200 hover:border-[#873B5A]/70"
          >
            {review.product_image_url && (
              <div className="mb-4 flex w-full justify-center overflow-hidden rounded-lg bg-white">
                <img
                  src={review.product_image_url}
                  alt={review.product_name || "Reviewed product"}
                  loading="lazy"
                  decoding="async"
                  className="h-48 w-full object-contain"
                />
              </div>
            )}
            <div
              className="mb-3 flex items-center gap-1"
              aria-label={`${review.rating} out of 5 stars`}
            >
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  size={15}
                  strokeWidth={1.8}
                  className={
                    index < review.rating
                      ? "fill-[#873B5A] text-[#873B5A]"
                      : "text-gray-300"
                  }
                />
              ))}
            </div>

            <p className="mb-5 line-clamp-5 text-sm leading-6 text-gray-800">
              {review.review_text}
            </p>

            <div className="mt-auto border-t border-[#873B5A]/15 pt-3">
              <p className="text-sm font-bold text-black">
                {review.customer_name}
              </p>
            </div>
          </article>
        ))}
      </div>

      {pageCount > 1 && (
        <div
          className="mt-7 flex items-center justify-center gap-2"
          aria-label="Customer review pages"
        >
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setCurrentPage(index)}
              aria-label={`Show review page ${index + 1}`}
              aria-current={safePage === index ? "true" : undefined}
              className={`h-2.5 rounded-full transition-all duration-200 ${
                safePage === index
                  ? "w-7 bg-[#873B5A]"
                  : "w-2.5 bg-[#873B5A]/25 hover:bg-[#873B5A]/55"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}
