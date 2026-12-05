import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ExternalLink } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { DEFAULT_FOOTER_CONTENT } from "@/lib/footer-settings"

export const dynamic = "force-dynamic"

type PageProps = {
  params: Promise<{
    sectionId: string
    itemId: string
  }>
}

export default async function FooterInformationPage({ params }: PageProps) {
  const { sectionId, itemId } = await params
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("footer_settings")
    .select("content")
    .eq("id", 1)
    .maybeSingle()

  if (error) {
    console.error("Footer information load failed:", error)
    notFound()
  }

  const content = data?.content ?? DEFAULT_FOOTER_CONTENT

  const section = content.sections?.find(
    (entry: { id: string }) => entry.id === sectionId
  )

  const item = section?.items?.find(
    (entry: { id: string }) => entry.id === itemId
  )

  if (!section || !item) notFound()

  return (
    <main className="min-h-[60vh] bg-white px-5 py-12 text-black sm:px-8 sm:py-16">
      <article className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#873b5a] transition hover:text-black"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#873b5a]">
          {section.title}
        </p>

        <h1 className="border-b border-black/10 pb-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {item.label}
        </h1>

        <div className="mt-8 whitespace-pre-wrap break-words text-base leading-8 text-gray-700">
          {item.content?.trim() || "Information will be updated soon."}
        </div>

        {item.href && (
          <a
            href={item.href}
            target={item.href.startsWith("http") ? "_blank" : undefined}
            rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-[#873b5a] px-5 py-3 text-sm font-bold text-white transition hover:bg-black"
          >
            Visit Related Link
            <ExternalLink size={16} />
          </a>
        )}

        <div className="mt-12 border-t border-black/10 pt-6">
          <Link
            href="/"
            className="text-sm font-semibold text-[#873b5a] hover:text-black"
          >
            SHAZZ Fashion
          </Link>
        </div>
      </article>
    </main>
  )
}
