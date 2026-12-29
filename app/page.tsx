
"use client"

import CustomerReviewsCarousel from "@/components/storefront/customer-reviews-carousel"
import PromoBanners from "@/components/storefront/promo-banners"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Baby,
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from "lucide-react"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { usePauseAutoSlides } from "@/components/storefront/use-pause-auto-slides"

const defaultCategories = [
  { name: "New Arrivals", icon: Sparkles, tone: "rose" },
  { name: "Men's Fashion", icon: Shirt, tone: "sand" },
  { name: "Women's Fashion", icon: Shirt, tone: "blush" },
  { name: "Kids' Fashion", icon: Baby, tone: "stone" },
  { name: "Best Sellers", icon: Sparkles, tone: "sand" },
  { name: "Wholesale", icon: Store, tone: "blush" },
  { name: "Retail", icon: Store, tone: "rose" },
  { name: "Clothing", icon: Shirt, tone: "stone" },
  { name: "Dresses", icon: Shirt, tone: "rose" },
  { name: "Tops", icon: Shirt, tone: "sand" },
  { name: "Bottoms", icon: Shirt, tone: "blush" },
  { name: "Jeans", icon: Shirt, tone: "stone" },
  { name: "Co-ord Sets", icon: Shirt, tone: "sand" },
  { name: "Shoes", icon: Store, tone: "rose" },
  { name: "Bags", icon: ShoppingBag, tone: "blush" },
  { name: "Accessories", icon: Sparkles, tone: "stone" },
  { name: "Sale", icon: Sparkles, tone: "sand" },
]

const megaMenuData: Record<string, { subcategories: string[]; products: string[] }> = {
  "New Arrivals": {
    subcategories: ["Latest Arrivals", "This Week", "New Season", "Trending Now"],
    products: ["New Season Essential", "Modern Everyday Look", "Fresh Edit Outfit", "Latest Style Pick"],
  },
  "Men's Fashion": {
    subcategories: ["Shirts", "T-Shirts", "Pants", "Panjabi", "Outerwear"],
    products: ["Classic Oxford Shirt", "Essential Cotton Tee", "Modern Slim Trousers", "Casual Everyday Jacket"],
  },
  "Women's Fashion": {
    subcategories: ["Dresses", "Tops", "Trousers", "Co-ord Sets", "Ethnic Wear"],
    products: ["Elegant Day Dress", "Essential Soft Blouse", "Wide-Leg Trousers", "Modern Co-ord Set"],
  },
  "Kids' Fashion": {
    subcategories: ["Boys", "Girls", "Baby Clothing", "Casual Wear"],
    products: ["Little Explorer Set", "Everyday Kids Tee", "Mini Occasion Dress", "Comfort Playwear"],
  },
  "Best Sellers": {
    subcategories: ["Most Popular", "Customer Favorites", "Trending Picks", "Top Rated"],
    products: ["Signature Everyday Shirt", "Essential Comfort Tee", "Classic Straight Pants", "Popular Co-ord Set"],
  },
  Wholesale: {
    subcategories: ["Men's Wholesale", "Women's Wholesale", "Kids' Wholesale", "Bulk Collection"],
    products: ["Wholesale Shirt Collection", "Bulk Essential Tops", "Wholesale Casual Set", "Seasonal Bulk Edit"],
  },
  Retail: {
    subcategories: ["Men's Retail", "Women's Retail", "Kids' Retail", "Featured Retail"],
    products: ["Everyday Retail Shirt", "Modern Retail Dress", "Essential Casual Set", "Weekend Style Edit"],
  },
  Clothing: {
    subcategories: ["Men's Clothing", "Women's Clothing", "Kids' Clothing", "Everyday Wear"],
    products: ["Essential Cotton Shirt", "Relaxed Fit Top", "Classic Casual Trousers", "Everyday Style Set"],
  },
  Dresses: {
    subcategories: ["Casual Dresses", "Party Dresses", "Maxi Dresses", "Everyday Dresses"],
    products: ["Elegant Midi Dress", "Soft Floral Dress", "Modern Evening Dress", "Relaxed Day Dress"],
  },
  Tops: {
    subcategories: ["Casual Tops", "Shirts", "Blouses", "Basic Tops"],
    products: ["Essential Ribbed Top", "Classic Button Shirt", "Relaxed Linen Blouse", "Everyday Basic Tee"],
  },
  Bottoms: {
    subcategories: ["Trousers", "Leggings", "Shorts", "Skirts"],
    products: ["Tailored Wide-Leg Pants", "Everyday Comfort Leggings", "Relaxed Fit Shorts", "Modern Midi Skirt"],
  },
  Jeans: {
    subcategories: ["Slim Fit", "Straight Fit", "Wide Leg", "Denim Essentials"],
    products: ["Classic Straight Jeans", "Modern Wide-Leg Denim", "Everyday Slim Jeans", "Relaxed Denim Fit"],
  },
  "Co-ord Sets": {
    subcategories: ["Casual Sets", "Formal Sets", "Two-Piece Sets", "Matching Sets"],
    products: ["Minimal Two-Piece Set", "Relaxed Weekend Co-ord", "Elegant Matching Set", "Everyday Lounge Set"],
  },
  Shoes: {
    subcategories: ["Sneakers", "Casual Shoes", "Formal Shoes", "Sandals"],
    products: ["Everyday Classic Sneakers", "Minimal Casual Shoes", "Modern Formal Pair", "Comfort Strap Sandals"],
  },
  Bags: {
    subcategories: ["Handbags", "Shoulder Bags", "Tote Bags", "Crossbody Bags"],
    products: ["Everyday Structured Tote", "Classic Shoulder Bag", "Minimal Crossbody Bag", "Modern Carryall"],
  },
  Accessories: {
    subcategories: ["Jewellery", "Belts", "Scarves", "Fashion Accessories"],
    products: ["Minimal Everyday Necklace", "Classic Leather Belt", "Soft Printed Scarf", "Signature Style Accessory"],
  },
  Sale: {
    subcategories: ["All Sale", "Men's Sale", "Women's Sale", "Last Chance"],
    products: ["Seasonal Special Pick", "Selected Style Offer", "Last Chance Essential", "Limited Edit Piece"],
  },
}

type StoreCategory = {
  id?: string
  slug?: string
  name: string
  icon: typeof Sparkles
  tone: string
  image_url?: string | null
}

type StoreSubcategory = {
  id: string
  category_id: string
  name: string
  slug: string
  image_url?: string | null
}

