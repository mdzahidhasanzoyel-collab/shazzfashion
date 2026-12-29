"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useLayoutEffect, useState } from "react"
import ProductReviewSection from "@/components/storefront/product-review-section"
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  X,
  Phone,
  MessageCircle,
} from "lucide-react"



export type ProductDetailsData = {
  id: string
  name: string
  slug: string
  sku: string | null
  description: string | null
  sizes: string[]
  colors: string[]
  age_groups: string[]
  price: number
  compare_at_price: number | null
  image_url: string | null
  gallery_urls: string[] | null
  category_id: string
  subcategory_id: string | null
  category_name?: string
  subcategory_name?: string | null

}

const PHONE_NUMBER = "01857337778"
const WHATSAPP_NUMBER = "8801857337778"















export default function ProductDetails({
  product,
}: {
  product: ProductDetailsData
}) {
  const router = useRouter()
  const images = [
    product.image_url,
    ...(product.gallery_urls ?? []),
  ].filter(
    (url, index, list): url is string =>
      Boolean(url) && list.indexOf(url) === index
  )

  const sizes = product.sizes ?? []
  const colors = product.colors ?? []
  const ageGroups = product.age_groups ?? []

  const [activeImage, setActiveImage] = useState(images[0] ?? null)
  const [quantity, setQuantity] = useState(1)
  const [zoomed, setZoomed] = useState(false)
  const [message, setMessage] = useState("")
  const [selectedSize, setSelectedSize] = useState("")
  const [selectedColor, setSelectedColor] = useState("")
  const [selectedAge, setSelectedAge] = useState("")
  const [ageOpen, setAgeOpen] = useState(false)
  // SHAZZ_PDP_DIRECT_PRODUCT_VIEW_V2
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  }, [product.id])
function addToCart(goToCheckout = false) {
    if (sizes.length > 0 && !selectedSize) {
      setMessage("Please select a size.")
      return
    }

    if (colors.length > 0 && !selectedColor) {
      setMessage("Please select a color.")
      return
    }

    if (!selectedAge || !ageGroups.includes(selectedAge)) {
      setMessage("Error: Please select an available age group for this product.")
      return
    }

    const item = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      quantity,
      image_url: product.image_url,
      size: selectedSize || null,
      color: selectedColor || null,
      age: selectedAge,
    }

    try {
      const existing = JSON.parse(
        localStorage.getItem("shazz-cart") ?? "[]"
      ) as Array<
        typeof item & {
          quantity: number
          size?: string | null
          color?: string | null
          age?: string | null
        }
      >

      const matches = (entry: (typeof existing)[number]) =>
        entry.id === item.id &&
        (entry.size ?? null) === item.size &&
        (entry.color ?? null) === item.color &&
        (entry.age ?? null) === item.age

      const found = existing.some(matches)

      const next = found
        ? existing.map((entry) =>
            matches(entry)
              ? {
                  ...entry,
                  quantity: Math.min(entry.quantity + quantity, 99),
                }
              : entry
          )
        : [...existing, item]

      localStorage.setItem("shazz-cart", JSON.stringify(next))
      window.dispatchEvent(new Event("shazz-cart-updated"))
      setMessage("Added to your shopping bag.")
      if (goToCheckout) router.push("/checkout")
    } catch {
      setMessage("Unable to update your shopping bag.")
    }
  }

  const discount =
    product.compare_at_price &&
    product.compare_at_price > product.price
      ? Math.round(
          (1 - product.price / product.compare_at_price) * 100
        )
      : null

  const whatsappText = [
    "Hello SHAZZ Fashion, I want to order:",
    `Product: ${product.name}`,
    `Product link: ${`/products/${product.slug}`}`,
    `Price: ৳${Number(product.price).toLocaleString("en-BD")}`,
    `Size: ${selectedSize || "Not selected"}`,
    `Color: ${selectedColor || "Not selected"}`,
    `Age: ${selectedAge || "Not selected"}`,
    `Quantity: ${quantity}`,
  ].join("\n")

  const whatsappUrl =
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`

  return (
    <main className="min-h-screen bg-white text-black">


      {/* SHAZZ_PDP_CONTEXT_BACK_BUTTON_V1 */}
      <div className="mx-auto max-w-[1440px] px-5 pt-4 sm:px-8 lg:px-12">
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-black/50 sm:text-xs">
          <Link href="/" className="transition hover:text-[#A8325A]">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/#catalogue" className="transition hover:text-[#A8325A]">{product.category_name ?? "Category"}</Link>
          {product.subcategory_name && <><span aria-hidden="true">/</span><span className="text-black/75">{product.subcategory_name}</span></>}
        </nav>
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else {
              router.push("/")
            }
          }}
          aria-label="Go back to previous page"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#A8325A] transition hover:text-black"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back
        </button>
      </div>
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1.08fr_0.92fr] lg:px-12 lg:py-12">
        <section aria-label="Product images">
          <div className="grid gap-3 sm:grid-cols-[86px_minmax(0,1fr)]">
            {images.length > 0 && (
              <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
                {images.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    aria-label={`Show product image ${index + 1}`}
                    className={`h-16 w-16 shrink-0 border-2 transition sm:h-[86px] sm:w-[86px] ${
                      activeImage === url
                        ? "border-[#A8325A]"
                        : "border-black/10 hover:border-black/30"
                    }`}
                  >
                    <img
                      src={url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => images.length > 0 && setZoomed(true)}
              aria-label="Zoom product image"
              className="order-1 flex aspect-[4/5] items-center justify-center overflow-hidden bg-[#fafafa] sm:order-2"
            >
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShoppingBag size={42} strokeWidth={1} />
              )}
            </button>
          </div>
        </section>

        <section>


          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
            {product.name}
          </h1>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl font-bold">
              ৳{Number(product.price).toLocaleString("en-BD")}
            </span>

            {product.compare_at_price != null &&
              product.compare_at_price > product.price && (
                <>
                  <span className="text-base text-black/45 line-through">
                    ৳{Number(product.compare_at_price).toLocaleString("en-BD")}
                  </span>
                  {discount !== null && (
                    <span className="text-sm font-bold text-[#A8325A]">
                      {discount}% OFF
                    </span>
                  )}
                </>
              )}
          </div>

          {product.sku && (
            <p className="mt-4 text-xs text-black/55">
              SKU: {product.sku}
            </p>
          )}



          {sizes.length > 0 && (
            <div className="mt-7">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em]">
                Select Size
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size)
                      setMessage("")
                    }}
                    aria-pressed={selectedSize === size}
                    className={`min-w-12 border px-4 py-3 text-sm font-semibold transition ${
                      selectedSize === size
                        ? "border-[#A8325A] bg-[#A8325A] text-white"
                        : "border-black/20 hover:border-[#A8325A] hover:text-[#A8325A]"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {colors.length > 0 && (
            <div className="mt-7">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em]">
                Select Color{selectedColor ? `: ${selectedColor}` : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColor(color)
                      setMessage("")
                    }}
                    aria-pressed={selectedColor === color}
                    className={`border px-4 py-3 text-sm font-semibold transition ${
                      selectedColor === color
                        ? "border-[#A8325A] bg-[#A8325A] text-white"
                        : "border-black/20 hover:border-[#A8325A] hover:text-[#A8325A]"
                    }`}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-7">
            <label
              htmlFor="product-age"
              className="mb-3 block text-xs font-bold uppercase tracking-[0.12em]"
            >
              Available Age Groups
            </label>
            <select
              id="product-age"
              value={selectedAge}
              onChange={(event) => {
                const value = event.target.value

                if (value && !ageGroups.includes(value)) {
                  setSelectedAge("")
                  setMessage("Error: This age group is not available for this product.")
                  return
                }

                setSelectedAge(value)
                setMessage("")
              }}
              className="hidden h-12 w-full max-w-xs border border-black/20 bg-white px-4 text-sm outline-none transition focus:border-[#A8325A] sm:block"
            >
              <option value="">
                {ageGroups.length > 0 ? "Choose age group" : "No age groups available"}
              </option>
              {ageGroups.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>

            <div className="relative w-full max-w-xs sm:hidden">
              <button
                type="button"
                aria-label="Choose age group"
                aria-haspopup="listbox"
                aria-expanded={ageOpen}
                disabled={ageGroups.length === 0}
                onClick={() => setAgeOpen((open) => !open)}
                className="flex h-12 w-full items-center justify-between border border-black/20 bg-white px-4 text-left text-sm outline-none focus:border-[#A8325A] disabled:bg-gray-100"
              >
                <span className="truncate">
                  {selectedAge || (ageGroups.length > 0 ? "Choose age group" : "No age groups available")}
                </span>
                <span aria-hidden="true" className="ml-3 shrink-0">⌄</span>
              </button>

              {ageOpen && (
                <div
                  role="listbox"
                  aria-label="Available age groups"
                  className="mt-1 max-h-[35vh] w-full overflow-y-auto overscroll-contain border border-gray-200 bg-white shadow-lg"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={!selectedAge}
                    onClick={() => {
                      setSelectedAge("")
                      setMessage("")
                      setAgeOpen(false)
                    }}
                    className="block min-h-11 w-full border-b border-gray-100 px-4 py-3 text-left text-sm"
                  >
                    Choose age group
                  </button>

                  {ageGroups.map((age) => (
                    <button
                      key={age}
                      type="button"
                      role="option"
                      aria-selected={selectedAge === age}
                      onClick={() => {
                        setSelectedAge(age)
                        setMessage("")
                        setAgeOpen(false)
                      }}
                      className="block min-h-11 w-full border-b border-gray-100 px-4 py-3 text-left text-sm last:border-b-0"
                    >
                      {age}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-7">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em]">
              Quantity
            </p>
            <div className="flex h-12 w-[150px] items-center border border-black/20">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() =>
                  setQuantity((value) => Math.max(1, value - 1))
                }
                className="flex h-full w-12 items-center justify-center hover:text-[#A8325A]"
              >
                <Minus size={16} />
              </button>
              <span className="flex-1 text-center text-sm font-bold">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQuantity((value) => Math.min(99, value + 1))
                }
                className="flex h-full w-12 items-center justify-center hover:text-[#A8325A]"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => addToCart()}
              className="flex min-h-14 items-center justify-center gap-2 border border-[#A8325A] px-3 text-xs font-bold uppercase tracking-wide text-[#A8325A] transition hover:bg-[#A8325A] hover:text-white"
            >
              <ShoppingBag size={17} />
              Add to Cart
            </button>

            <button
              type="button"
              onClick={() => addToCart(true)}
              className="flex min-h-14 items-center justify-center gap-2 bg-[#A8325A] px-3 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-[#872648]"
            >
              <ShoppingBag size={17} />
              Add to Order
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-12 items-center justify-center gap-2 border border-[#25D366] px-3 text-xs font-bold uppercase tracking-wide text-[#168b43] transition hover:bg-[#25D366] hover:text-white"
            >
              <MessageCircle size={17} />
              WhatsApp Order
            </a>

            <a
              href={`tel:${PHONE_NUMBER}`}
              className="flex min-h-12 items-center justify-center gap-2 border border-[#A8325A] px-3 text-xs font-bold uppercase tracking-wide text-[#A8325A] transition hover:bg-[#A8325A] hover:text-white"
            >
              <Phone size={17} />
              Call to Order
            </a>
          </div>

          {message && (
            <p
              role="alert"
              className={`mt-3 flex items-center gap-2 text-sm font-semibold ${
                message === "Added to your shopping bag."
                  ? "text-[#6b2d43]"
                  : "text-red-600"
              }`}
            >
              {message === "Added to your shopping bag." ? (
                <Check size={16} />
              ) : (
                <X size={16} />
              )}
              {message}
            </p>
          )}
          <div className="mt-8 border-t border-black/10 pt-6">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.12em]">
              Product Description
            </h2>
            <p className="whitespace-pre-line text-sm font-bold leading-7 text-black">
              {product.description || "Product details coming soon."}
            </p>
          </div>
        </section>
      </div>

      <ProductReviewSection
        productId={product.id}
        productName={product.name}
      />





      {zoomed && activeImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setZoomed(false)
          }
        >
          <button
            type="button"
            aria-label="Close zoom"
            onClick={() => setZoomed(false)}
            className="absolute right-5 top-5 text-white"
          >
            <X size={28} />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            className="max-h-[92vh] max-w-[92vw] object-contain"
          />
        </div>
      )}
    </main>
  )
}
