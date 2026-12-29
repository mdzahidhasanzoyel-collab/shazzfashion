
"use client"

import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import StorefrontHeader from "@/components/storefront/storefront-header"
import StorefrontFooter from "@/components/storefront/storefront-footer"

const MOBILE_VIEWPORT_QUERY = "(max-width: 1023px)"

function subscribeToMobileViewport(onChange: () => void) {
  const mediaQuery = window.matchMedia(MOBILE_VIEWPORT_QUERY)
  mediaQuery.addEventListener("change", onChange)
  return () => mediaQuery.removeEventListener("change", onChange)
}

function getMobileViewportSnapshot() {
  return window.matchMedia(MOBILE_VIEWPORT_QUERY).matches
}

function getServerViewportSnapshot() {
  return false
}

type MobileHelpStyle = CSSProperties

type MobileHelpDrag = {
  pointerId: number
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  bounds: { left: number; right: number; top: number; bottom: number }
  moved: boolean
}

function CartFloatingButton({
  mobileMenuOpen,
}: {
  mobileMenuOpen: boolean
}) {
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

  return (
    <>
      <a
        href="/cart"
        aria-label={`Shopping cart, ${cartCount} items`}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+7.5rem)] right-3 z-[100] hidden h-14 w-14 items-center justify-center rounded-full bg-[#E83E8C] text-white shadow-xl transition hover:scale-105 hover:bg-[#d92f7d] focus:outline-none focus:ring-4 focus:ring-pink-200 lg:flex lg:bottom-[9.5rem] lg:right-5"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>

        {cartCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold leading-none text-[#E83E8C] ring-2 ring-[#E83E8C]">
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </a>

      {mobileMenuOpen && (
        <a
          href="/cart"
          aria-label={`Shopping cart, ${cartCount} items`}
          className="fixed top-[calc(50%+1.875rem)] right-3 z-[120] flex h-11 w-11 items-center justify-center rounded-full bg-[#E83E8C] text-white shadow-lg ring-2 ring-white transition-all duration-300 animate-in zoom-in lg:hidden"
          
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          {cartCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-extrabold text-[#E83E8C]">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          )}
        </a>
      )}
    </>
  )
}

function InstantAssistantFloatingButton({
  mobileMenuOpen,
}: {
  mobileMenuOpen: boolean
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [question, setQuestion] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [messages, setMessages] = useState<
    { role: "assistant" | "customer"; text: string }[]
  >([
    {
      role: "assistant",
      text: "আসসালামু আলাইকুম! Welcome to SHAZZ Fashion. আমি কীভাবে আপনাকে সাহায্য করতে পারি?",
    },
  ])

  const faqs = [
    { question: "পণ্যের দাম ও বিস্তারিত জানতে চাই", answer: "পছন্দের পণ্যের Details পেজে দাম, ছবি ও বিস্তারিত দেখতে পারবেন।" },
    { question: "সাইজ ও কালার সম্পর্কে জানতে চাই", answer: "পণ্যের Details পেজে উপলব্ধ Size ও Color নির্বাচন করতে পারবেন।" },
    { question: "অর্ডার কীভাবে করব?", answer: "পণ্য Cart-এ যোগ করে Checkout পেজে নাম, ফোন ও ঠিকানা দিয়ে অর্ডার সম্পন্ন করুন।" },
    { question: "আমার অর্ডারের অবস্থা জানতে চাই", answer: "আপনার Order Number দিয়ে অর্ডারের অবস্থা যাচাই করতে পারবেন। প্রয়োজনে WhatsApp Support-এ যোগাযোগ করুন।" },
    { question: "ডেলিভারি চার্জ ও সময় জানতে চাই", answer: "ডেলিভারি চার্জ ও সময় আপনার এলাকার ওপর নির্ভর করে। Checkout পেজে চার্জ দেখতে পারবেন।" },
    { question: "রিটার্ন বা এক্সচেঞ্জ সম্পর্কে জানতে চাই", answer: "রিটার্ন বা এক্সচেঞ্জের নিয়ম জানতে Customer Support-এর সঙ্গে যোগাযোগ করুন।" },
    { question: "Wholesale / Bulk Order সম্পর্কে জানতে চাই", answer: "Wholesale বা Bulk Order-এর জন্য WhatsApp Support-এ যোগাযোগ করুন।" },
  ]

  const askQuestion = async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed || isSending) return

    setQuestion("")
    setIsSending(true)

    const history = [
      ...messages.slice(-12).map((message) => ({
        role: message.role === "customer" ? "user" : "assistant",
        content: message.text,
      })),
      { role: "user", content: trimmed },
    ]

    setMessages((current) => [
      ...current,
      { role: "customer", text: trimmed },
    ])

    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ messages: history }),
      })

      const data = await response.json()

      if (!response.ok || typeof data.answer !== "string") {
        throw new Error("Assistant request failed")
      }

      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.answer },
      ])
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: "দুঃখিত, এই মুহূর্তে উত্তর দেওয়া যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন অথবা WhatsApp Support-এ যোগাযোগ করুন।",
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] right-3 z-[101] sm:right-4 lg:bottom-[5.5rem] lg:right-5">
      {isOpen && (
        <div
          role="dialog"
          aria-label="SHAZZ AI Instant Assistant"
          className="absolute bottom-[3rem] right-0 flex max-h-[min(70vh,36rem)] w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl lg:bottom-[4.5rem]"
        >
          <div className="flex items-center justify-between bg-[#E83E8C] px-4 py-4 text-white">
            <div>
              <p className="text-sm font-bold">SHAZZ AI Assistant</p>
              <p className="text-xs text-white/85">Instant Customer Support</p>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant" className="flex h-8 w-8 items-center justify-center rounded-full text-xl hover:bg-white/15">×</button>
          </div>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`max-w-[90%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm leading-6 ${
                  message.role === "customer"
                    ? "ml-auto bg-[#E83E8C] text-white"
                    : "mr-auto bg-gray-100 text-gray-800"
                }`}
              >
                {message.text}
              </div>
            ))}

            <p className="pt-1 text-xs font-semibold text-gray-500">আপনার প্রয়োজনীয় বিষয়টি বেছে নিন:</p>
            {faqs.map((item) => (
              <button
                key={item.question}
                type="button"
                onClick={() => askQuestion(item.question)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-left text-xs text-gray-700 hover:border-[#E83E8C] hover:bg-pink-50"
              >
                <span>{item.question}</span>
                <span className="text-[#E83E8C]">›</span>
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (question.trim()) askQuestion(question.trim())
            }}
            className="flex items-center gap-2 border-t border-gray-200 p-3"
          >
            <input
              value={question}
              disabled={isSending}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="আপনার প্রশ্ন লিখুন..."
              aria-label="Write your question"
              className="min-w-0 flex-1 rounded-full border border-gray-200 px-3 py-2 text-sm text-gray-800 outline-none focus:border-[#E83E8C]"
            />
            <button type="submit" disabled={isSending} aria-label="Send question" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E83E8C] text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m22 2-7 20-4-9-9-4Z" />
                <path d="M22 2 11 13" />
              </svg>
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? "Close Instant Assistant" : "Open Instant Assistant"}
        aria-expanded={isOpen}
        className="ml-auto hidden h-14 w-14 items-center justify-center rounded-full bg-[#E83E8C] text-white shadow-xl transition hover:scale-105 hover:bg-[#d92f7d] focus:outline-none focus:ring-4 focus:ring-pink-200 lg:flex"
      >
        {isOpen ? (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
            <path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" />
          </svg>
        )}
      </button>

      {mobileMenuOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Instant Assistant"
          className="fixed top-[calc(50%-1.375rem)] right-3 z-[120] flex h-11 w-11 items-center justify-center rounded-full bg-[#E83E8C] text-white shadow-lg ring-2 ring-white transition-all duration-300 animate-in zoom-in lg:hidden"
          
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
            <path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" />
          </svg>
        </button>
      )}
    </div>
  )
}

