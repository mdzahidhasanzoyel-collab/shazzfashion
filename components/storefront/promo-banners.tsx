"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { usePauseAutoSlides } from "@/components/storefront/use-pause-auto-slides"

type BannerKey = "new_arrivals" | "trending_products"

type PromoImage = {
  id: string
  banner_key: BannerKey
  image_url: string
  alt_text: string
  target_category: string
  is_active: boolean
  sort_order: number
  created_at: string
}

type Props = {
  onSelectCategory: (categoryName: string) => void
  availableCategories: string[]
}

export default function PromoBanners({
  onSelectCategory,
  availableCategories,
}: Props) {
  const supabase = useMemo(() => createClient(), [])
  const isScrolling = usePauseAutoSlides()

  const [newArrivals, setNewArrivals] = useState<PromoImage[]>([])
  const [trending, setTrending] = useState<PromoImage[]>([])
  const [newIndex, setNewIndex] = useState(0)
  const [trendingIndex, setTrendingIndex] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadBanners() {
      const { data, error } = await supabase
        .from("shazz_promo_banner_images")
        .select(
          "id, banner_key, image_url, alt_text, target_category, is_active, sort_order, created_at"
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false })

      if (cancelled || error || !data) return

      const rows = data as PromoImage[]

      setNewArrivals(rows.filter((item) => item.banner_key === "new_arrivals"))
      setTrending(rows.filter((item) => item.banner_key === "trending_products"))
      setNewIndex(0)
      setTrendingIndex(0)
    }

    void loadBanners()

    return () => {
      cancelled = true
    }
  }, [supabase])

  useEffect(() => {
    if (isScrolling || newArrivals.length < 2) return

    const timer = window.setInterval(() => {
      setNewIndex((current) => (current + 1) % newArrivals.length)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [newArrivals.length, isScrolling])

  useEffect(() => {
    if (isScrolling || trending.length < 2) return

    const timer = window.setInterval(() => {
      setTrendingIndex((current) => (current + 1) % trending.length)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [trending.length, isScrolling])

  function renderBanner(
    title: string,
    images: PromoImage[],
    activeIndex: number
  ) {
    const currentImage = images[activeIndex]
    const targetCategory = currentImage?.target_category?.trim() ?? ""
    const hasValidCategory =
      targetCategory.length > 0 &&
      availableCategories.some(
        (category) =>
          category.trim().toLowerCase() === targetCategory.toLowerCase()
      )

    if (!currentImage) {
      return (
        <div
          aria-label={`${title} banner`}
          className="flex aspect-[2.8/1] w-full items-center justify-center rounded-sm bg-[#f8f1f4] text-xs font-semibold tracking-wide text-[#a75a68] sm:aspect-[3.5/1]"
        >
          {title}
        </div>
      )
    }

    return (
      <button
        type="button"
        aria-label={
          hasValidCategory
            ? `Shop ${title}`
            : `${title} category unavailable`
        }
        disabled={!hasValidCategory}
        onClick={() => {
          if (hasValidCategory) {
            onSelectCategory(targetCategory)
          }
        }}
        className="block w-full overflow-hidden rounded-sm bg-gray-100 text-left disabled:cursor-not-allowed"
      >
        <div className="relative aspect-[2.8/1] w-full overflow-hidden sm:aspect-[3.5/1]">
          {images.map((image, slideIndex) => {
            let offset = slideIndex - activeIndex

            if (offset > images.length / 2) {
              offset -= images.length
            }

            if (offset < -images.length / 2) {
              offset += images.length
            }

            return (
              <img
                key={image.id}
                src={image.image_url}
                alt={image.alt_text || title}
                aria-hidden={slideIndex !== activeIndex}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-in-out"
                style={{
                  transform: `translateX(${offset * 100}%)`,
                }}
              />
            )
          })}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-black/35 px-2 py-2 sm:py-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white sm:text-xs">
              {title === "New Arrivals" ? "NEW ARRIVAL" : "TRENDING"}
            </span>
          </div>
        </div>
      </button>
    )
  }

  return (
    <section aria-label="Featured promotions" className="mb-8 hidden w-full sm:block">
      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        {renderBanner("New Arrivals", newArrivals, newIndex)}
        {renderBanner("Trending Products", trending, trendingIndex)}
      </div>
    </section>
  )
}