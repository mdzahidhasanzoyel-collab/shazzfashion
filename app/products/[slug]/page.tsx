import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense, cache } from "react"
import { createClient } from "@/lib/supabase/server"
import ProductDetails, { type ProductDetailsData } from "./product-details"
import ProductSecondary from "./product-secondary"

export const dynamic = "force-dynamic"

const getProductBySlug = cache(async (slug: string) => {
  const supabase = await createClient()

  return await supabase
    .from("products")
    .select("id, category_id, subcategory_id, name, slug, sku, description, sizes, colors, age_groups, price, compare_at_price, image_url, gallery_urls")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle()
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const { data } = await getProductBySlug(slug)

  if (!data) return { title: "Product not found | SHAZZ Fashion" }

  return {
    title: `${data.name} | SHAZZ Fashion`,
    description: data.description ?? `${data.name} from SHAZZ Fashion.`,
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { data: product, error } = await getProductBySlug(slug)

  if (error || !product) notFound()

  const supabase = await createClient()
  const [categoryResult, subcategoryResult] = await Promise.all([
    supabase.from("categories").select("name").eq("id", product.category_id).maybeSingle(),
    product.subcategory_id
      ? supabase.from("subcategories").select("name").eq("id", product.subcategory_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const details: ProductDetailsData = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    description: product.description,
    price: product.price,
    compare_at_price: product.compare_at_price,
    image_url: product.image_url,
    gallery_urls: product.gallery_urls,
    sizes: product.sizes ?? [],
    colors: product.colors ?? [],
    age_groups: product.age_groups ?? [],
    category_id: product.category_id,
    subcategory_id: product.subcategory_id,
    category_name: categoryResult.data?.name ?? "Category",
    subcategory_name: subcategoryResult.data?.name ?? null,
  }

  return (
    <>
      <ProductDetails key={product.id} product={details} />

      <Suspense
        fallback={
          <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">
            <div className="h-5 w-40 animate-pulse bg-neutral-100" />
            <div className="mt-5 h-4 w-64 animate-pulse bg-neutral-100" />
            <div className="mt-10 h-8 w-52 animate-pulse bg-neutral-100" />
            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="aspect-[4/5] animate-pulse bg-neutral-100"
                />
              ))}
            </div>
          </div>
        }
      >
        <ProductSecondary
          productId={product.id}
          categoryId={product.category_id}
          subcategoryId={product.subcategory_id}
        />
      </Suspense>
    </>
  )
}
