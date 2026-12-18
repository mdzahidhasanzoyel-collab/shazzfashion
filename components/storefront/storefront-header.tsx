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
          <div className="mx-auto flex h-[88px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[100px] sm:px-8 lg:px-12">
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
                  className="shazz-logo-bounce h-[70px] w-[133px] object-contain mix-blend-multiply sm:h-[82px] sm:w-[156px] lg:h-[90px] lg:w-[171px]"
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
                <Link href="/photo-gallery" aria-label="Photo Gallery" className="whitespace-nowrap text-base font-bold text-[#873B5A] transition-colors duration-300 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8">
                  <Images size={21} strokeWidth={2.2} aria-hidden="true" />
                </Link>
              </nav>
            </div>

            <style jsx>{`
              @keyframes shazzLogoBounce {
                0% { opacity: 0; transform: translateY(22px) scale(0.78); }
                65% { opacity: 1; transform: translateY(-7px) scale(1.08); }
                82% { transform: translateY(3px) scale(0.97); }
                100% { opacity: 1; transform: translateY(0) scale(1); }
              }

              @keyframes shazzBrandFromRight {
                0%, 72%, 100% { opacity: 1; transform: translateX(0) translateY(0) scale(1); }
                4% { opacity: 0; transform: translateX(65px) translateY(-10px) scale(0.88); }
                12% { opacity: 1; transform: translateX(-6px) translateY(3px) scale(1.05); }
                17% { transform: translateX(2px) translateY(-2px) scale(0.98); }
                22% { transform: translateX(0) translateY(0) scale(1); }
              }

              @keyframes shazzBrandFromLeft {
                0%, 72%, 100% { opacity: 1; transform: translateX(0) translateY(0) scale(1); }
                4% { opacity: 0; transform: translateX(-65px) translateY(-10px) scale(0.88); }
                12% { opacity: 1; transform: translateX(6px) translateY(3px) scale(1.05); }
                17% { transform: translateX(-2px) translateY(-2px) scale(0.98); }
                22% { transform: translateX(0) translateY(0) scale(1); }
              }

              .shazz-logo-bounce {
                animation: shazzLogoBounce 1100ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
                transform-origin: center;
              }

              .shazz-brand-enter-right {
                display: inline-block;
                animation: shazzBrandFromRight 5s cubic-bezier(0.2, 0.75, 0.25, 1) infinite;
              }

              .shazz-brand-enter-left {
                display: inline-block;
                animation: shazzBrandFromLeft 5s cubic-bezier(0.2, 0.75, 0.25, 1) infinite;
              }

              .shazz-brand-text { color: #873B5A; }

              .shazz-brand-text:hover,
              .shazz-brand-text:active { color: #000000; }
            `}</style>

            {/* Desktop utility controls */}
            <div className="hidden flex-1 items-center justify-end gap-1 sm:gap-2 lg:flex">
              <div className="relative hidden w-full max-w-[280px] lg:block">
                <label className="flex h-10 items-center gap-2 border border-[#873B5A] px-2 transition-colors focus-within:border-black">
                  <Search size={17} aria-hidden="true" className="text-[#873B5A]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => {
                      setSearchQuery(event.target.value)
                      setSearchOpen(true)
                    }}
                    onFocus={() => setSearchOpen(true)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSearchOpen(false)
                    }}
                    placeholder="Search categories"
                    aria-label="Search categories"
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#873B5A] outline-none placeholder:text-[#873B5A]/70 focus:placeholder:text-black"
                  />
                </label>
                {searchOpen && searchQuery.trim() && (
                  <SearchResults
                    results={matchingCategories}
                    onChoose={chooseCategory}
                  />
                )}
              </div>

              <button
                type="button"
                aria-label="Account"
                onClick={() => openPanel("account")}
                className="rounded-full border border-[#873B5A] p-2 text-[#873B5A] transition hover:border-black hover:bg-black/5 hover:text-black"
              >
                <UserRound size={21} strokeWidth={2.2} aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Wishlist"
                onClick={() => openPanel("wishlist")}
                className="rounded-full border border-[#873B5A] p-2 text-[#873B5A] transition hover:border-black hover:bg-black/5 hover:text-black"
              >
                <Heart size={21} strokeWidth={2.6} />
              </button>

              <Link
                href="/cart"
                aria-label={`Shopping bag, ${cartCount} items`}
                className="relative inline-flex rounded-full border border-[#873B5A] p-2 text-[#873B5A] transition hover:border-black hover:bg-black/5 hover:text-black"
              >
                <ShoppingBag size={21} strokeWidth={2.6} />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-[#873B5A] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>
            </div>

            {/* Mobile controls: account, shopping bag and three-dot menu */}
            <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1.5 lg:hidden">
              <button
                type="button"
                aria-label="Create account or sign in"
                onClick={() => openPanel("account")}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#873B5A] transition hover:bg-[#873B5A]/10 active:scale-95"
              >
                <UserRound size={20} strokeWidth={2} aria-hidden="true" />
              </button>

              <Link
                href="/cart"
                aria-label={`Shopping bag, ${cartCount} items`}
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#873B5A] transition hover:bg-[#873B5A]/10 active:scale-95"
              >
                <ShoppingBag size={20} strokeWidth={2.2} aria-hidden="true" />
                {cartCount > 0 && (
                  <span className="absolute right-0 top-0 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#873B5A] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </Link>

              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                onClick={() => {
                  setMobileMenuOpen((open) => !open)
                  setMobileCategoryPopupOpen(false)
                }}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#873B5A] transition hover:bg-[#873B5A]/10 active:scale-95"
              >
                {mobileMenuOpen ? (
                  <X size={23} strokeWidth={2.2} />
                ) : (
                  <MoreVertical size={24} strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>

          <div id="shazz-category-navigation-area" className="relative hidden lg:block" onMouseLeave={() => setActiveMegaCategory(null)} style={{ fontFamily: "var(--font-montserrat), sans-serif" }}>
            <nav aria-label="Store categories" className="border-t border-black/10 bg-white">
              <div className="mx-auto flex w-full max-w-none flex-nowrap items-center justify-center gap-x-4 px-3 py-3">
                {categories.map((category) => (
                  <button
                    key={category.name}
                    type="button"
                    onMouseEnter={() => { setActiveMegaCategory(category.name); setActivePanel(null) }}
                    onFocus={() => { setActiveMegaCategory(category.name); setActivePanel(null) }}
                    onClick={() => { setActiveMegaCategory(category.name); setActivePanel(null) }}
                    className="whitespace-nowrap text-base font-bold uppercase tracking-[-0.04em] text-[#873B5A] transition-all duration-200 hover:text-black hover:underline hover:decoration-black hover:decoration-2 hover:underline-offset-8"
                  >
                    {category.name.replace(/\s+fashion$/i, "")}
                  </button>
                ))}
              </div>
            </nav>

            {activeMegaCategory && (
              <section
                id="shazz-category-mega-menu"
                aria-label={`${activeMegaCategory} menu`}
                className="absolute left-0 right-0 top-[calc(100%-2px)] z-30 hidden border-t border-black/10 bg-white shadow-[0_18px_35px_rgba(0,0,0,0.10)] lg:block"
              >
                <div className="mx-auto max-w-[1440px] px-8 py-9 lg:px-12">
                  <div className="mb-7 flex items-center justify-between border-b border-black/10 pb-5">
                    <div>
                      <p className="mb-2 text-base font-semibold uppercase tracking-[0.22em] text-black hover:text-[#A8325A]">
                        Explore SHAZZ
                      </p>
                      <h2 className="text-2xl font-semibold uppercase tracking-[0.06em] text-black">
                        {activeMegaCategory}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveMegaCategory(null)}
                      aria-label="Close category menu"
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 text-black transition hover:border-[#A8325A] hover:text-[#A8325A]"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.4fr)_minmax(220px,0.9fr)]">
                    <div className="min-w-0">
                      <h3 className="mb-5 text-[13px] font-bold uppercase tracking-[0.16em] text-black">
                        Subcategories
                      </h3>

                      <ul className="max-h-[360px] space-y-2 overflow-y-auto pr-2">
                        {activeMegaSubcategoryItems.map((item) => (
                          <li key={item.id ?? item.name}>
                            <button
                              type="button"
                              onMouseEnter={() => {
                                if (item.id) setSelectedMegaSubcategoryId(item.id)
                              }}
                              onClick={() => {
                                if (item.id) setSelectedMegaSubcategoryId(item.id)
                              }}
                              aria-pressed={item.id === activeMegaSubcategoryId}
                              className={`flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-base transition ${
                                item.id === activeMegaSubcategoryId
                                  ? "bg-[#873B5A]/10 font-semibold text-[#873B5A]"
                                  : "text-black hover:bg-[#873B5A]/5 hover:text-[#873B5A]"
                              }`}
                            >
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt=""
                                  aria-hidden="true"
                                  className="h-9 w-9 shrink-0 rounded-md object-cover"
                                  loading="lazy"
                                />
                              ) : (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-current" />
                              )}
                              <span>{item.name}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="min-w-0">
                      <div className="mb-5 flex items-center justify-between gap-3">
                        <h3 className="text-[13px] font-bold uppercase tracking-[0.16em] text-black">
                          Products
                        </h3>
                        <span className="text-base text-gray-500">
                          {activeMegaProducts.length} items
                        </span>
                      </div>

                      {activeMegaProducts.length > 0 ? (
                        <ul className="max-h-[360px] divide-y divide-black/10 overflow-y-auto">
                          {activeMegaProducts.map((product, index) => (
                            <li
                              key={product.id}
                              className="flex items-center justify-between gap-4 py-3"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <span className="text-base font-semibold text-gray-400">
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                                <Link
                                  href={`/products/${product.slug}`}
                                  className="truncate text-base font-medium text-black transition-colors hover:text-[#873B5A]"
                                  onClick={() => setActiveMegaCategory(null)}
                                >
                                  {product.name}
                                </Link>
                              </div>
                              <span className="shrink-0 text-base font-semibold text-[#873B5A]">
                                {"\u09F3"}{Number(product.price).toLocaleString("en-BD")}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="border border-dashed border-black/15 px-4 py-8 text-center text-base text-gray-500">
                          No products found in this subcategory.
                        </p>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="mb-5 text-[13px] font-bold uppercase tracking-[0.16em] text-black">
                        Explore Category
                      </h3>

                      {activeMegaCategoryImage ? (
                        <img
                          src={activeMegaCategoryImage}
                          alt={activeMegaCategory ?? "Selected category"}
                          className="h-[300px] w-full rounded-sm bg-[#FFFFFF] object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-[300px] items-center justify-center bg-[#f7f3f1] px-5 text-center text-base text-gray-500">
                          No category image available.
                        </div>
                      )}

                      <p className="mt-3 text-base font-semibold uppercase tracking-[0.08em] text-black">
                        {activeMegaCategory}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Three-dot mobile menu */}
          {mobileMenuOpen && (
            <div className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-76px)] overflow-y-auto border-t border-black/10 bg-white px-5 pb-7 pt-5 shadow-lg lg:hidden">
              <nav aria-label="Mobile Main Navigation" className="mb-5 grid grid-cols-2 gap-x-4">
                <Link href="/" aria-label="Home" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <House size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Home</span>
                </Link>

                <Link href="/your-orders" aria-label="Your Orders" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <Package size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Your Orders</span>
                </Link>

                <Link href="/footer/about-us/about" aria-label="About Us" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <Info size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>About Us</span>
                </Link>

                <Link href="/footer/about-us/contact" aria-label="Contact" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <Headset size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Contact</span>
                </Link>

                <Link href="/photo-gallery" aria-label="Photo Gallery" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <Images size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Photo Gallery</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openPanel("wishlist")}
                  className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-left text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black"
                >
                  <Heart size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Wishlist</span>
                </button>

                <Link href="/cart" aria-label="Shopping Bag" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black">
                  <ShoppingBag size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>Shopping Bag {cartCount > 0 ? `(${cartCount})` : ""}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => openPanel("account")}
                  className="flex min-h-11 items-center gap-3 border-b border-[#873B5A]/20 px-2 text-left text-sm font-bold uppercase tracking-[0.08em] text-[#873B5A] transition hover:text-black"
                >
                  <UserRound size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>My Account</span>
                </button>
              </nav>

              <label className="mb-5 flex h-11 items-center gap-3 border border-black/15 px-3">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value)
                    setSearchOpen(true)
                  }}
                  onFocus={() => setSearchOpen(true)}
                  placeholder="Search categories"
                  aria-label="Search categories"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </label>

              {searchOpen && searchQuery.trim() ? (
                <SearchResults results={matchingCategories} onChoose={chooseCategory} />
              ) : (
                <div>
                  <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#873B5A]">
                    Browse Categories
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {categories.map((category) => (
                      <button
                        key={category.name}
                        type="button"
                        onClick={() => chooseCategory(category.name)}
                        className="flex min-h-11 items-center justify-between border-b border-black/5 px-2 text-left text-xs font-semibold uppercase tracking-[0.08em]"
                      >
                        {category.name.replace(/\s+fashion$/i, "")}
                        <ChevronRight size={15} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </header>
      </div>

      {/* Existing mobile bottom navigation preserved */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] z-40 grid grid-cols-4 gap-1 rounded-2xl border border-[#5B172F]/80 bg-gradient-to-b from-white/70 via-white/40 to-white/25 px-1 py-2 shadow-[0_10px_28px_rgba(65,12,34,0.24),0_3px_7px_rgba(65,12,34,0.12),inset_0_2px_2px_rgba(255,255,255,0.9),inset_0_-2px_4px_rgba(91,23,47,0.12)] backdrop-blur-2xl lg:hidden"
      >
        <Link
          href="/"
          aria-label="Home"
          className="group flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[#873B5A] transition-all duration-200 focus:bg-white/35 focus:outline-none focus:scale-[1.03] active:scale-95"
        >
          <span className="grid size-8 place-items-center rounded-full border border-white/70 bg-gradient-to-br from-white/95 via-white/65 to-[#ead2dc]/65 shadow-[0_3px_7px_rgba(91,23,47,0.16),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-2px_3px_rgba(91,23,47,0.10)] transition-all duration-300 group-focus:scale-110 group-focus:border-[#873B5A]/50 group-focus:bg-white group-focus:shadow-[0_5px_14px_rgba(135,59,90,0.32),inset_0_2px_4px_rgba(255,255,255,1)]">
            <House size={20} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[9px] font-semibold">Home</span>
        </Link>

        <button
          type="button"
          aria-label="Category"
          onClick={() => {
            setMobileMenuOpen(false)
            setMobileCategoryPopupOpen(true)
          }}
          className="flex flex-col items-center justify-center gap-1 text-[#873B5A]"
        >
          <Shirt size={21} strokeWidth={1.7} />
          <span className="text-[9px] font-semibold">Category</span>
        </button>

        <button
          type="button"
          aria-label="My Account"
          onClick={() => openPanel("account")}
          className="group flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[#873B5A] transition-all duration-200 focus:bg-white/35 focus:outline-none focus:scale-[1.03] active:scale-95"
        >
          <span className="grid size-8 place-items-center rounded-full border border-white/70 bg-gradient-to-br from-white/95 via-white/65 to-[#ead2dc]/65 shadow-[0_3px_7px_rgba(91,23,47,0.16),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-2px_3px_rgba(91,23,47,0.10)] transition-all duration-300 group-focus:scale-110 group-focus:border-[#873B5A]/50 group-focus:bg-white group-focus:shadow-[0_5px_14px_rgba(135,59,90,0.32),inset_0_2px_4px_rgba(255,255,255,1)]">
            <UserRound size={20} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[9px] font-semibold">My Account</span>
        </button>

        <button
          type="button"
          aria-label="Search"
          onClick={() => {
            setSearchOpen(true)
            setMobileMenuOpen(true)
          }}
          className="group flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[#873B5A] transition-all duration-200 focus:bg-white/35 focus:outline-none focus:scale-[1.03] active:scale-95"
        >
          <span className="grid size-8 place-items-center rounded-full border border-white/70 bg-gradient-to-br from-white/95 via-white/65 to-[#ead2dc]/65 shadow-[0_3px_7px_rgba(91,23,47,0.16),inset_0_2px_3px_rgba(255,255,255,1),inset_0_-2px_3px_rgba(91,23,47,0.10)] transition-all duration-300 group-focus:scale-110 group-focus:border-[#873B5A]/50 group-focus:bg-white group-focus:shadow-[0_5px_14px_rgba(135,59,90,0.32),inset_0_2px_4px_rgba(255,255,255,1)]">
            <Search size={20} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-[9px] font-semibold">Search</span>
        </button>
      </nav>

      {mobileCategoryPopupOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={() => setMobileCategoryPopupOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All categories"
            className="max-h-[82vh] w-full max-w-xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="text-lg font-semibold text-[#E83E8C]">
                Categories
              </h2>

              <button
                type="button"
                aria-label="Close categories"
                onClick={() => setMobileCategoryPopupOpen(false)}
                className="rounded-full p-2 text-gray-600 hover:bg-gray-100"
              >
                <X size={21} />
              </button>
            </div>

            <div className="grid max-h-[68vh] grid-cols-3 gap-3 overflow-y-auto p-4">
              {categories.map((category) => {
                const Icon = category.icon

                return (
                  <button
                    key={category.id ?? category.slug ?? category.name}
                    type="button"
                    onClick={() => chooseCategory(category.name)}
                    className="flex min-w-0 flex-col items-center gap-2 rounded-xl p-2 text-center transition-colors hover:bg-pink-50"
                  >
                    <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-full bg-[#f5e9eb]">
                      {category.image_url ? (
                        <img
                          src={category.image_url}
                          alt={category.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <Icon
                          size={34}
                          strokeWidth={1.4}
                          className="text-[#E83E8C]"
                          aria-hidden="true"
                        />
                      )}
                    </span>

                    <span className="line-clamp-2 text-xs font-medium text-gray-800">
                      {category.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {activePanel && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/35"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActivePanel(null)
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="panel-title"
            className="flex h-full w-full max-w-[440px] flex-col bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-black/10 pb-5">
              <h2 id="panel-title" className="font-serif text-2xl">
                {panelCopy[activePanel].title}
              </h2>

              <button
                type="button"
                aria-label="Close panel"
                onClick={() => setActivePanel(null)}
                className="rounded-full p-2 transition hover:bg-[#f8f2f1]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#f4ece8] text-[#a75a68]">
                {activePanel === "wishlist" ? (
                  <Heart size={22} />
                ) : activePanel === "bag" ? (
                  <ShoppingBag size={22} />
                ) : (
                  <Store size={22} />
                )}
              </span>

              <p className="max-w-[300px] text-sm leading-6 text-[#6d6464]">
                {panelCopy[activePanel].description}
              </p>

              <Link
                href="/#browse"
                onClick={() => setActivePanel(null)}
                className="mt-6 inline-flex min-h-11 items-center gap-2 bg-[#211b1b] px-5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#a75a68]"
              >
                Browse categories <ArrowRight size={14} />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}

function SearchResults({
  results,
  onChoose,
}: {
  results: StoreCategory[]
  onChoose: (name: string) => void
}) {
  return (
    <div className="z-50 mt-2 border border-black/10 bg-white p-2 shadow-xl lg:absolute lg:left-0 lg:right-0 lg:mt-1">
      <p className="px-3 py-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#817777]">
        Matching categories
      </p>

      {results.length ? (
        results.map((category) => (
          <button
            key={category.name}
            type="button"
            onClick={() => onChoose(category.name)}
            className="flex w-full items-center justify-between px-3 py-3 text-left text-sm transition hover:bg-[#fcf7f6]"
          >
            {category.name.replace(/\s+fashion$/i, "")}
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        ))
      ) : (
        <p className="px-3 py-4 text-xs leading-5 text-[#756d6d]">
          No matching category found.
        </p>
      )}
    </div>
  )
}
