"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Baby, ChevronRight, Heart, Headset, House, Images, Info, MoreVertical, Package, PhoneCall, Search, Shirt, ShoppingBag, Sparkles, Store, UserRound, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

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

type PanelName = "account" | "wishlist" | "bag"

const panelCopy: Record<PanelName, { title: string; description: string }> = {
  account: {
    title: "Your account",
    description:
      "Account sign-in is not connected in this storefront preview. No account data is collected.",
  },
  wishlist: {
    title: "Your wishlist",
    description:
      "Your wishlist is empty. Product listings are not available in this project yet.",
  },
  bag: {
    title: "Your shopping bag",
    description:
      "Your shopping bag is empty. Product and price information has not been added yet.",
  },
}

export default function StorefrontHeader() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileCategoryPopupOpen, setMobileCategoryPopupOpen] = useState(false)
  const [activeMegaCategory, setActiveMegaCategory] = useState<string | null>(null)
  const [activePanel, setActivePanel] = useState<PanelName | null>(null)
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    const updateCartCount = () => {
      try {
        const parsed = JSON.parse(localStorage.getItem("shazz-cart") ?? "[]")
        const count = Array.isArray(parsed)
          ? parsed.reduce(
              (total: number, item: { quantity?: number }) =>
                total + Math.max(0, Number(item.quantity) || 0),
              0
            )
          : 0

        setCartCount(count)
      } catch {
        setCartCount(0)
      }
    }

    updateCartCount()
    window.addEventListener("shazz-cart-updated", updateCartCount)
    window.addEventListener("storage", updateCartCount)

    return () => {
      window.removeEventListener("shazz-cart-updated", updateCartCount)
      window.removeEventListener("storage", updateCartCount)
    }
  }, [])

  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [subcategories, setSubcategories] = useState<StoreSubcategory[] | null>(null)
  const [selectedMegaSubcategoryId, setSelectedMegaSubcategoryId] = useState<string | null>(null)
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([])

  const supabase = useMemo(() => {
    try {
      return createClient()
    } catch (error) {
      console.error("Supabase client unavailable:", error)
      return null
    }
  }, [])

  useEffect(() => {
    let cancelled = false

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
      console.warn("Header category cache could not be restored:", error)
    }
    }

    async function loadStoreCategories() {
      if (!supabase) return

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
          const loadedCategories: StoreCategory[] = categoryResult.data.map((row) => {
            const original = defaultCategories.find((item) => item.name === row.name)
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
      } catch (error) {
        console.error("Unable to load storefront categories:", error)
      }
    }

    void loadStoreCategories()
    return () => { cancelled = true }
  }, [supabase])

  const currentMegaMenuData = useMemo(() => {
    const entries = categories.map((category) => {
      const fallback = megaMenuData[category.name]
      const savedSubcategories =
        category.id && subcategories !== null
          ? subcategories.filter((item) => item.category_id === category.id).map((item) => item.name)
          : null

      return [
        category.name,
        {
          subcategories: savedSubcategories ?? fallback?.subcategories ?? [],
          products: fallback?.products ?? [],
        },
      ] as const
    })

    return Object.fromEntries(entries) as Record<string, { subcategories: string[]; products: string[] }>
  }, [categories, subcategories])

  const activeMegaMenuData = activeMegaCategory
    ? currentMegaMenuData[activeMegaCategory] ?? megaMenuData[activeMegaCategory] ?? { subcategories: [], products: [] }
    : { subcategories: [], products: [] }

  const activeMegaCategoryId = categories.find((category) => category.name === activeMegaCategory)?.id

  const activeMegaSubcategoryItems =
    activeMegaCategoryId && subcategories !== null
      ? subcategories
          .filter((item) => item.category_id === activeMegaCategoryId)
          .map((item) => ({ id: item.id, name: item.name, image_url: item.image_url ?? null }))
      : activeMegaMenuData.subcategories.map((name) => ({ id: null, name, image_url: null }))

  const activeMegaSubcategoryId =
    activeMegaSubcategoryItems.find((item) => item.id === selectedMegaSubcategoryId)?.id ??
    activeMegaSubcategoryItems[0]?.id ??
    null

  const activeMegaProducts = storeProducts.filter(
    (product) =>
      product.category_id === activeMegaCategoryId &&
      product.subcategory_id === activeMegaSubcategoryId
  )

  const activeMegaCategoryImage = categories.find((category) => category.name === activeMegaCategory)?.image_url

  const matchingCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return query ? categories.filter((category) => category.name.toLowerCase().includes(query)) : []
  }, [categories, searchQuery])

  function chooseCategory(name: string) {
    setMobileCategoryPopupOpen(false)
    setSearchQuery("")
    setSearchOpen(false)
    setMobileMenuOpen(false)
    setActiveMegaCategory(null)

    if (window.location.pathname === "/") {
      window.dispatchEvent(new CustomEvent("shazz-select-category", { detail: name }))
    } else {
      router.push("/#catalogue")
    }
  }

  function openPanel(panel: PanelName) {
    setMobileMenuOpen(false)
    setActivePanel(panel)
  }

  useEffect(() => {
    if (!activeMegaCategory) return

    function handleOutsideClick(event: MouseEvent) {
      const area = document.getElementById("shazz-category-navigation-area")
      if (area && event.target instanceof Node && area.contains(event.target)) return
      setActiveMegaCategory(null)
    }

    document.addEventListener("mousedown", handleOutsideClick)
    return () => document.removeEventListener("mousedown", handleOutsideClick)
  }, [activeMegaCategory])

  useEffect(() => {
    const handleOpenPanel = (event: Event) => {
      const panel = (event as CustomEvent<PanelName>).detail
      if (panel === "account" || panel === "wishlist" || panel === "bag") setActivePanel(panel)
    }

    window.addEventListener("shazz-open-panel", handleOpenPanel)
    return () => window.removeEventListener("shazz-open-panel", handleOpenPanel)
  }, [])

  useEffect(() => {
    if (!activePanel && !mobileMenuOpen && !searchOpen && !activeMegaCategory) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePanel(null)
        setMobileMenuOpen(false)
        setSearchOpen(false)
        setActiveMegaCategory(null)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [activePanel, mobileMenuOpen, searchOpen, activeMegaCategory])

  return (
    <>
      <div className="sticky top-0 z-50">
        {/* Phone number bar: desktop/tablet only */}
        <div className="hidden h-10 w-full items-center justify-center gap-2 bg-[#873B5A] px-4 text-white lg:flex">
          <PhoneCall size={17} strokeWidth={2.6} aria-hidden="true" />
          <span className="font-serif text-base font-extrabold tracking-[0.12em] sm:text-lg">
            01857337778
          </span>
        </div>

        <header className="relative z-40 border-b border-black/10 bg-white" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>
          <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[100px] sm:px-8 lg:px-12">
            {/* Brand: stays on the far left */}
            <div className="flex min-w-0 flex-1 items-center gap-3 lg:gap-5">
              <Link
                href="/"
                aria-label="SHAZZ Fashion home"
                className="group -ml-5 flex shrink-0 items-center gap-1 sm:-ml-6 sm:gap-1 lg:-ml-10"
              >
                <video
                  src="/shazz-logo-animation.mp4"
                  autoPlay
                  muted
                  playsInline
                  preload="auto"
                  aria-label="SHAZZ animated logo"
                  onTimeUpdate={(event) => {
                    const video = event.currentTarget

                    if (video.currentTime >= 0.5 && !video.paused) {
                      video.pause()

                      window.setTimeout(() => {
                        const restart = () => {
                          void video.play().catch(() => {})
                        }

                        video.addEventListener("seeked", restart, { once: true })
                        video.currentTime = 0
                      }, 1500)
                    }
                  }}
                  className="shazz-logo-bounce h-[64px] w-[133px] object-contain mix-blend-multiply sm:h-[82px] sm:w-[156px] lg:h-[90px] lg:w-[171px]"
                />

                <span className="shazz-brand-text hidden shrink-0 flex-col items-start justify-center gap-0 whitespace-nowrap text-[18px] font-bold uppercase leading-[0.82] tracking-[-0.035em] text-[#873B5A] transition-colors duration-300 group-hover:text-black group-active:text-black sm:flex sm:text-[21px] lg:text-[25px]" style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>
                  <span className="shazz-brand-enter-right">SHAZZ</span>
                  <span className="shazz-brand-enter-left">FASHION</span>
                </span>
              </Link>

              <nav aria-label="SHAZZ Main Navigation V1" className="hidden min-w-0 items-center gap-6 lg:ml-auto lg:flex lg:translate-x-6 xl:gap-8">
                <Link href="/" aria-label="Home" className="whitespace-nowrap text-base font-bold text-[#873B5A] transition-colors duration-300 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8">
                  <House size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Link href="/your-orders" aria-label="Your Orders" className="whitespace-nowrap text-base font-bold text-[#873B5A] transition-colors duration-300 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8">
                  <Package size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Link href="/footer/about-us/about" aria-label="About Us" className="whitespace-nowrap text-base font-bold text-[#873B5A] transition-colors duration-300 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8">
                  <Info size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
                <Link href="/footer/about-us/contact" aria-label="Contact" className="whitespace-nowrap text-base font-bold text-[#873B5A] transition-colors duration-300 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8">
                  <Headset size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
