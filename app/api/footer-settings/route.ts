import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { DEFAULT_FOOTER_CONTENT } from "@/lib/footer-settings"

export const dynamic = "force-dynamic"

function getContentValidationError(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "Footer data must be a valid object."
  }

  const content = value as Record<string, unknown>
  const brand = content.brand
  const sections = content.sections

  if (!brand || typeof brand !== "object" || Array.isArray(brand)) {
    return "Brand Information is missing or invalid."
  }

  const brandData = brand as Record<string, unknown>

  if (typeof brandData.name !== "string" || brandData.name.length > 120) {
    return "Brand name is invalid or exceeds 120 characters."
  }

  if (typeof brandData.description !== "string" || brandData.description.length > 500) {
    return "Brand description is invalid or exceeds 500 characters."
  }

  if (typeof content.copyright !== "string" || content.copyright.length > 300) {
    return "Copyright text is invalid or exceeds 300 characters."
  }

  if (!Array.isArray(sections) || sections.length > 8) {
    return "Footer Sections data is invalid or exceeds 8 sections."
  }

  for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
    const section = sections[sectionIndex]

    if (!section || typeof section !== "object" || Array.isArray(section)) {
      return `Section ${sectionIndex + 1} is invalid.`
    }

    const sectionData = section as Record<string, unknown>

    if (typeof sectionData.id !== "string" || !sectionData.id.trim()) {
      return `Section ${sectionIndex + 1}: Section ID is missing.`
    }

    if (typeof sectionData.title !== "string" || sectionData.title.length > 100) {
      return `Section ${sectionIndex + 1}: Heading is invalid or exceeds 100 characters.`
    }

    if (!Array.isArray(sectionData.items) || sectionData.items.length > 20) {
      return `Section ${sectionIndex + 1}: Subheadings are invalid or exceed 20 items.`
    }

    for (let itemIndex = 0; itemIndex < sectionData.items.length; itemIndex++) {
      const entry = sectionData.items[itemIndex]
      const field = `Section ${sectionIndex + 1}, Subheading ${itemIndex + 1}`

      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        return `${field}: Item data is invalid.`
      }

      const row = entry as Record<string, unknown>

      if (typeof row.id !== "string" || !row.id.trim()) {
        return `${field}: Item ID is missing.`
      }

      if (typeof row.label !== "string" || row.label.length > 120) {
        return `${field}: Label is invalid or exceeds 120 characters.`
      }

      if (row.content !== undefined && row.content !== null && typeof row.content !== "string") {
        return `${field}: Information must be text.`
      }

      if (typeof row.content === "string" && row.content.length > 10000) {
        return `${field}: Information exceeds 10000 characters.`
      }

      if (row.href !== undefined && row.href !== null && typeof row.href !== "string") {
        return `${field}: Link URL must be text.`
      }

      if (typeof row.href === "string" && row.href.length > 500) {
        return `${field}: Link URL exceeds 500 characters.`
      }

      if (row.action !== undefined && row.action !== null && typeof row.action !== "string") {
        return `${field}: Action value is invalid.`
      }

      if (typeof row.action === "string" && row.action.length > 40) {
        return `${field}: Action value exceeds 40 characters.`
      }
    }
  }

  return null
}

async function getAdminClient() {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { supabase: null, user: null, response: NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    ) }
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (adminError || !admin || admin.role !== "admin") {
    return { supabase: null, user: null, response: NextResponse.json(
      { success: false, error: "Admin access required." },
      { status: 403 }
    ) }
  }

  return { supabase, user, response: null }
}

async function getCurrentContent(supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>) {
  const { data, error } = await supabase
    .from("footer_settings")
    .select("content")
    .eq("id", 1)
    .maybeSingle()

  if (error) throw error

  return (data?.content ?? DEFAULT_FOOTER_CONTENT) as typeof DEFAULT_FOOTER_CONTENT
}