function WhatsAppFloatingButton({
  mobileMenuOpen,
}: {
  mobileMenuOpen: boolean
}) {
  const [isOpen, setIsOpen] = useState(false)

  const whatsappUrl =
    "https://wa.me/8801857337778?text=Hello%20SHAZZ%20Fashion%2C%20I%20need%20assistance."

  return (
    <>
      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] right-3 z-[100] sm:right-4 lg:bottom-5 lg:right-5">
        {isOpen && (
          <div
            role="dialog"
            aria-label="WhatsApp contact"
            className="mb-4 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
          >
            <div className="bg-[#075E54] px-5 py-4 text-white">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-base font-bold">SHAZZ Fashion</p>
                  <p className="mt-1 text-xs text-white/85">WhatsApp Customer Support</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close WhatsApp popup"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-white hover:bg-white/15"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-4">
              <p className="text-sm leading-6 text-gray-700">
                Hello! Need help with an order or product? Chat with us on WhatsApp.
              </p>

              <p className="mt-3 text-sm font-semibold text-gray-900">
                +880 1857-337778
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1ebe5d]"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.149-.272-.347-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c-.002-5.45 4.437-9.884 9.893-9.884 2.64.001 5.122 1.03 6.986 2.896a9.825 9.825 0 012.892 6.99c-.002 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                Continue to WhatsApp
              </a>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          aria-label={isOpen ? "Close WhatsApp contact" : "Open WhatsApp contact"}
          aria-expanded={isOpen}
          className="ml-auto hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105 hover:bg-[#1ebe5d] focus:outline-none focus:ring-4 focus:ring-green-200 lg:flex"
        >
          {isOpen ? (
            <svg viewBox="0 0 24 24" className="h-7 w-7 fill-current" aria-hidden="true">
              <path d="M18.3 5.71 12 12l6.3 6.29-1.42 1.42L10.59 13.4 4.3 19.71l-1.42-1.42L9.17 12 2.88 5.71 4.3 4.29l6.29 6.3 6.29-6.3z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-8 w-8 fill-current" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.149-.272-.347-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c-.002-5.45 4.437-9.884 9.893-9.884 2.64.001 5.122 1.03 6.986 2.896a9.825 9.825 0 012.892 6.99c-.002 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open WhatsApp contact"
          className="fixed top-[calc(50%-4.5rem)] right-3 z-[120] flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg ring-2 ring-white transition-all duration-300 animate-in zoom-in lg:hidden"
          
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.198.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.496.099-.198.05-.372-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479s1.065 2.875 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.711.226 1.358.194 1.87.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.149-.272-.347-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c-.002-5.45 4.437-9.884 9.893-9.884 2.64.001 5.122 1.03 6.986 2.896a9.825 9.825 0 012.892 6.99c-.002 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.946L.057 24l6.304-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
        </button>
      )}
    </>
  )
}

