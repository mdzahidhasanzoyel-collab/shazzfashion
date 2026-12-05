import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, PanelsTopLeft } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import FooterSettingsManager from "./footer-settings-manager"

export const dynamic = "force-dynamic"

export default async function FooterSettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect("/admin/login")

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (adminError || !admin || admin.role !== "admin") {
    redirect("/admin/login")
  }

  return (
    <main className="min-h-screen bg-[#f8f7f8] px-4 py-8 text-gray-900 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#873b5a] hover:text-black"
        >
          <ArrowLeft size={17} /> Back to Admin
        </Link>

        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#873b5a] text-white">
            <PanelsTopLeft size={23} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">Footer Settings</h1>
            <p className="text-sm text-gray-500">
              Manage footer sections, headings, information and links
            </p>
          </div>
        </div>

        <FooterSettingsManager />
      </div>
    </main>
  )
}
