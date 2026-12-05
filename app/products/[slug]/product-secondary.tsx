import Link from "next/link"
import { createClient } from "@/lib/supabase/server"

type Props = {
  productId: string
  categoryId: string
  subcategoryId: string | null
}

export default async function ProductSecondary({
  productId,
  categoryId,
  subcategoryId,
}: Props) {
  const supabase = await createClient()

  const [categoryResult, subcategoryResult, relatedResult] = await Promise.all([
    supabase
      .from("categories")
      .select("name")
      .eq("id", categoryId)
      .maybeSingle(),

    subcategoryId
      ? supabase
          .from("subcategories")
          .select("name")
          .eq("id", subcategoryId)
          .maybeSingle()
      : Promise.resolve({ data: null }),

    supabase
      .from("products")
      .select("id, name, slug, price, compare_at_price, image_url")
      .eq("category_id", categoryId)
      .eq("is_active", true)
      .neq("id", productId)
      .order("sort_order", { ascending: true })
      .limit(8),
  ])

  const categoryName = categoryResult.data?.name ?? "SHAZZ Fashion"
  const subcategoryName = subcategoryResult.data?.name ?? null
  const related = relatedResult.data ?? []

  return (
    <section className="border-t border-black/10">
      <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 lg:px-12">
        <div>
          <h2 className="font-serif text-2xl">Product Category</h2>
          <p className="mt-3 text-sm font-bold uppercase tracking-[0.12em] text-[#A8325A]">
            {categoryName}
            {subcategoryName ? ` / ${subcategoryName}` : ""}
          </p>
        </div>

        {related.length > 0 && (
          <div className="mt-10">
            <h2 className="font-serif text-3xl">Related products</h2>

            <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
              {related.map((item) => (
                <Link
                  key={item.id}
                  prefetch={true}
                  href={`/products/${item.slug}`}
                  className="group border border-black/10"
                >
                  <div className="aspect-[4/5] overflow-hidden bg-[#fafafa]">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <span className="text-sm">SHAZZ</span>
                      </div>
                    )}
                  </div>

                  <div className="p-3">
                    <p className="text-sm font-semibold">{item.name}</p>
                    <p className="mt-2 text-sm font-bold">
                      ৳{Number(item.price).toLocaleString("en-BD")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
