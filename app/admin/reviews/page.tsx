import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, MessageSquareQuote } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import CustomerReviewsManager from "./customer-reviews-manager"

export const dynamic = "force-dynamic"

export default async function CustomerReviewsPage() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) redirect("/admin/login")

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!admin || admin.role !== "admin") redirect("/admin/login")

  const { data, error } = await supabase
    .from("customer_reviews")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })

  return (
    <main className="min-h-screen bg-[#f8f7f8] px-4 py-8 text-gray-900 md:px-8">
      <div className="mx-auto max-w-5xl">
        <Link href="/admin" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#873b5a] hover:underline"><ArrowLeft size={17} />Back to Dashboard</Link>

        <header className="mb-7 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#873b5a] text-white"><MessageSquareQuote size={26} /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#873b5a]">SHAZZ FASHION</p>
            <h1 className="text-2xl font-extrabold md:text-3xl">Customer Reviews</h1>
            <p className="mt-1 text-sm text-gray-500">Manage genuine customer feedback displayed on your storefront.</p>
          </div>
        </header>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-white p-5 text-sm text-red-600">Could not load reviews: {error.message}</div>
        ) : (
          <CustomerReviewsManager initialReviews={data ?? []} />
        )}
      </div>
    </main>
  )
}
