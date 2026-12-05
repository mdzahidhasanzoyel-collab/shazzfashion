export type ShazzCartItem = {
  id: string | number
  name: string
  slug: string
  price: number
  quantity: number
  image_url?: string | null
  size?: string | null
  color?: string | null
}

export const CART_STORAGE_KEY = "shazz-cart"
export const CART_UPDATED_EVENT = "shazz-cart-updated"

export function readCart(): ShazzCartItem[] {
  if (typeof window === "undefined") return []

  try {
    const parsed = JSON.parse(
      window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]"
    )

    if (!Array.isArray(parsed)) return []

    return parsed.filter(
      (item): item is ShazzCartItem =>
        item !== null &&
        typeof item === "object" &&
        item.id !== undefined &&
        typeof item.name === "string" &&
        typeof item.slug === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number.isFinite(Number(item.quantity)) &&
        Number(item.quantity) > 0
    ).map((item) => ({
      ...item,
      price: Number(item.price),
      quantity: Math.min(99, Math.max(1, Math.floor(Number(item.quantity)))),
    }))
  } catch {
    return []
  }
}

export function saveCart(items: ShazzCartItem[]) {
  if (typeof window === "undefined") return

  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  window.dispatchEvent(new Event(CART_UPDATED_EVENT))
}

export function getCartCount(items: ShazzCartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0)
}

export function getCartSubtotal(items: ShazzCartItem[]) {
  return items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )
}

export function formatPrice(amount: number) {
  return `৳${amount.toLocaleString("en-BD")}`
}
