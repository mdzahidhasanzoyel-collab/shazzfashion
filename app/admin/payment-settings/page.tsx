import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, CreditCard } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import PaymentSettingsManager from "./payment-settings-manager"
import FooterPaymentLogosManager from "./footer-payment-logos-manager"

export const dynamic = "force-dynamic"

export default async function PaymentSettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) redirect("/admin/login")

  const { data: admin } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!admin || admin.role !== "admin") redirect("/admin/login")

  const [
    { data: paymentMethods, error: paymentError },
    { data: footerMethods, error: footerError },
  ] = await Promise.all([
    supabase
      .from("payment_methods")
      .select("id,method_type,provider,account_name,account_number,instructions,logo_url,is_active,sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("footer_payment_methods")
      .select("id,category,provider,logo_url,is_active,sort_order")
      .order("sort_order", { ascending: true }),
  ])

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
            <CreditCard size={23} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">Payment Settings</h1>
            <p className="text-sm text-gray-500">
              Manage customer payment accounts and instructions
            </p>
          </div>
        </div>

        {paymentError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Payment methods could not be loaded: {paymentError.message}
          </div>
        ) : (
          <PaymentSettingsManager initialMethods={paymentMethods ?? []} />
        )}

        {footerError ? (
          <div className="mt-10 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Footer payment logos could not be loaded: {footerError.message}
          </div>
        ) : (
          <FooterPaymentLogosManager initialMethods={footerMethods ?? []} />
        )}
      </div>
    </main>
  )
}