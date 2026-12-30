import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST() {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 })
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    if (adminError || !admin || admin.role !== "admin") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      )
    }

    const { error: archiveError } = await supabase
      .from("orders")
      .update({ archived_at: new Date().toISOString() })
      .is("archived_at", null)

    if (archiveError) {
      console.error("Admin orders archive failed:", archiveError)

      return NextResponse.json(
        { error: "Orders could not be removed from Order Management." },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Admin orders archive API error:", error)

    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    )
  }
}