type StoreProduct = {
  id: string
  category_id: string
  subcategory_id: string | null
  name: string
  slug: string
  price: number
  compare_at_price: number | null
  image_url?: string | null
  gallery_urls?: string[] | null
  sizes?: string[] | null
  colors?: string[] | null
  is_featured?: boolean
  sort_order: number
}

type ShazzHeroImage = {
  id: string
  image_url: string
  alt_text: string
  is_active: boolean
  sort_order: number
}

export default function Page() {
  const router = useRouter()
  const isScrolling = usePauseAutoSlides(1800)

  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [priceFilter, setPriceFilter] = useState("all")
  const [colorFilter, setColorFilter] = useState("all")
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [storefrontDataLoaded, setStorefrontDataLoaded] = useState(false)

  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [subcategories, setSubcategories] = useState<StoreSubcategory[] | null>(null)

  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([])
  const [productImageIndexes, setProductImageIndexes] = useState<
    Record<string, number>
  >({})
  const productTouchStartRef = useRef<{
    productId: string
    x: number
    y: number
  } | null>(null)
  const suppressProductLinkClickRef = useRef(false)
  // SHAZZ_HERO_IMAGE_STOREFRONT_V1
  const [heroImages, setHeroImages] = useState<ShazzHeroImage[]>([])
  const [heroImagesLoaded, setHeroImagesLoaded] = useState(false)
  const [activeHeroIndex, setActiveHeroIndex] = useState(0)
  const [previousHeroIndex, setPreviousHeroIndex] = useState<number | null>(null)

  const heroIndexRef = useRef(0)
  const heroTransitionTimerRef = useRef<number | undefined>(undefined)

  function changeHero(direction: "next" | "previous") {
    if (heroImages.length < 2) return

    const currentIndex = heroIndexRef.current % heroImages.length
    const offset = direction === "next" ? 1 : -1
    const nextIndex = (currentIndex + offset + heroImages.length) % heroImages.length

    setPreviousHeroIndex(currentIndex)
    heroIndexRef.current = nextIndex
    setActiveHeroIndex(nextIndex)

    if (heroTransitionTimerRef.current !== undefined) {
      window.clearTimeout(heroTransitionTimerRef.current)
    }

    heroTransitionTimerRef.current = window.setTimeout(() => {
      setPreviousHeroIndex(null)
      heroTransitionTimerRef.current = undefined
    }, 750)
  }

  const [featuredCategoryStart, setFeaturedCategoryStart] = useState(0)
  const [featuredCategoryDirection, setFeaturedCategoryDirection] = useState<"next" | "previous">("next")
  const [featuredCategorySliding, setFeaturedCategorySliding] = useState(false)
  // SHAZZ_DESKTOP_CATEGORY_SLIDE_STATE_V2
  const [desktopCategoryStart, setDesktopCategoryStart] = useState(0)
  const [desktopCategoryDirection, setDesktopCategoryDirection] = useState<"next" | "previous">("next")
  const [desktopCategorySliding, setDesktopCategorySliding] = useState(false)

  const supabase = useMemo(() => {
    try {
      return createClient()
    } catch (error) {
      console.error("Supabase client unavailable:", error)
      return null
    }
  }, [])

  const featuredCategories = categories.length > 0
    ? Array.from(
        { length: 4 },
        (_, index) => categories[
          (featuredCategoryStart + (featuredCategoryDirection === "previous" ? -2 : 0) + index + categories.length) % categories.length
        ]
      )
    : []

  const desktopFeaturedCategories = categories.length > 0
    ? Array.from(
        { length: 10 },
        (_, index) => categories[
          (desktopCategoryStart +
            (desktopCategoryDirection === "previous" ? -5 : 0) +
            index + categories.length * 2) % categories.length
        ]
      )
    : []

  const heroImageIndex = heroImages.length
    ? activeHeroIndex % heroImages.length
    : 0

  const navigationCategories = categories.slice(17)

  useLayoutEffect(() => {
    let cancelled = false

    // Restore previously successful categories immediately.
    try {
      const cached = window.localStorage.getItem("shazz-categories-cache-v1")

      if (cached) {
        const cachedCategories = JSON.parse(cached) as Array<{
          id?: string
          slug?: string
          name: string
          image_url?: string | null
          tone?: string
        }>

        if (
          Array.isArray(cachedCategories) &&
          cachedCategories.every(
            (item) => item && typeof item.name === "string"
          )
        ) {
          setCategories(
            cachedCategories.map((item) => {
              const original = defaultCategories.find(
                (entry) => entry.name === item.name
              )

              return {
                ...item,
                icon: original?.icon ?? Shirt,
                tone: original?.tone ?? item.tone ?? "stone",
              }
            })
          )
        }
      }
    } catch (error) {
      console.warn("Category cache could not be restored:", error)
    }

    async function loadStoreCategories() {
      if (!supabase) {
        setStorefrontDataLoaded(true)
        return
      }

      try {
        const categoryPromise = supabase
          .from("categories")
          .select("id, name, slug, image_url")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })

        const subcategoryPromise = supabase
          .from("subcategories")
          .select("id, category_id, name, slug, image_url")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })

        const productPromise = supabase
          .from("products")
          .select("id, category_id, subcategory_id, name, slug, price, compare_at_price, image_url, gallery_urls, sizes, colors, is_featured, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true })

        const categoryResult = await categoryPromise

        if (cancelled) return

        if (!categoryResult.error && categoryResult.data) {
          const loadedCategories: StoreCategory[] =
            categoryResult.data.map((row) => {
              const original = defaultCategories.find(
                (item) => item.name === row.name
              )

              return {
                id: row.id,
                slug: row.slug,
                name: row.name,
                image_url: row.image_url,
                icon: original?.icon ?? Shirt,
                tone: original?.tone ?? "stone",
              }
            })

          setCategories(loadedCategories)

          try {
            window.localStorage.setItem(
              "shazz-categories-cache-v1",
              JSON.stringify(
                loadedCategories.map(
                  ({ id, slug, name, image_url, tone }) => ({
                    id, slug, name, image_url, tone,
                  })
                )
              )
            )
          } catch (error) {
            console.warn("Category cache could not be saved:", error)
          }
        } else if (categoryResult.error) {
          console.error("Category loading failed:", categoryResult.error)
        }

        const [subcategoryResult, productResult] = await Promise.all([
          subcategoryPromise,
          productPromise,
        ])

        if (cancelled) return

        if (!subcategoryResult.error && subcategoryResult.data) {
          setSubcategories(subcategoryResult.data)
        } else if (subcategoryResult.error) {
          console.error("Subcategory loading failed:", subcategoryResult.error)
        }

        if (!productResult.error && productResult.data) {
          setStoreProducts(productResult.data as StoreProduct[])
        } else if (productResult.error) {
          console.error("Product loading failed:", productResult.error)
        }
        setStorefrontDataLoaded(true)
      } catch (error) {
        console.error("Unable to load storefront categories:", error)
        setStorefrontDataLoaded(true)
      }
    }

    loadStoreCategories()

    return () => {
      cancelled = true
    }
  }, [supabase])

  useEffect(() => {
    const handleCategorySelection = (event: Event) => {
      const name = (event as CustomEvent<string>).detail
      if (!name) return
      setActiveCategory(name)
      window.setTimeout(() => {
        document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })
      }, 0)
    }

    window.addEventListener("shazz-select-category", handleCategorySelection)
    return () => window.removeEventListener("shazz-select-category", handleCategorySelection)
  }, [])

  // SHAZZ_HERO_IMAGE_STOREFRONT_V1
  useLayoutEffect(() => {
    let cancelled = false

    // Immediately restore the last successful Hero images from browser cache.
    try {
      const cached = window.localStorage.getItem("shazz-hero-images-cache-v1")

      if (cached) {
        const cachedImages = JSON.parse(cached)

        if (
          Array.isArray(cachedImages) &&
          cachedImages.every(
            (item) =>
              item &&
              typeof item.id === "string" &&
              typeof item.image_url === "string"
          )
        ) {
          setHeroImages(cachedImages as ShazzHeroImage[])
          setHeroImagesLoaded(true)
        }
      }
    } catch (error) {
      console.warn("Hero cache could not be restored:", error)
    }

    async function loadHeroImages() {
      if (!supabase) {
        if (!cancelled) setHeroImagesLoaded(true)
        return
      }

      try {
        const { data, error } = await supabase
          .from("shazz_hero_images")
          .select("id, image_url, alt_text, is_active, sort_order")
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false })

        if (cancelled) return

        if (error) {
          console.error("Hero image loading failed:", error)
          setHeroImagesLoaded(true)
          return
        }

        const freshImages = (data ?? []) as ShazzHeroImage[]

        // Keep the current Hero visible until the new first image is ready.
        if (freshImages.length > 0) {
          const firstImage = new window.Image()
          firstImage.src = freshImages[0].image_url

          try {
            await firstImage.decode()
          } catch {
            await new Promise<void>((resolve) => {
              firstImage.onload = () => resolve()
              firstImage.onerror = () => resolve()
            })
          }

          if (cancelled) return
        }

        setHeroImages(freshImages)
        setHeroImagesLoaded(true)

        try {
          window.localStorage.setItem(
            "shazz-hero-images-cache-v1",
            JSON.stringify(freshImages)
          )
        } catch (error) {
          console.warn("Hero cache could not be saved:", error)
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Hero image loading failed:", error)
          setHeroImagesLoaded(true)
        }
      }
    }

    void loadHeroImages()

    return () => {
      cancelled = true
    }
  }, [supabase])

  useEffect(() => {
    if (isScrolling || heroImages.length < 2) return

    heroIndexRef.current = activeHeroIndex % heroImages.length

    const timer = window.setInterval(() => {
      changeHero("next")
    }, 5000)

    return () => {
      window.clearInterval(timer)

      if (heroTransitionTimerRef.current !== undefined) {
        window.clearTimeout(heroTransitionTimerRef.current)
        heroTransitionTimerRef.current = undefined
      }
    }
  }, [heroImages.length, isScrolling])

  // SHAZZ_CATEGORY_PRODUCT_AUTO_SLIDE_V1
  // Automatically slide each product category row horizontally.
  useEffect(() => {
    // Pause product auto-slide while the homepage is scrolling.
    if (isScrolling) return

    const carousels = Array.from(
      document.querySelectorAll<HTMLElement>(
        "[data-shazz-category-carousel]"
      )
    )

    if (carousels.length === 0) return

    const cleanupCarouselTimers = carousels.map((carousel) => {
      let interval: number | undefined
      let resumeTimeout: number | undefined
      let pointerIsDown = false

      const advanceCarousel = () => {
        const pageWidth = carousel.clientWidth
        const maxScrollLeft = carousel.scrollWidth - pageWidth

        if (pageWidth <= 0 || maxScrollLeft <= 8) return

        const nextScrollLeft = carousel.scrollLeft + pageWidth

        carousel.scrollTo({
          left:
            nextScrollLeft >= maxScrollLeft - 8
              ? 0
              : nextScrollLeft,
          behavior: "smooth",
        })
      }

      const startAutoSlide = () => {
        if (interval !== undefined) return
        interval = window.setInterval(advanceCarousel, 3500)
      }

      const pauseAutoSlide = () => {
        if (interval !== undefined) {
          window.clearInterval(interval)
          interval = undefined
        }

        if (resumeTimeout !== undefined) {
          window.clearTimeout(resumeTimeout)
          resumeTimeout = undefined
        }
      }

      const resumeAutoSlide = () => {
        if (resumeTimeout !== undefined) {
          window.clearTimeout(resumeTimeout)
        }

        resumeTimeout = window.setTimeout(() => {
          resumeTimeout = undefined
          startAutoSlide()
        }, 1800)
      }

      const handlePointerDown = () => {
        pointerIsDown = true
        pauseAutoSlide()
      }

      const handlePointerEnd = () => {
        if (!pointerIsDown) return
        pointerIsDown = false
        resumeAutoSlide()
      }

      const handleWheel = () => {
        pauseAutoSlide()
        if (!pointerIsDown) resumeAutoSlide()
      }

      carousel.addEventListener("pointerdown", handlePointerDown, { passive: true })
      carousel.addEventListener("wheel", handleWheel, { passive: true })
      window.addEventListener("pointerup", handlePointerEnd, { passive: true })
      window.addEventListener("pointercancel", handlePointerEnd, { passive: true })
      startAutoSlide()

      return () => {
        if (interval !== undefined) window.clearInterval(interval)
        if (resumeTimeout !== undefined) window.clearTimeout(resumeTimeout)
        carousel.removeEventListener("pointerdown", handlePointerDown)
        carousel.removeEventListener("wheel", handleWheel)
        window.removeEventListener("pointerup", handlePointerEnd)
        window.removeEventListener("pointercancel", handlePointerEnd)
      }
    })

    return () => {
      cleanupCarouselTimers.forEach((cleanup) => cleanup())
    }
  }, [categories.length, storeProducts.length, isScrolling])

  // SHAZZ_FEATURED_CATEGORY_CAROUSEL_V1
  // SHAZZ_FEATURED_CATEGORY_SMOOTH_SLIDE_V1
  useEffect(() => {
    if (isScrolling || categories.length < 2) return

    const timer = window.setInterval(() => {
      setFeaturedCategoryDirection("next")
      setFeaturedCategorySliding(true)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [categories.length, isScrolling])

  // SHAZZ_DESKTOP_CATEGORY_AUTO_SLIDE_V2
  useEffect(() => {
    if (isScrolling || categories.length < 2) return

    const timer = window.setInterval(() => {
      setDesktopCategoryDirection("next")
      setDesktopCategorySliding(true)
    }, 4000)

    return () => window.clearInterval(timer)
  }, [categories.length, isScrolling])

  const catalogueProducts = useMemo(() => {
    if (!activeCategory) return storeProducts

    const category = categories.find((item) => item.name === activeCategory)
    if (!category?.id) return []

    return storeProducts.filter((product) => product.category_id === category.id)
  }, [activeCategory, categories, storeProducts])

  const filteredCatalogueProducts = useMemo(() => {
    return catalogueProducts.filter((product) => {
      const priceMatches = priceFilter === "all"
        || (priceFilter === "under-2000" && product.price < 2000)
        || (priceFilter === "2000-5000" && product.price >= 2000 && product.price <= 5000)
        || (priceFilter === "over-5000" && product.price > 5000)
      const colorMatches = colorFilter === "all"
        || (product.colors ?? []).some((color) => color.toLowerCase() === colorFilter.toLowerCase())
      return priceMatches && colorMatches
    })
  }, [catalogueProducts, priceFilter, colorFilter])

  const availableCatalogueColors = useMemo(() => {
    return Array.from(new Set(catalogueProducts.flatMap((product) => product.colors ?? []).filter(Boolean))).sort((a, b) => a.localeCompare(b))
  }, [catalogueProducts])

  function chooseCategory(name: string) {
    setActiveCategory(name)
    document.getElementById("catalogue")?.scrollIntoView({ behavior: "smooth" })
  }

  function showPreviousFeaturedCategories() {
    setFeaturedCategoryDirection("previous")
    window.requestAnimationFrame(() => setFeaturedCategorySliding(true))
  }

  function addCatalogueProductToCart(product: StoreProduct) {
    if ((product.sizes?.length ?? 0) > 0 || (product.colors?.length ?? 0) > 0) {
      router.push(`/products/${product.slug}`)
      return
    }

    const item = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      quantity: 1,
      image_url: product.image_url,
      size: null as string | null,
      color: null as string | null,
    }

    try {
      const existing = JSON.parse(
        localStorage.getItem("shazz-cart") ?? "[]"
      ) as Array<{
        id: string
        quantity: number
        size?: string | null
        color?: string | null
      }>

      const matches = (entry: (typeof existing)[number]) =>
        entry.id === item.id &&
        (entry.size ?? null) === item.size &&
        (entry.color ?? null) === item.color

      const found = existing.some(matches)

      const next = found
        ? existing.map((entry) =>
            matches(entry)
              ? {
                  ...entry,
                  quantity: Math.min(entry.quantity + 1, 99),
                }
              : entry
          )
        : [...existing, item]

      localStorage.setItem("shazz-cart", JSON.stringify(next))
      window.dispatchEvent(new Event("shazz-cart-updated"))
    } catch {
      console.error("Unable to update the SHAZZ shopping bag.")
    }
  }

  function renderCatalogueProductCard(product: StoreProduct) {
    const productImages = Array.from(
      new Set(
        [product.image_url, ...(product.gallery_urls ?? [])].filter(
          (url): url is string =>
            typeof url === "string" && url.trim().length > 0
        )
      )
    ).slice(0, 4)
    const activeImageIndex = productImages.length
      ? Math.min(productImageIndexes[product.id] ?? 0, productImages.length - 1)
      : 0
    const activeImage = productImages[activeImageIndex]
    const secondaryImage = product.gallery_urls?.find(
      (url) => Boolean(url) && url !== product.image_url
    )

    function showPreviousImage() {
      setProductImageIndexes((current) => ({
        ...current,
        [product.id]:
          (activeImageIndex + productImages.length - 1) % productImages.length,
      }))
    }

    function showNextImage() {
      setProductImageIndexes((current) => ({
        ...current,
        [product.id]: (activeImageIndex + 1) % productImages.length,
      }))
    }

    return (
      <div
        key={product.id}
        className="flex h-full min-w-0 flex-col bg-white md:block md:h-auto"
      >
        {/* SHAZZ_PRODUCT_IMAGE_CARD_PINK_BORDER_V2 */}
        <div className="group relative aspect-[4/5] shrink-0 overflow-hidden bg-white md:aspect-[3/4]">
          {product.is_featured && (
            <span className="absolute left-3 top-3 z-10 rounded-md bg-[#A8325A] px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-white md:rounded-none">
              Featured
            </span>
          )}

          <Link
            prefetch={false}
            href={`/products/${product.slug}`}
            className="absolute inset-0 z-0 block md:hidden"
            aria-label={`View ${product.name}`}
            style={{ touchAction: "pan-y" }}
            onTouchStart={(event) => {
              const touch = event.touches[0]
              if (!touch || productImages.length < 2) return

              productTouchStartRef.current = {
                productId: product.id,
                x: touch.clientX,
                y: touch.clientY,
              }
            }}
            onTouchEnd={(event) => {
              const start = productTouchStartRef.current
              productTouchStartRef.current = null
              if (!start || start.productId !== product.id) return

              const touch = event.changedTouches[0]
              if (!touch) return

              const deltaX = touch.clientX - start.x
              const deltaY = touch.clientY - start.y
              if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY)) {
                return
              }

              if (deltaX < 0) {
                showNextImage()
              } else {
                showPreviousImage()
              }

              suppressProductLinkClickRef.current = true
              window.setTimeout(() => {
                suppressProductLinkClickRef.current = false
              }, 500)
            }}
            onTouchCancel={() => {
              productTouchStartRef.current = null
            }}
            onClick={(event) => {
              if (!suppressProductLinkClickRef.current) return
              event.preventDefault()
              event.stopPropagation()
              suppressProductLinkClickRef.current = false
            }}
          >
            {activeImage ? (
              <img
                src={activeImage}
                alt={
                  productImages.length > 1
                    ? `${product.name}, image ${activeImageIndex + 1} of ${productImages.length}`
                    : product.name
                }
                className="h-full w-full object-contain transition duration-300"
                loading="lazy"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[#756d6d]">
                <Shirt size={30} strokeWidth={1.4} aria-hidden="true" />
              </div>
            )}
          </Link>

          <Link
            prefetch={false}
            href={`/products/${product.slug}`}
            className="absolute inset-0 z-0 hidden md:block"
            aria-label={`View ${product.name}`}
          >
            {product.image_url ? (
              <>
                <img
                  src={product.image_url}
                  alt={product.name}
                  className={`h-full w-full object-contain transition duration-500 ${
                    secondaryImage
                      ? "group-hover:opacity-0"
                      : "group-hover:scale-[1.08]"
                  }`}
                  loading="lazy"
                />
                {secondaryImage && (
                  <img
                    src={secondaryImage}
                    alt={`${product.name} alternate view`}
                    className="absolute inset-0 h-full w-full scale-100 object-contain opacity-0 transition duration-500 group-hover:scale-[1.08] group-hover:opacity-100"
                    loading="lazy"
                  />
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-[#756d6d]">
                <Shirt size={30} strokeWidth={1.4} aria-hidden="true" />
              </div>
            )}
          </Link>

          <button
            type="button"
            onClick={() => addCatalogueProductToCart(product)}
            className="absolute bottom-2 left-2 right-2 z-20 hidden translate-y-2 border border-[#A8325A] bg-white px-1.5 py-0.5 text-[8px] font-medium leading-3 uppercase tracking-[0.04em] text-black opacity-100 shadow-sm transition duration-300 hover:bg-[#A8325A] hover:text-white sm:px-3 sm:py-3 sm:text-[10px] sm:tracking-[0.16em] md:block md:translate-y-3 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
          >
            Add to Cart
          </button>

        </div>

        <div className="flex h-5 items-center justify-center md:hidden">
          {productImages.length > 1 && (
            <div
              role="group"
              aria-label={`${product.name} image gallery`}
              className="flex items-center justify-center gap-1"
            >
              {Array.from({ length: 4 }, (_, indicatorIndex) => (
                <button
                  key={`${product.id}-indicator-${indicatorIndex}`}
                  type="button"
                  aria-label={`Show ${product.name} image ${Math.min(indicatorIndex, productImages.length - 1) + 1}`}
                  aria-pressed={Math.min(activeImageIndex, 3) === indicatorIndex}
                  onClick={() =>
                    setProductImageIndexes((current) => ({
                      ...current,
                      [product.id]: Math.min(indicatorIndex, productImages.length - 1),
                    }))
                  }
                  className="grid h-4 w-5 place-items-center"
                >
                  <span
                    className={`h-[2px] rounded-full transition-all ${
                      Math.min(activeImageIndex, 3) === indicatorIndex
                        ? "w-5 bg-[#873B5A]"
                        : "w-3 bg-[#873B5A]/30"
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* SHAZZ_PRODUCT_INFO_NO_BOX_BOLD_SINGLE_LINE_V1 */}
        <div className="mt-1 grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,46%)] items-start gap-x-1.5 text-left md:mt-3 md:flex md:flex-none md:flex-col md:items-center md:gap-1.5 md:text-center md:justify-center">
          <Link
            prefetch={false}
            href={`/products/${product.slug}`}
            title={product.name}
            className="min-w-0 w-full break-words text-[11px] font-medium leading-4 text-[#000000] sm:text-lg md:truncate md:leading-5"
          >
            {product.name}
          </Link>

          <div className="flex min-w-0 flex-col items-end gap-y-0.5 text-right md:flex-row md:flex-wrap md:items-center md:justify-center md:gap-x-2 md:gap-y-1 md:text-center">
            <span className="whitespace-nowrap text-[12px] font-medium leading-4 text-[#000000] sm:text-xl sm:leading-5">
              {"\u09F3"}{Number(product.price).toLocaleString("en-BD")}
            </span>

            {product.compare_at_price != null &&
              product.compare_at_price > product.price && (
                <>
                  <span className="whitespace-nowrap text-[10px] font-bold text-[#000000] line-through md:text-sm">
                    {"\u09F3"}{Number(product.compare_at_price).toLocaleString("en-BD")}
                  </span>

                  <span className="whitespace-nowrap text-[9px] font-extrabold text-[#000000] md:text-sm">
                    {Math.round(
                      (1 - product.price / product.compare_at_price) * 100
                    )}% OFF
                  </span>

                  <span className="text-[9px] font-extrabold text-[#000000] md:text-sm">
                    Save {"\u09F3"}{Number(
                      product.compare_at_price - product.price
                    ).toLocaleString("en-BD")}
                  </span>
                </>
              )}
          </div>

        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-white pb-20 text-[#171313] lg:pb-0">
      {!storefrontDataLoaded && <div role="status" aria-live="polite" className="fixed inset-0 z-[200] flex items-center justify-center bg-white/95 backdrop-blur-sm lg:hidden"><img src="/shazz-logo.jpg" alt="SHAZZ Fashion" className="shazz-loading-logo h-20 w-44 object-contain" /><span className="sr-only">Loading store</span></div>}
      <div className="flex flex-col">
        <section
          id="browse"
          className="scroll-mt-32 -mt-3 order-2 border-y border-black/10 bg-white sm:mt-0 lg:order-2"
        >
          <div className="mx-auto max-w-[1440px] px-5 pt-0 pb-16 sm:px-8 sm:pt-3 sm:pb-20 lg:px-12 lg:pt-8">
            <h2 className="mb-4 hidden w-full max-w-full whitespace-normal text-center font-serif text-lg tracking-[-0.025em] text-[#171313] sm:mb-6 sm:block sm:text-3xl">
              Shop by Category
            </h2>

            {/* SHAZZ_DESKTOP_CATEGORY_SLIDER_V2 */}
            <div className="hidden lg:flex items-center gap-5">
              <button
                type="button"
                aria-label="Previous categories"
                disabled={desktopCategorySliding || categories.length < 2}
                onClick={() => {
                  setDesktopCategoryDirection("previous")
                  setDesktopCategorySliding(true)
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 text-[#211b1b] transition-colors hover:border-black hover:bg-black hover:text-white disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                  <path d="m14 18-6-6 6-6" />
                </svg>
              </button>

              <div className="min-w-0 flex-1 overflow-hidden">
                <div
                  className="flex w-[200%]"
                  style={{
                    transform: desktopCategorySliding
                      ? desktopCategoryDirection === "next"
                        ? "translateX(-50%)"
                        : "translateX(0)"
                      : desktopCategoryDirection === "previous"
                        ? "translateX(-50%)"
                        : "translateX(0)",
                    transition: desktopCategorySliding
                      ? "transform 750ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : "none",
                  }}
                  onTransitionEnd={(event) => {
                    if (
                      event.target !== event.currentTarget ||
                      event.propertyName !== "transform" ||
                      !desktopCategorySliding
                    ) return

                    setDesktopCategoryStart((current) =>
                      categories.length > 0
                        ? (
                            current +
                            (desktopCategoryDirection === "next" ? 5 : -5) +
                            categories.length * 2
                          ) % categories.length
                        : 0
                    )

                    setDesktopCategoryDirection("next")
                    setDesktopCategorySliding(false)
                  }}
                >
                  {desktopFeaturedCategories.map((category, index) => {
                    const Icon = category.icon

                    return (
                      <div
                        key={`desktop-slide-${category.id ?? category.name}-${index}`}
                        className="w-[10%] shrink-0 px-2"
                      >
                        <button
                          type="button"
                          onClick={() => chooseCategory(category.name)}
                          className="group flex w-full min-w-0 flex-col items-center text-center"
                        >
                          <span
                            className={`relative mb-3 block aspect-square w-full max-w-[360px] overflow-hidden rounded-full bg-[#f5e9eb] transition-all duration-300 group-hover:ring-2 group-hover:ring-[#a75a68] group-hover:ring-offset-2 lg:max-w-[220px] xl:max-w-[240px] ${
                              activeCategory === category.name
                                ? "ring-2 ring-[#a75a68] ring-offset-2"
                                : ""
                            }`}
                          >
                            {category.image_url ? (
                              <img
                                src={category.image_url}
                                alt={category.name}
                                loading="lazy"
                                className="absolute inset-0 h-full w-full rounded-full object-contain"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center">
                                <Icon size={34} strokeWidth={1.4} aria-hidden="true" />
                              </span>
                            )}
                          </span>

                          <span className="mt-2 flex min-h-10 w-full max-w-[360px] items-center justify-center border-0 px-0 py-1 font-serif text-xs leading-tight transition-colors group-hover:bg-transparent group-hover:text-[#a75a68] sm:min-h-12 sm:text-base">
                            {category.name}
                          </span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <button
                type="button"
                aria-label="Next categories"
                disabled={desktopCategorySliding || categories.length < 2}
                onClick={() => {
                  setDesktopCategoryDirection("next")
                  setDesktopCategorySliding(true)
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 text-[#211b1b] transition-colors hover:border-black hover:bg-black hover:text-white disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                  <path d="m10 18 6-6-6-6" />
                </svg>
              </button>
            </div>

            <div className="mx-auto flex max-w-[420px] flex-col gap-4 sm:hidden">
              {[...categories].sort((a, b) => {
                const rank = (name: string) => /women/i.test(name) ? 0 : /men/i.test(name) ? 1 : /kids|children/i.test(name) ? 2 : 3
                return rank(a.name) - rank(b.name)
              }).map((category) => {
                const Icon = category.icon

                return (
                  <button
                    key={category.id ?? category.name}
                    type="button"
                    aria-pressed={activeCategory === category.name}
                    onClick={() => chooseCategory(category.name)}
                    className={`group relative flex aspect-square w-full min-w-0 flex-col items-stretch overflow-hidden border border-[#873B5A]/15 bg-white text-left transition-colors ${
                      activeCategory === category.name
                        ? "ring-2 ring-[#a75a68] ring-offset-2"
                        : ""
                    }`}
                  >
                    {category.image_url ? (
                      <img
                        src={category.image_url}
                        alt=""
                        loading="lazy"
                        className="min-h-0 w-full flex-1 object-contain p-2"
                      />
                    ) : (
                      <span className="flex min-h-0 w-full flex-1 items-center justify-center text-[#873B5A]">
                        <Icon size={34} strokeWidth={1.4} aria-hidden="true" />
                      </span>
                    )}
                    <span className="flex min-h-10 w-full items-center justify-center border-t border-[#873B5A]/10 bg-white px-3 py-2 text-center font-serif text-sm font-medium leading-tight text-[#171313]">
                      {category.name}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Existing tablet category carousel */}
            <div className="hidden items-center gap-3 sm:flex sm:gap-5 lg:hidden">
              <button
                type="button"
                aria-label="Previous categories"
                disabled={featuredCategorySliding || categories.length < 2}
                onClick={showPreviousFeaturedCategories}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 text-[#211b1b] transition-colors hover:border-black hover:bg-black hover:text-white disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="m14 18-6-6 6-6" /></svg>
              </button>

              <div className="min-w-0 flex-1 overflow-hidden">
                <div
                  className="flex w-[200%]"
                  style={{
                    transform: featuredCategorySliding
                      ? featuredCategoryDirection === "next"
                        ? "translateX(-50%)"
                        : "translateX(0)"
                      : featuredCategoryDirection === "previous"
                        ? "translateX(-50%)"
                        : "translateX(0)",
                    transition: featuredCategorySliding
                      ? "transform 750ms cubic-bezier(0.22, 1, 0.36, 1)"
                      : "none",
                  }}
                  onTransitionEnd={(event) => {
                    if (
                      event.target !== event.currentTarget ||
                      event.propertyName !== "transform" ||
                      !featuredCategorySliding
                    ) return

                    setFeaturedCategoryStart((current) =>
                      categories.length > 0
                        ? (
                            current +
                            (featuredCategoryDirection === "next" ? 2 : -2) +
                            categories.length
                          ) % categories.length
                        : 0
                    )
                    setFeaturedCategoryDirection("next")
                    setFeaturedCategorySliding(false)
                  }}
                >
                  {featuredCategories.map((category, index) => {
                    const Icon = category.icon

                    return (
                      <div
                        key={`${category.id ?? category.name}-${index}`}
                        className="w-1/4 shrink-0 px-1 sm:px-3"
                      >
                        <button
                          type="button"
                          onClick={() => chooseCategory(category.name)}
                          className="group flex w-full min-w-0 flex-col items-center text-center"
                        >
                          <span
                            className={`relative mb-3 block aspect-square w-full max-w-[360px] overflow-hidden rounded-full bg-[#f5e9eb] transition-all duration-300 group-hover:ring-2 group-hover:ring-[#a75a68] group-hover:ring-offset-2 lg:max-w-[220px] xl:max-w-[240px] ${
                              activeCategory === category.name
                                ? "ring-2 ring-[#a75a68] ring-offset-2"
                                : ""
                            }`}
                          >
                            {category.image_url ? (
                              <img
                                src={category.image_url}
                                alt={category.name}
                                loading="lazy"
                                className="absolute inset-0 h-full w-full rounded-full object-contain"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center">
                                <Icon size={34} strokeWidth={1.4} aria-hidden="true" />
                              </span>
                            )}
                          </span>

                          <span className="mt-1 flex min-h-0 w-full max-w-[360px] items-center justify-center border-0 px-0 py-0 font-serif text-[11px] leading-tight transition-colors group-hover:text-[#a75a68] sm:mt-2 sm:min-h-12 sm:border sm:border-[#a75a68]/45 sm:px-2 sm:py-2 sm:text-base sm:group-hover:border-[#a75a68] sm:group-hover:bg-[#a75a68]/5 lg:border-0 lg:px-0 lg:py-1 lg:group-hover:border-0 lg:group-hover:bg-transparent">
                            {category.name}
                          </span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>

              <button
                type="button"
                aria-label="Next categories"
                disabled={featuredCategorySliding || categories.length < 2}
                onClick={() => {
                  setFeaturedCategoryDirection("next")
                  setFeaturedCategorySliding(true)
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 text-[#211b1b] transition-colors hover:border-black hover:bg-black hover:text-white disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d="m10 18 6-6-6-6" /></svg>
              </button>
            </div>
          </div>
        </section>

        <section
          id="home"
          className="relative isolate order-1 flex min-h-[210px] w-full items-center overflow-hidden sm:min-h-[620px] lg:order-1 lg:min-h-[680px]"
        >
          <div className="absolute bottom-24 left-1/2 z-20 hidden w-full max-w-[1440px] -translate-x-1/2 px-5 sm:bottom-8 sm:block sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => chooseCategory("New Arrivals")}
                className="inline-flex min-h-12 items-center gap-3 bg-[#A8325A] px-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-lg transition hover:bg-[#873B5A]"
              >
                Explore new arrivals <ArrowRight size={16} aria-hidden="true" />
              </button>
              <a
                href="#browse"
                className="inline-flex min-h-12 items-center gap-2 px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-black transition hover:text-[#f2b8c8]"
              >
                Browse categories <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* SHAZZ_HERO_TWO_WAY_SLIDE_V2 */}
          {heroImagesLoaded && heroImages.length > 1 && (
            <div className="pointer-events-none absolute left-0 right-0 top-[48%] z-30 flex -translate-y-1/2 items-center justify-between px-3 sm:top-1/2 sm:px-6">
              <button
                type="button"
                aria-label="Previous banner"
                onClick={() => changeHero("previous")}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/85 text-black shadow-md transition hover:bg-white sm:h-10 sm:w-10"
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next banner"
                onClick={() => changeHero("next")}
                className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/70 bg-white/85 text-black shadow-md transition hover:bg-white sm:h-10 sm:w-10"
              >
                <ChevronRight size={19} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="absolute inset-x-3 inset-y-0 z-0 h-full w-auto overflow-hidden rounded-3xl bg-white sm:inset-x-0 sm:w-full sm:rounded-none">
            {heroImagesLoaded && heroImages.length > 0 ? (
              <>
                {previousHeroIndex !== null && heroImages[previousHeroIndex] && (
                  <Image
                    key={`previous-${heroImages[previousHeroIndex].id}`}
                    src={heroImages[previousHeroIndex].image_url}
                    alt={heroImages[previousHeroIndex].alt_text ?? "SHAZZ Fashion collection"}
                    fill
                    sizes="100vw"
                    className="object-contain object-top sm:object-cover shazz-hero-slide-out"
                    style={{ filter: "brightness(1.07) contrast(1.08) saturate(1.12)" }}
                  />
                )}
                <Image
                  key={heroImages[heroImageIndex]?.id ?? heroImageIndex}
                  src={heroImages[heroImageIndex]?.image_url ?? heroImages[0].image_url}
                  alt={heroImages[heroImageIndex]?.alt_text ?? "SHAZZ Fashion collection"}
                  fill
                  priority
                  sizes="100vw"
                  className={previousHeroIndex !== null ? "object-contain object-top sm:object-cover shazz-hero-slide-in" : "object-contain object-top sm:object-cover"}
                  style={{ filter: "brightness(1.07) contrast(1.08) saturate(1.12)" }}
                />
                <style jsx>{`
                  .shazz-hero-slide-in {
                    animation: shazzHeroSlideIn 700ms ease-out both;
                  }

                  .shazz-hero-slide-out {
                    animation: shazzHeroSlideOut 700ms ease-out both;
                  }

                  @keyframes shazzHeroSlideIn {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                  }

                  @keyframes shazzHeroSlideOut {
                    from { transform: translateX(0); }
                    to { transform: translateX(-100%); }
                  }

                  @media (max-width: 639px) {
                    .shazz-hero-slide-in,
                    .shazz-hero-slide-out {
                      animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
                    }
                  }
                `}</style>
              </>
            ) : (
              <div className="absolute inset-0 bg-white" />
            )}
          </div>
        </section>
      </div>

      <section
        id="catalogue"
        aria-live="polite"
        className="w-full scroll-mt-32 px-5 py-14 sm:px-8 sm:py-16 lg:px-12"
      >
        {/* SHAZZ_CATEGORY_CATALOGUE_V2 */}
        <div className="bg-white">
          {activeCategory ? (
            <>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
                <div>
                  <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#a75a68]">
                    Selected category
                  </p>
                  <h2 className="font-serif text-3xl tracking-[-0.035em] sm:text-4xl">
                    {activeCategory}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveCategory(null)}
                  className="text-[10px] font-semibold uppercase tracking-[0.14em] underline underline-offset-4 hover:text-[#a75a68]"
                >
                  View All Categories
                </button>
              </div>

              <div className="mb-5 hidden grid-cols-2 gap-2 rounded-xl border border-[#873B5A]/15 bg-[#fffafb] p-3 sm:grid sm:items-center">
                <label className="flex min-w-0 flex-col gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#756d6d]">
                  Price
                  <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)} className="h-10 w-full rounded-lg border border-black/10 bg-white px-2 text-xs font-medium normal-case tracking-normal text-[#171313] outline-none focus:border-[#873B5A] sm:min-w-40">
                    <option value="all">All prices</option>
                    <option value="under-2000">Under ৳2,000</option>
                    <option value="2000-5000">৳2,000 – ৳5,000</option>
                    <option value="over-5000">Over ৳5,000</option>
                  </select>
                </label>
                <label className="flex min-w-0 flex-col gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#756d6d]">
                  Color
                  <select value={colorFilter} onChange={(event) => setColorFilter(event.target.value)} className="h-10 w-full rounded-lg border border-black/10 bg-white px-2 text-xs font-medium normal-case tracking-normal text-[#171313] outline-none focus:border-[#873B5A] sm:min-w-40">
                    <option value="all">All colors</option>
                    {availableCatalogueColors.map((color) => <option key={color} value={color}>{color}</option>)}
                  </select>
                </label>
                {(priceFilter !== "all" || colorFilter !== "all") && <button type="button" onClick={() => { setPriceFilter("all"); setColorFilter("all") }} className="col-span-2 self-end text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[#873B5A] underline underline-offset-4 sm:ml-auto sm:col-span-1">Clear filters</button>}
              </div>

              <div className="mb-4 sm:hidden">
                <button
                  type="button"
                  aria-expanded={mobileFiltersOpen}
                  aria-controls="shazz-mobile-product-filters"
                  onClick={() => setMobileFiltersOpen((open) => !open)}
                  className="flex min-h-10 w-full items-center justify-between border-b border-black/15 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-[#873B5A]"
                >
                  <span className="flex items-center gap-2">
                    Filter
                    {(priceFilter !== "all" || colorFilter !== "all") && <span className="h-1.5 w-1.5 rounded-full bg-[#873B5A]" />}
                  </span>
                  <span className="text-base leading-none" aria-hidden="true">{mobileFiltersOpen ? "−" : "+"}</span>
                </button>
                {mobileFiltersOpen && (
                  <div id="shazz-mobile-product-filters" className="grid grid-cols-2 gap-3 border-b border-black/10 py-3">
                    <label className="flex min-w-0 flex-col gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#756d6d]">
                      Price
                      <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)} className="h-9 w-full border-0 border-b border-black/20 bg-transparent px-0 text-[11px] font-medium normal-case tracking-normal text-[#171313] outline-none focus:border-[#873B5A]">
                        <option value="all">All prices</option>
                        <option value="under-2000">Under ৳2,000</option>
                        <option value="2000-5000">৳2,000 – ৳5,000</option>
                        <option value="over-5000">Over ৳5,000</option>
                      </select>
                    </label>
                    <label className="flex min-w-0 flex-col gap-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#756d6d]">
                      Color
                      <select value={colorFilter} onChange={(event) => setColorFilter(event.target.value)} className="h-9 w-full border-0 border-b border-black/20 bg-transparent px-0 text-[11px] font-medium normal-case tracking-normal text-[#171313] outline-none focus:border-[#873B5A]">
                        <option value="all">All colors</option>
                        {availableCatalogueColors.map((color) => <option key={color} value={color}>{color}</option>)}
                      </select>
                    </label>
                    {(priceFilter !== "all" || colorFilter !== "all") && (
                      <button type="button" onClick={() => { setPriceFilter("all"); setColorFilter("all") }} className="col-span-2 justify-self-start text-[9px] font-semibold uppercase tracking-[0.12em] text-[#873B5A] underline underline-offset-4">Clear filters</button>
                    )}
                  </div>
                )}
              </div>

              {filteredCatalogueProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-x-2 gap-y-8 sm:grid-cols-3 sm:gap-x-3 lg:grid-cols-4 lg:gap-x-3">
                  {filteredCatalogueProducts.map((product) =>
                    renderCatalogueProductCard(product)
                  )}
                </div>
              ) : (
                <div className="flex min-h-[220px] items-center justify-center text-sm text-black/50">
                  {catalogueProducts.length > 0 ? "No products match these filters." : "No products available in this category."}
                </div>
              )}
            </>
          ) : (
            <>
              <PromoBanners
                onSelectCategory={chooseCategory}
                availableCategories={categories.map((category) => category.name)}
              />

              {categories
                .filter((category) =>
                  storeProducts.some(
                    (product) => product.category_id === category.id
                  )
                )
                .map((category) => {
                  const categoryProducts = storeProducts
                    .filter((product) => product.category_id === category.id)

                  return (
                    <section
                      key={category.id}
                      className="mb-14 last:mb-0"
                    >
                      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-black/10 pb-2 sm:mb-6 sm:gap-3 sm:pb-4">
                        <h3 className="font-serif text-sm font-semibold tracking-[-0.01em] sm:text-3xl">
                          {category.name}
                        </h3>

                        <button
                          type="button"
                          onClick={() => chooseCategory(category.name)}
                          className="text-[9px] font-bold uppercase tracking-[0.1em] text-black underline underline-offset-4 transition hover:text-[#A8325A] sm:text-[10px] sm:tracking-[0.14em]"
                        >
                          View All
                        </button>
                      </div>

                      <div
                        data-shazz-category-carousel
                        className="w-full overscroll-x-contain overflow-x-auto overflow-y-hidden lg:overscroll-x-auto"
                        style={{ scrollbarWidth: "none" }}
                      >
                        <div className="flex">
                          {Array.from(
                            { length: Math.ceil(categoryProducts.length / 4) },
                            (_, pageIndex) => (
                              <div
                                key={`${category.id}-page-${pageIndex}`}
                                className="w-full shrink-0"
                              >
                                <div className="grid grid-cols-2 gap-x-2 sm:grid-cols-4 sm:gap-x-3">
                                  {categoryProducts
                                    .slice(pageIndex * 4, pageIndex * 4 + 4)
                                    .map((product) => renderCatalogueProductCard(product))}
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    </section>
                  )
                })}

              {storeProducts.length === 0 && (
                <div className="flex min-h-[220px] items-center justify-center text-sm text-black/50">
                  Products will appear here when they are added to the store.
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CustomerReviewsCarousel />
    </main>
  )
}
