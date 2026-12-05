"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Image,
  CreditCard,
  Truck,
  MessageSquare,
  FileText,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"
import LogoutButton from "./logout-button"

const navigation = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Homepage & Banners", href: "/admin/content", icon: Image },
  { label: "Payment Settings", href: "/admin/payment-settings", icon: CreditCard },
  { label: "Delivery Settings", href: "/admin/delivery-settings", icon: Truck },
  { label: "SMS Settings", href: "/admin/sms-settings", icon: MessageSquare },
  { label: "Footer Settings", href: "/admin/footer-settings", icon: FileText },
  { label: "Customer Reviews", href: "/admin/reviews", icon: MessageSquareQuote },
]

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const [expanded, setExpanded] = useState(false)

  if (pathname === "/admin/login") {
    return <>{children}</>
  }

  const sidebarWidth = expanded ? "248px" : "72px"

  return (
    <div className="min-h-screen bg-[#f8f7f8]">
      <aside
        className="fixed inset-y-0 left-0 z-40 flex flex-col border-r border-gray-200 bg-white"
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        style={{ width: sidebarWidth }}
      >
        <div className={`flex h-20 shrink-0 items-center border-b border-gray-100 ${expanded ? "justify-between px-4" : "justify-center"}`}>
          {expanded && (
            <div className="min-w-0">
              <p className="text-sm font-extrabold tracking-[0.16em]">SHAZZ</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#873b5a]">
                Admin Console
              </p>
            </div>
          )}
          {!expanded && (
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#873b5a] text-lg font-bold text-white">
              S
            </span>
          )}
          {expanded && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-[#faf5f7] hover:text-[#873b5a]"
            >
              <PanelLeftClose size={19} />
            </button>
          )}
        </div>

        {!expanded && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto mt-3 flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 hover:bg-[#faf5f7] hover:text-[#873b5a]"
          >
            <PanelLeftOpen size={19} />
          </button>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
          {navigation.map((item) => {
            const Icon = item.icon
            const active = item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`)

            return (
              <Link
                key={item.href}
                href={item.href}
                title={!expanded ? item.label : undefined}
                aria-label={item.label}
                className={`flex min-h-11 items-center rounded-lg text-sm font-semibold transition ${
                  expanded ? "gap-3 px-3" : "justify-center px-0"
                } ${
                  active
                    ? "bg-[#873b5a] text-white"
                    : "text-gray-600 hover:bg-[#faf5f7] hover:text-[#873b5a]"
                }`}
              >
                <Icon size={19} className="shrink-0" />
                {expanded && <span className="truncate">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-gray-100 p-2">
          <div className={expanded ? "" : "[&_button]:justify-center [&_button]:px-0 [&_button]:text-[0px]"}>
            <LogoutButton />
          </div>
        </div>
      </aside>

      <main
        className="min-h-screen transition-[margin] duration-200"
        style={{ marginLeft: sidebarWidth }}
      >
        {children}
      </main>
    </div>
  )
}