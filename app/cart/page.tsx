"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react"

type CartItem = {
  id: string | number
  name: string
  slug: string
  price: number
  quantity: number
  image_url?: string | null
  size?: string | null
  color?: string | null
}

function readCart(): CartItem[] {
  try {
    const data = JSON.parse(localStorage.getItem("shazz-cart") ?? "[]")
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem("shazz-cart", JSON.stringify(items))
  window.dispatchEvent(new Event("shazz-cart-updated"))
}

function money(value: number) {
  return `৳${value.toLocaleString("en-BD")}`
}

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([])

  useEffect(() => {
    const refresh = () => setItems(readCart())
    refresh()
    window.addEventListener("shazz-cart-updated", refresh)
    window.addEventListener("storage", refresh)
    return () => {
      window.removeEventListener("shazz-cart-updated", refresh)
      window.removeEventListener("storage", refresh)
    }
  }, [])

  function updateQuantity(index: number, change: number) {
    const next = [...items]
    next[index] = {
      ...next[index],
      quantity: Math.min(99, Math.max(1, next[index].quantity + change)),
    }
    saveCart(next)
    setItems(next)
  }

  function removeItem(index: number) {
    const next = items.filter((_, i) => i !== index)
    saveCart(next)
    setItems(next)
  }

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  )

  return (
    <main className="min-h-[65vh] bg-white px-4 py-10 text-[#242124] sm:px-6 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-9 border-b border-[#873B5A]/20 pb-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.25em] text-[#873B5A]">SHAZZ</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">Shopping Cart</h1>
          <p className="mt-2 text-sm text-gray-500">Review your selected items before checkout.</p>
        </div>

        {!items.length ? (
          <div className="flex flex-col items-center py-20 text-center">
            <ShoppingBag size={42} className="mb-5 text-[#873B5A]" />
            <h2 className="text-xl font-semibold">Your shopping bag is empty</h2>
            <p className="mt-2 text-sm text-gray-500">Discover your next favourite look.</p>
            <Link href="/" className="mt-7 bg-[#873B5A] px-8 py-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-black">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_350px]">
            <section className="divide-y divide-gray-200">
              {items.map((item, index) => (
                <article key={`${item.id}-${item.size ?? ""}-${item.color ?? ""}-${index}`} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[110px_minmax(0,1fr)_120px_32px] sm:items-center">
                  <Link href={`/products/${item.slug}`} className="aspect-[3/4] overflow-hidden bg-[#f7f4f5]">
                    {item.image_url ? <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs text-gray-400">SHAZZ</span>}
                  </Link>

                  <div className="min-w-0">
                    <Link href={`/products/${item.slug}`} className="text-sm font-semibold hover:text-[#873B5A]">{item.name}</Link>
                    <p className="mt-2 text-sm font-semibold text-[#873B5A]">{money(Number(item.price))}</p>
                    {item.size && <p className="mt-1 text-xs text-gray-500">Size: {item.size}</p>}
                    {item.color && <p className="mt-1 text-xs text-gray-500">Color: {item.color}</p>}

                    <div className="mt-4 flex h-9 w-fit items-center border border-gray-200">
                      <button type="button" aria-label="Decrease quantity" onClick={() => updateQuantity(index, -1)} className="px-2"><Minus size={14} /></button>
                      <span className="min-w-8 text-center text-xs font-semibold">{item.quantity}</span>
                      <button type="button" aria-label="Increase quantity" onClick={() => updateQuantity(index, 1)} className="px-2"><Plus size={14} /></button>
                    </div>

                    <button type="button" onClick={() => removeItem(index)} className="mt-2 text-xs text-gray-400 underline hover:text-red-600 sm:hidden">Remove</button>
                  </div>

                  <span className="hidden text-right text-sm font-semibold sm:block">{money(Number(item.price) * item.quantity)}</span>
                  <button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeItem(index)} className="hidden text-gray-400 hover:text-red-600 sm:block"><Trash2 size={17} /></button>
                </article>
              ))}
              <Link href="/" className="mt-6 inline-flex text-xs font-bold uppercase tracking-wider text-[#873B5A] hover:text-black">← Continue Shopping</Link>
            </section>

            <aside className="h-fit border border-[#873B5A]/20 p-6 sm:p-7">
              <h2 className="text-lg font-semibold">Order Summary</h2>
              <div className="mt-6 flex justify-between border-b border-gray-200 pb-4 text-sm">
                <span className="text-gray-500">Subtotal</span><strong>{money(subtotal)}</strong>
              </div>
              <div className="flex justify-between border-b border-gray-200 py-4 text-sm">
                <span className="text-gray-500">Delivery</span><span className="text-xs text-gray-500">To be confirmed</span>
              </div>
              <div className="flex justify-between py-5">
                <strong>Estimated Total</strong><strong className="text-lg text-[#873B5A]">{money(subtotal)}</strong>
              </div>
              <p className="mb-5 text-xs leading-5 text-gray-500">Delivery charge will be confirmed by our team.</p>
              <Link href="/checkout" className="flex min-h-12 items-center justify-center bg-[#873B5A] px-5 text-sm font-bold uppercase tracking-wider text-white hover:bg-black">Proceed to Checkout</Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}