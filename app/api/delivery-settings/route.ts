import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

const REGIONS = ["inside_dhaka", "outside_dhaka"] as const

export async function GET() {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from("delivery_settings")
      .select("region,charge")
      .in("region", [...REGIONS])

    if (error) {
      console.error("Delivery settings load failed:", error)
      return NextResponse.json(
        { success: false, error: "Delivery settings could not be loaded." },
        { status: 500 }
      )
    }

    const charges = {
      inside_dhaka: 0,
      outside_dhaka: 0,
    }

    for (const row of data ?? []) {
      if (row.region === "inside_dhaka") {
        charges.inside_dhaka = Number(row.charge)
      }

      if (row.region === "outside_dhaka") {
        charges.outside_dhaka = Number(row.charge)
      }
    }

    return NextResponse.json(
      { success: true, charges },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (error) {
    console.error("Delivery settings GET error:", error)

    return NextResponse.json(
      { success: false, error: "Unexpected delivery settings error." },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      )
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()

    if (adminError || !admin || admin.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Admin access required." },
        { status: 403 }
      )
    }

    const body = await request.json()

    const insideDhaka = Number(body.inside_dhaka)
    const outsideDhaka = Number(body.outside_dhaka)

    if (
      body.inside_dhaka === undefined ||
      body.outside_dhaka === undefined ||
      !Number.isFinite(insideDhaka) ||
      !Number.isFinite(outsideDhaka) ||
      insideDhaka < 0 ||
      outsideDhaka < 0
    ) {
      return NextResponse.json(
        { success: false, error: "Enter valid non-negative delivery charges for both regions." },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from("delivery_settings")
      .upsert(
        [
          { region: "inside_dhaka", charge: insideDhaka },
          { region: "outside_dhaka", charge: outsideDhaka },
        ],
        { onConflict: "region" }
      )
      .select("region,charge")

    if (error) {
      console.error("Delivery settings save failed:", error)
      return NextResponse.json(
        { success: false, error: "Delivery charges could not be saved." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { success: true, charges: data },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    )
  } catch (error) {
    console.error("Delivery settings PUT error:", error)

    return NextResponse.json(
      { success: false, error: "Unexpected delivery settings error." },
      { status: 500 }
    )
  }
}