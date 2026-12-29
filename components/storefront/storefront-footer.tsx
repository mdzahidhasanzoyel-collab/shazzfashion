"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  DEFAULT_FOOTER_CONTENT,
  type FooterContent,
} from "@/lib/footer-settings"

type FooterPaymentMethod = {
  id: string
  category: "mobile_banking" | "cards" | "banking"
  provider: string
  logo_url: string | null
  sort_order: number
}

const footerLinkClass =
  "relative inline-block transition-colors duration-300 hover:text-[#FF4F9A] hover:underline hover:underline-offset-4"

export default function StorefrontFooter() {
  const [content, setContent] = useState<FooterContent>(DEFAULT_FOOTER_CONTENT)
  const [paymentMethods, setPaymentMethods] = useState<FooterPaymentMethod[]>([])
  const [openMobileSectionId, setOpenMobileSectionId] = useState<string | null>(null)
  const [openMobileItemKey, setOpenMobileItemKey] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    fetch("/api/footer-settings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json()

        if (!response.ok || !result.success || !result.content) {
          throw new Error("Footer data could not be loaded.")
        }

        return result
      })
      .then((result) => {
        if (!cancelled) {
          setContent(result.content as FooterContent)
          setPaymentMethods(result.payment_methods ?? [])
        }
      })
      .catch((error) => {
        console.error("Footer combined data load failed:", error)
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (!content) return null

  const copyright = content.copyright.replace(
    "{year}",
    String(new Date().getFullYear())
  )

  return (
    <footer
      className="shazz-mobile-footer bg-white"
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      <svg
        aria-hidden="true"
        className="hidden h-3 w-full sm:block"
        viewBox="0 0 1440 14"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 7 C60 -2, 120 -2, 180 7 S300 16, 360 7 S480 -2, 540 7 S660 16, 720 7 S840 -2, 900 7 S1020 16, 1080 7 S1200 -2, 1260 7 S1380 16, 1440 7"
          stroke="#873B5A"
          strokeWidth="2"
        />
      </svg>
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-x-6 gap-y-2 bg-[#fcfafb] px-4 pt-5 pb-4 sm:grid-cols-2 sm:gap-y-3 sm:bg-white sm:px-8 sm:pt-3 sm:pb-1 md:grid-cols-5 lg:px-12">

        <div className="col-span-1 sm:col-span-2 md:col-span-1">
          <Link href="/" aria-label="SHAZZ Fashion home">
            <Image
              src="/shazz-logo.jpg"
              alt="SHAZZ"
              width={600}
              height={225}
              quality={75}
              className="h-7 w-20 object-contain object-left sm:h-[100px] sm:w-[260px] sm:-ml-2 sm:-mt-2"
            />
          </Link>

          <p className="shazz-footer-brand mt-1 text-xs font-bold tracking-[0.12em] text-black sm:text-base sm:font-extrabold">
            {content.brand.name}
          </p>

          <p className="shazz-footer-tagline mt-1 max-w-[22rem] text-[10px] font-medium leading-4 text-black sm:mt-2 sm:whitespace-nowrap sm:text-xs sm:font-bold sm:leading-6">
            All types of clothing · Wholesale & Retail
          </p>
        </div>

        {content.sections.map((section) => (
          <div key={section.id} className="min-w-0">
            <h2 className="mb-3 hidden text-sm font-extrabold uppercase tracking-[0.12em] text-black sm:block">
              {section.title}
            </h2>

            <button
              type="button"
              aria-expanded={openMobileSectionId === section.id}
              onClick={() => {
                setOpenMobileSectionId((current) =>
                  current === section.id ? null : section.id
                )
                setOpenMobileItemKey(null)
              }}
              className="shazz-footer-accordion flex w-full items-center justify-between gap-2 border-b border-[#873B5A]/25 py-2 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-black sm:hidden"
            >
              <span>{section.title}</span>
              <span aria-hidden="true" className="text-base text-[#873B5A]">
                {openMobileSectionId === section.id ? "−" : "+"}
              </span>
            </button>

            <ul className="hidden space-y-2 text-sm font-semibold text-black sm:block">
              {section.items.map((item) => (
                <li key={item.id}>
                  {item.action === "account" || item.action === "bag" ? (
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent("shazz-open-panel", {
                            detail: item.action,
                          })
                        )
                      }
                      className={footerLinkClass}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link
                      href={`/footer/${encodeURIComponent(section.id)}/${encodeURIComponent(item.id)}`}
                      className={footerLinkClass}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            {openMobileSectionId === section.id && (
              <div className="mt-2 space-y-2 pl-2 sm:hidden">
                {section.items.map((item) => {
                  const itemKey = `${section.id}:${item.id}`

                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        aria-expanded={openMobileItemKey === itemKey}
                        onClick={() =>
                          setOpenMobileItemKey((current) =>
                            current === itemKey ? null : itemKey
                          )
                        }
                        className="shazz-footer-item flex w-full items-center justify-between gap-2 py-1.5 text-left text-[11px] font-medium text-black"
                      >
                        <span>{item.label}</span>
                        <span aria-hidden="true" className="text-sm text-[#873B5A]">
                          {openMobileItemKey === itemKey ? "−" : "+"}
                        </span>
                      </button>

                      {openMobileItemKey === itemKey && (
                        <div className="shazz-footer-item-content pb-2 pr-2 text-[11px] leading-5 text-gray-700">
                          <p className="whitespace-pre-wrap break-words">
                            {item.content?.trim() || "Information will be updated soon."}
                          </p>

                          {item.href && (
                            <Link
                              href={item.href}
                              className="mt-2 inline-block font-semibold text-[#873B5A] underline underline-offset-2"
                            >
                              Visit Related Link
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}

        <div className="col-span-1 flex justify-start sm:col-span-2 md:col-span-5 md:justify-end">
          <section
            aria-label="Accepted payment methods"
            className="w-full overflow-x-auto md:max-w-[760px] md:-mt-2"
          >
            <div className="flex min-w-max items-center justify-start gap-x-3 whitespace-nowrap md:justify-end">
              {paymentMethods.some((method) => method.category === "mobile_banking") && (
                <>
                  <span className="shazz-footer-payment-title text-[9px] font-bold uppercase tracking-[0.13em] text-[#000000]">
                    Mobile Banking
                  </span>
                  {paymentMethods
                    .filter((method) => method.category === "mobile_banking")
                    .map((method) => (
                      <div
                        key={method.id}
                        className="shazz-footer-payment flex h-8 items-center gap-2 rounded-md border border-gray-200 bg-white px-2"
                        title={method.provider}
                      >
                        {method.logo_url ? (
                          <img
                            src={method.logo_url}
                            alt={`${method.provider} logo`}
                            className="h-6 w-auto max-w-[64px] object-contain"
                          />
                        ) : (
                          <span className="text-xs font-bold text-gray-700">
                            {method.provider}
                          </span>
                        )}
                      </div>
                    ))}
                </>
              )}

              {paymentMethods.some(
                (method) => method.category === "cards" || method.category === "banking"
              ) && (
                <>
                  <span className="shazz-footer-payment-title text-xs font-extrabold uppercase tracking-wider text-[#000000]">
                    Cards &amp; Banking
                  </span>
                  {paymentMethods
                    .filter(
                      (method) =>
                        method.category === "cards" || method.category === "banking"
                    )
                    .map((method) => (
                      <div
                        key={method.id}
                        className="shazz-footer-payment flex h-8 items-center gap-2 rounded-md border border-gray-200 bg-white px-2"
                        title={method.provider}
                      >
                        {method.logo_url ? (
                          <img
                            src={method.logo_url}
                            alt={`${method.provider} logo`}
                            className="h-6 w-auto max-w-[64px] object-contain"
                          />
                        ) : (
                          <span className="text-xs font-bold text-gray-700">
                            {method.provider}
                          </span>
                        )}
                      </div>
                    ))}
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="shazz-footer-bottom flex w-full flex-col items-center justify-center gap-1 bg-[#873B5A] px-3 py-3 text-center text-[10px] font-semibold text-white sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-1 sm:px-5 sm:py-2 sm:text-sm">
        <span className="w-full min-w-0 sm:w-auto">{copyright}</span>
        <a
          href="/orvanta-technologies-preview.html#services"
          target="_blank"
          rel="noopener noreferrer"
          className="shazz-orvanta-credit ml-0 shrink-0 text-white transition-colors duration-200 hover:text-[#FFB6D5] sm:ml-auto"
        >
          Deployed by Orvanta Technologies
        </a>
      </div>
    </footer>
  )
}