async function saveContent(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  userId: string,
  content: unknown
) {
  const validationError = getContentValidationError(content)

  if (validationError) {
    return NextResponse.json(
      { success: false, error: validationError },
      { status: 400 }
    )
  }

  const { error } = await supabase
    .from("footer_settings")
    .upsert(
      {
        id: 1,
        content,
        updated_at: new Date().toISOString(),
        updated_by: userId,
      },
      { onConflict: "id" }
    )

  if (error) {
    console.error("Footer settings save failed:", error)
    return NextResponse.json(
      { success: false, error: "Footer settings could not be saved." },
      { status: 500 }
    )
  }

  return NextResponse.json(
    { success: true },
    { headers: { "Cache-Control": "no-store" } }
  )
}

export async function GET() {
  try {
    const supabase = await createClient()

    const [footerResult, paymentResult] = await Promise.all([
      supabase
        .from("footer_settings")
        .select("content")
        .eq("id", 1)
        .maybeSingle(),

      supabase
        .from("footer_payment_methods")
        .select("id,category,provider,logo_url,sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ])

    if (footerResult.error) {
      console.error("Footer settings load failed:", footerResult.error)
      return NextResponse.json(
        { success: false, error: "Footer settings could not be loaded." },
        { status: 500 }
      )
    }

    if (paymentResult.error) {
      console.error("Footer payment methods load failed:", paymentResult.error)
      return NextResponse.json(
        { success: false, error: "Footer payment methods could not be loaded." },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        success: true,
        content: footerResult.data?.content ?? DEFAULT_FOOTER_CONTENT,
        payment_methods: paymentResult.data ?? [],
      },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error("Footer settings GET error:", error)
    return NextResponse.json(
      { success: false, error: "Unexpected footer settings error." },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const { supabase, user, response } = await getAdminClient()
    if (response) return response
    if (!supabase || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 })
    }

    const body = await request.json()
    const current = await getCurrentContent(supabase)
    let nextContent = current

    if (body?.type === "section") {
      const section = body.section

      if (!section || typeof section.id !== "string") {
        return NextResponse.json(
          { success: false, error: "Invalid footer section." },
          { status: 400 }
        )
      }

      const exists = current.sections.some((item) => item.id === section.id)

      const sections = exists
        ? current.sections.map((item) => item.id === section.id ? section : item)
        : [...current.sections, section]

      nextContent = { ...current, sections }
    } else if (body?.type === "delete-section") {
      if (typeof body.sectionId !== "string") {
        return NextResponse.json(
          { success: false, error: "Invalid section ID." },
          { status: 400 }
        )
      }

      nextContent = {
        ...current,
        sections: current.sections.filter((item) => item.id !== body.sectionId),
      }
    } else if (body?.type === "brand") {
      if (
        !body.brand ||
        typeof body.brand.name !== "string" ||
        typeof body.brand.description !== "string" ||
        typeof body.copyright !== "string"
      ) {
        return NextResponse.json(
          { success: false, error: "Invalid Brand Information." },
          { status: 400 }
        )
      }

      nextContent = {
        ...current,
        brand: body.brand,
        copyright: body.copyright,
      }
    } else {
      return NextResponse.json(
        { success: false, error: "Unknown footer save operation." },
        { status: 400 }
      )
    }

    return await saveContent(supabase, user.id, nextContent)
  } catch (error) {
    console.error("Footer settings PATCH error:", error)
    return NextResponse.json(
      { success: false, error: "Footer settings could not be saved." },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const { supabase, user, response } = await getAdminClient()
    if (response) return response
    if (!supabase || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 })
    }

    const body = await request.json()
    return await saveContent(supabase, user.id, body?.content)
  } catch (error) {
    console.error("Footer settings PUT error:", error)
    return NextResponse.json(
      { success: false, error: "Unexpected footer settings error." },
      { status: 500 }
    )
  }
}
