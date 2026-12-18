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
