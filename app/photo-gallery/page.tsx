import Image from "next/image"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

type GalleryProduct = {
  id: string
  name: string
  slug: string
  image_url: string | null
  gallery_urls: string[] | null
  sort_order: number
}

export default async function PhotoGalleryPage() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("products")
    .select("id, name, slug, image_url, gallery_urls, sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    console.error("Photo gallery products could not be loaded:", error)
  }

  const products = (data ?? []) as GalleryProduct[]

  const galleryItems = products.flatMap((product) => {
    const images = [
      product.image_url,
      ...(product.gallery_urls ?? []),
    ]

    const uniqueImages = [
      ...new Set(
        images
          .filter(
            (url): url is string =>
              typeof url === "string" && url.trim().length > 0
          )
          .map((url) => url.trim())
      ),
    ]

    return uniqueImages.map((imageUrl, index) => ({
      key: `${product.id}-${index}`,
      imageUrl,
      name: product.name,
      slug: product.slug,
      imageNumber: index + 1,
    }))
  })

  return (
    <main className="min-h-screen bg-white text-black">
      <section className="mx-auto max-w-[1600px] px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
        <div className="mb-9 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-[#E83E8C]">
            SHAZZ FASHION
          </p>

          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            Photo Gallery
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-neutral-500">
            Explore our product collection. Select any image to view product
            details and place your order.
          </p>

          <p className="mt-3 text-xs font-semibold text-neutral-400">
            {galleryItems.length} PRODUCT IMAGES
          </p>
        </div>

        {galleryItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {galleryItems.map((item) => (
              <Link
                key={item.key}
                href={`/products/${encodeURIComponent(item.slug)}`}
                className="group block min-w-0"
                aria-label={`View ${item.name} product`}
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
                  <Image
                    src={item.imageUrl}
                    alt={`${item.name} - image ${item.imageNumber}`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/5" />
                </div>

                <div className="flex items-start justify-between gap-2 py-3">
                  <h2 className="text-xs font-semibold leading-5 text-neutral-800 transition-colors group-hover:text-[#E83E8C] sm:text-sm">
                    {item.name}
                  </h2>

                  <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#E83E8C]">
                    View
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border border-neutral-200 px-5 py-16 text-center">
            <p className="text-sm font-semibold text-neutral-700">
              No product images are available yet.
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              Product images will appear here when active products are added.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
