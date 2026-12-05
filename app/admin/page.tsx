import Link from "next/link"
import { redirect } from "next/navigation"
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Boxes,
  FolderTree,
  FileText,
  Image,
  LayoutDashboard,
  MessageSquareQuote,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect("/admin/login")
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (adminError || !admin || admin.role !== "admin") {
    redirect("/admin/login")
  }

  const [categoriesResult, productsResult] = await Promise.all([
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("products").select("id", { count: "exact", head: true }),
  ])

  const stats = [
    {
      label: "Total Categories",
      value: categoriesResult.count ?? 0,
      icon: FolderTree,
      note: "Store categories",
    },
    {
      label: "Total Products",
      value: productsResult.count ?? 0,
      icon: Package,
      note: "Store catalogue",
    },
    {
      label: "Admin Access",
      value: "Active",
      icon: Activity,
      note: "Your account is verified",
    },
  ]

  return (
    <div className="min-h-screen bg-[#f8f7f8] text-gray-900">
      <div>
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-gray-100 bg-white/95 px-5 backdrop-blur md:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#873b5a]">
              SHAZZ FASHION
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight">
              Store Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-green-50 px-3 py-1.5 text-xs font-bold text-green-700 sm:inline-flex">
              Admin verified
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#873b5a] text-sm font-bold text-white">
              {user.email?.charAt(0).toUpperCase() || "A"}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1800px] p-5 md:p-8">
          <section className="mb-8 rounded-2xl bg-gradient-to-r from-[#873b5a] to-[#a65372] p-6 text-white md:p-8">
            <p className="text-sm font-medium text-white/75">WELCOME TO YOUR CONTROL CENTER</p>
            <h2 className="mt-2 text-2xl font-extrabold md:text-3xl">
              Manage your store with confidence.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80">
              Your SHAZZ Fashion administration workspace. Manage your catalogue and build your store operations from one place.
            </p>
          </section>

          <section className="mb-8">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold">Store Overview</h2>
              <p className="mt-1 text-sm text-gray-500">
                Live counts from your connected Supabase database
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {stats.map((stat) => {
                const Icon = stat.icon
                return (
                  <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#faf1f5] text-[#873b5a]">
                        <Icon size={21} />
                      </div>
                      <ArrowUpRight size={17} className="text-gray-300" />
                    </div>
                    <p className="mt-5 text-sm font-medium text-gray-500">{stat.label}</p>
                    <p className="mt-1 text-3xl font-extrabold tracking-tight">{stat.value}</p>
                    <p className="mt-2 text-xs text-gray-400">{stat.note}</p>
                  </div>
                )
              })}
            </div>
          </section>

                    <section className="mb-8">
            <h2 className="mb-4 text-lg font-extrabold">Quick Management</h2>

            <div className="relative w-full max-w-2xl space-y-2">
              {[
                {
                  title: "Manage Products",
                  detail: "Add, edit and organise your products",
                  href: "/admin/products",
                  icon: Package,
                  submenu: [
                    { label: "Open Product Management", description: "View and manage store products" },
                  ],
                },
                {
                  title: "Manage Categories",
                  detail: "Control categories and subcategories",
                  href: "/admin/categories",
                  icon: FolderTree,
                  submenu: [
                    { label: "Open Category Management", description: "Manage categories and subcategories" },
                  ],
                },
                {
                  title: "Homepage Content",
                  detail: "Manage banners and homepage sections",
                  href: "/admin/content",
                  icon: Image,
                  submenu: [
                    { label: "Open Homepage Content", description: "Manage homepage content and banners" },
                  ],
                },
                {
                  title: "Footer Settings",
                  detail: "Manage footer sections, headings and information",
                  href: "/admin/footer-settings",
                  icon: FileText,
                  submenu: [
                    { label: "Open Footer Settings", description: "Edit footer content and links" },
                  ],
                },
              ].map((item) => {
                const Icon = item.icon

                return (
                  <div key={item.href} className="group relative">
                    <Link
                      href={item.href}
                      className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-sm transition hover:border-[#d9b7c5] hover:bg-[#fffafd] hover:shadow-md"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#faf1f5] text-[#873b5a]">
                        <Icon size={22} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900">{item.title}</h3>
                        <p className="mt-1 text-sm text-gray-500">{item.detail}</p>
                      </div>

                      <ArrowUpRight size={18} className="shrink-0 text-gray-400 transition group-hover:text-[#873b5a]" />
                    </Link>

                    <div className="pointer-events-none invisible absolute left-full top-0 z-30 w-72 pl-3 opacity-0 transition-all duration-200 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100">
                      <div className="rounded-xl border border-[#eee2e7] bg-white p-3 shadow-xl">
                        <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider text-[#873b5a]">
                          {item.title}
                        </p>

                        {item.submenu.map((subitem) => (
                          <Link
                            key={subitem.label}
                            href={item.href}
                            className="block rounded-lg px-3 py-3 transition hover:bg-[#faf5f7]"
                          >
                            <span className="block text-sm font-semibold text-gray-800">
                              {subitem.label}
                            </span>
                            <span className="mt-1 block text-xs text-gray-500">
                              {subitem.description}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[#eee2e7] bg-white p-5 md:p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-[#faf1f5] p-2 text-[#873b5a]">
                <Activity size={20} />
              </div>
              <div>
                <h2 className="font-bold">Management modules are being built</h2>
                <p className="mt-1 text-sm leading-6 text-gray-500">
                  Product, category, homepage, order, customer, inventory and website settings modules will be connected to the database in the next development stages. The links will become active as each module is implemented.
                </p>
              </div>
            </div>
          </section>

          <div className="mt-8 border-t border-gray-200 pt-5 text-xs text-gray-400">
            SHAZZ Fashion Admin Console · Secure administrator workspace
          </div>
        </main>

        </div>
    </div>
  )
}
