import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import OrdersManager, { type OrderRecord } from "./orders-manager"

export const dynamic = "force-dynamic"

export default async function AdminOrdersPage() {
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

  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,customer_name,customer_phone,customer_email,customer_address,customer_note,items,subtotal,delivery_charge_note,payment_method,payment_provider,payment_amount,payment_transaction_id,payment_screenshot_path,payment_status,order_status,created_at")
    .is("archived_at", null)
    .order("created_at", { ascending: false })

  const orders = (data ?? []) as unknown as OrderRecord[]

  return <OrdersManager orders={orders} loadError={error?.message ?? null} />
}