export default function StorefrontShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isMobileViewport = useSyncExternalStore(
    subscribeToMobileViewport,
    getMobileViewportSnapshot,
    getServerViewportSnapshot
  )
  const [mobileHelpOpen, setMobileHelpOpen] = useState(false)
  const [mobileFooterExpanded, setMobileFooterExpanded] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)

  useEffect(() => {
    let finished = false
    let fallbackTimer: number | undefined
    let readyTimer: number | undefined

    const finishLoading = () => {
      if (finished) return
      finished = true
      setPageLoading(false)
    }

    fallbackTimer = window.setTimeout(finishLoading, 10000)

    if (document.readyState === "complete") {
      readyTimer = window.setTimeout(finishLoading, 320)
    } else {
      window.addEventListener("load", finishLoading, { once: true })
    }

    return () => {
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer)
      if (readyTimer !== undefined) window.clearTimeout(readyTimer)
      window.removeEventListener("load", finishLoading)
    }
  }, [pathname])
  const [mobileHelpOffset, setMobileHelpOffset] = useState({ x: 0, y: 0 })
  const [mobileHelpDragging, setMobileHelpDragging] = useState(false)
  const dragRef = useRef<MobileHelpDrag | null>(null)
  const suppressHelpClickRef = useRef(false)
  const mobileHelpStyle: MobileHelpStyle = {
    left: "calc(50% - 22px)",
    top: "calc(50% - 22px)",
    right: "auto",
    bottom: "auto",
    transform: `translate3d(${mobileHelpOffset.x}px, ${mobileHelpOffset.y}px, 0)`,
    transitionProperty: mobileHelpDragging ? "none" : undefined,
  }

  function handleMobileHelpPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return

    const rect = event.currentTarget.getBoundingClientRect()
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: mobileHelpOffset.x,
      offsetY: mobileHelpOffset.y,
      bounds: {
        left: rect.left - 92,
        right: rect.right + 4,
        top: rect.top - 64,
        bottom: rect.bottom,
      },
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handleMobileHelpPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY

    if (!drag.moved && Math.hypot(deltaX, deltaY) > 6) {
      drag.moved = true
      setMobileHelpDragging(true)
    }
    if (!drag.moved) return

    event.preventDefault()
    const minX = 8 - drag.bounds.left
    const maxX = window.innerWidth - 8 - drag.bounds.right
    const minY = 8 - drag.bounds.top
    const maxY = window.innerHeight - 8 - drag.bounds.bottom
    const clampedX = Math.min(maxX, Math.max(minX, deltaX))
    const clampedY = Math.min(maxY, Math.max(minY, deltaY))

    setMobileHelpOffset({
      x: drag.offsetX + clampedX,
      y: drag.offsetY + clampedY,
    })
  }

  function finishMobileHelpDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return

    if (drag.moved) {
      suppressHelpClickRef.current = true
      window.setTimeout(() => {
        suppressHelpClickRef.current = false
      }, 0)
    }

    dragRef.current = null
    setMobileHelpDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return children

  return (
    <>
      <StorefrontHeader />
      {children}
      {pageLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading SHAZZ Fashion"
          className="shazz-global-loading fixed inset-0 z-[250] flex items-center justify-center bg-white lg:hidden"
        >
          <div className="flex flex-col items-center gap-3">
            <img
              src="/shazz-logo.jpg"
              alt="SHAZZ Fashion"
              className="shazz-loading-logo h-16 w-28 object-contain"
              onError={(event) => {
                event.currentTarget.style.display = "none"
                const fallback = event.currentTarget.nextElementSibling
                if (fallback instanceof HTMLElement) fallback.removeAttribute("hidden")
              }}
            />
            <span hidden className="font-[var(--font-montserrat)] text-sm font-bold tracking-[0.2em] text-[#873B5A]">SHAZZ FASHION</span>
            <span className="sr-only">Loading store</span>
          </div>
        </div>
      )}
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+4rem)] lg:hidden">
        <button
          type="button"
          aria-expanded={mobileFooterExpanded}
          aria-controls="storefront-footer-content"
          onClick={() => setMobileFooterExpanded((expanded) => !expanded)}
          className="inline-flex min-h-11 min-w-[8.5rem] items-center justify-between gap-3 rounded-xl border border-[#873B5A]/20 bg-white px-4 py-2 text-sm font-semibold text-[#873B5A] shadow-sm transition-colors hover:bg-[#873B5A]/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#873B5A] active:scale-[0.98]"
        >
          <span>{mobileFooterExpanded ? "Hide Footer" : "Show Footer"}</span>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {mobileFooterExpanded ? (
              <path d="m6 15 6-6 6 6" />
            ) : (
              <path d="m6 9 6 6 6-6" />
            )}
          </svg>
        </button>
      </div>
      <div
        id="storefront-footer-content"
        aria-hidden={isMobileViewport && !mobileFooterExpanded}
        inert={isMobileViewport && !mobileFooterExpanded}
        className={`grid overflow-hidden transition-[grid-template-rows] duration-300 ease-in-out motion-reduce:transition-none lg:grid-rows-[1fr] ${
          mobileFooterExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden lg:overflow-visible">
          <StorefrontFooter />
        </div>
      </div>

      <CartFloatingButton mobileMenuOpen={mobileHelpOpen} />
      <InstantAssistantFloatingButton mobileMenuOpen={mobileHelpOpen} />
      <WhatsAppFloatingButton mobileMenuOpen={mobileHelpOpen} />

      <button
        type="button"
        onClick={(event) => {
          if (suppressHelpClickRef.current) {
            event.preventDefault()
            return
          }
          setMobileHelpOpen((current) => !current)
        }}
        onPointerDown={handleMobileHelpPointerDown}
        onPointerMove={handleMobileHelpPointerMove}
        onPointerUp={finishMobileHelpDrag}
        onPointerCancel={finishMobileHelpDrag}
        onLostPointerCapture={finishMobileHelpDrag}
        aria-label={mobileHelpOpen ? "Close help menu" : "Open help menu"}
        aria-expanded={mobileHelpOpen}
        className="fixed left-1/2 top-1/2 z-[130] flex h-11 w-11 touch-none select-none items-center justify-center rounded-full border-2 border-white bg-[#E83E8C] text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-pink-300 lg:hidden"
        style={mobileHelpStyle}
      >
        {mobileHelpOpen ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.6 9a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 3.5" />
            <path d="M12 17h.01" />
          </svg>
        )}
      </button>
    </>
  )
}
