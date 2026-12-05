import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import ProductsManager from "./products-manager"

export const dynamic = "force-dynamic"

export default async function AdminProductsPage() {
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

  return <ProductsManager />
}