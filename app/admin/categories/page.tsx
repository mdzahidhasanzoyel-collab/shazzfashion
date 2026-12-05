import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, FolderTree } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import CategoriesManager from "./categories-manager"

export const dynamic = "force-dynamic"

export default async function AdminCategoriesPage() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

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

  return (
    <main className="min-h-screen bg-[#f8f7f8] text-gray-900">
      <header className="sticky top-0 z-20 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-20 max-w-[1800px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              aria-label="Back to dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 transition hover:border-[#873b5a] hover:text-[#873b5a]"
            >
              <ArrowLeft size={19} />
            </Link>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#873b5a] text-white">
              <FolderTree size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#873b5a]">
                SHAZZ FASHION ADMIN
              </p>
              <h1 className="text-lg font-extrabold sm:text-xl">
                Categories Management
              </h1>
            </div>
          </div>
          <span className="hidden rounded-full bg-green-50 px-3 py-2 text-xs font-bold text-green-700 sm:inline-flex">
            Administrator verified
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[1800px] px-4 py-7 sm:px-6 lg:px-8">
        <div className="mb-7">
          <h2 className="text-2xl font-extrabold tracking-tight">
            Organise your catalogue
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Create and manage store categories, subcategories, images and display order.
            Changes are saved to your connected database.
          </p>
        </div>

        <CategoriesManager />
      </div>
    </main>
  )
}