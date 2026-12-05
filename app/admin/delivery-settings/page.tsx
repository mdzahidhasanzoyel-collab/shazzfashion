import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Truck } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import DeliverySettingsManager from "./delivery-settings-manager"

export const dynamic = "force-dynamic"

export default async function DeliverySettingsPage() {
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

  const { data, error } = await supabase
    .from("delivery_settings")
    .select("region,charge")

  const initialCharges = {
    inside_dhaka: 0,
    outside_dhaka: 0,
  }

  for (const row of data ?? []) {
    if (row.region === "inside_dhaka") {
      initialCharges.inside_dhaka = Number(row.charge)
    }

    if (row.region === "outside_dhaka") {
      initialCharges.outside_dhaka = Number(row.charge)
    }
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
            <Truck size={23} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">Delivery Settings</h1>
            <p className="text-sm text-gray-500">
              Manage delivery charges for both service regions
            </p>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Delivery settings could not be loaded: {error.message}
          </div>
        ) : (
          <DeliverySettingsManager initialCharges={initialCharges} />
        )}
      </div>
    </main>
  )
}