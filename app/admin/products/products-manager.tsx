"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import {
  ArrowLeft,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type Category = {
  id: string
  name: string
}

type Subcategory = {
  id: string
  category_id: string
  name: string
}

type Product = {
  id: string
  category_id: string
  subcategory_id: string | null
  name: string
  slug: string
  sku: string | null
  description: string | null
  sizes: string[]
  colors: string[]
  age_groups: string[]
  price: number
  compare_at_price: number | null
  image_url: string | null
  gallery_urls: string[]
  is_active: boolean
  is_featured: boolean
  sort_order: number
  created_at: string
}

const emptyForm = {
  category_id: "",
  subcategory_id: "",
  name: "",
  slug: "",
  sku: "",
  description: "",
  sizes: "",
  colors: "",
  age_groups: "0–1 Years, 1–2 Years, 2–3 Years, 3–5 Years, 5–8 Years, 8–12 Years, 12–16 Years, Adult",
  price: "0",
  compare_at_price: "",
  image_url: "",
  is_active: true,
  is_featured: false,
  sort_order: "0",
}

type ProductForm = typeof emptyForm

function makeSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export default function ProductsManager() {
  const supabase = useMemo(() => createClient(), [])

  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<Subcategory[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [existingGalleryUrls, setExistingGalleryUrls] = useState<string[]>([])
  const [selectedPreviews, setSelectedPreviews] = useState<string[]>([])
  const selectedPreviewUrlsRef = useRef<string[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    return () => {
      selectedPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      selectedPreviewUrlsRef.current = []
    }
  }, [])

  async function loadData() {
    setLoading(true)
    setError("")

    try {
      const [categoryResult, subcategoryResult, productResult] =
        await Promise.all([
          supabase
            .from("categories")
            .select("id, name")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),

          supabase
            .from("subcategories")
            .select("id, category_id, name")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),

          supabase
            .from("products")
            .select(
              "id, category_id, subcategory_id, name, slug, sku, description, sizes, colors, age_groups, price, compare_at_price, image_url, gallery_urls, is_active, is_featured, sort_order, created_at"
            )
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false }),
        ])

      if (categoryResult.error) throw categoryResult.error
      if (subcategoryResult.error) throw subcategoryResult.error
      if (productResult.error) throw productResult.error

      setCategories(categoryResult.data ?? [])
      setSubcategories(subcategoryResult.data ?? [])
      setProducts((productResult.data ?? []) as Product[])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load products.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Initial data loading is intentional for this management screen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData()
    // Load once when this management page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const categoryNameById = useMemo(
    () => new Map(categories.map((item) => [item.id, item.name])),
    [categories]
  )

  const subcategoryNameById = useMemo(
    () => new Map(subcategories.map((item) => [item.id, item.name])),
    [subcategories]
  )

  const availableSubcategories = useMemo(
    () =>
      subcategories.filter(
        (item) => item.category_id === form.category_id
      ),
    [subcategories, form.category_id]
  )

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return products

    return products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      product.slug.toLowerCase().includes(query) ||
      (product.sku ?? "").toLowerCase().includes(query)
    )
  }, [products, search])

  function updateField<K extends keyof ProductForm>(
    field: K,
    value: ProductForm[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function clearSelectedImagePreviews() {
    selectedPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    selectedPreviewUrlsRef.current = []
    setSelectedPreviews([])
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setSelectedFiles([])
    setExistingGalleryUrls([])
    clearSelectedImagePreviews()
    setUploadProgress(0)
  }

  function selectImageFiles(files: File[]) {
    clearSelectedImagePreviews()
    setSelectedFiles(files)
    setUploadProgress(0)

    try {
      const previews = files.map((file) => URL.createObjectURL(file))
      selectedPreviewUrlsRef.current = previews
      setSelectedPreviews(previews)
    } catch {
      clearSelectedImagePreviews()
      setError("Could not preview one or more selected images.")
    }
  }

  function setMainExistingImage(url: string) {
    setForm((current) => ({ ...current, image_url: url }))
  }

  function removeExistingGalleryImage(url: string) {
    setExistingGalleryUrls((current) => current.filter((item) => item !== url))
    if (form.image_url === url) {
      setForm((current) => ({
        ...current,
        image_url:
          existingGalleryUrls.find((item) => item !== url) ?? "",
      }))
    }
  }

  function moveExistingGalleryImage(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= existingGalleryUrls.length) return

    setExistingGalleryUrls((current) => {
      const next = [...current]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function startEditing(product: Product) {
    setEditingId(product.id)
    setSelectedFiles([])
    setExistingGalleryUrls(product.gallery_urls ?? [])
    clearSelectedImagePreviews()
    setUploadProgress(0)
    setForm({
      category_id: product.category_id,
      subcategory_id: product.subcategory_id ?? "",
      name: product.name,
      slug: product.slug,
      sku: product.sku ?? "",
      description: product.description ?? "",
      sizes: (product.sizes ?? []).join(", "),
      colors: (product.colors ?? []).join(", "),
      age_groups: (product.age_groups ?? []).join(", "),
      price: String(product.price ?? 0),
      compare_at_price:
        product.compare_at_price == null
          ? ""
          : String(product.compare_at_price),
      image_url: product.image_url ?? "",
      is_active: product.is_active,
      is_featured: product.is_featured,
      sort_order: String(product.sort_order ?? 0),
    })

    setMessage("")
    setError("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function uploadProductImage(file: File) {
    const extension = file.name.split(".").pop()?.toLowerCase() || ""

    const mimeByExtension: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      jfif: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      avif: "image/avif",
      gif: "image/gif",
      apng: "image/apng",
      svg: "image/svg+xml",
      bmp: "image/bmp",
      dib: "image/bmp",
      ico: "image/x-icon",
    }

    const contentType = mimeByExtension[extension]

    if (!contentType) {
      throw new Error("Unsupported image format. Please use JPG, PNG, WebP, AVIF, GIF, SVG, BMP or ICO.")
    }

    if (file.size > 50 * 1024 * 1024) {
      throw new Error("Product image must be 50 MB or smaller.")
    }

    const filePath = `${crypto.randomUUID()}.${extension}`

    setUploading(true)

    try {
      const { error: uploadError } = await supabase.storage
        .from("shazz-product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType,
        })

      if (uploadError) throw uploadError

      const { data } = supabase.storage
        .from("shazz-product-images")
        .getPublicUrl(filePath)

      return data.publicUrl
    } finally {
      setUploading(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setMessage("")

    try {
      if (!form.category_id) {
        throw new Error("Please select a category.")
      }

      if (!form.name.trim()) {
        throw new Error("Product name is required.")
      }

      const price = Number(form.price)
      const compareAtPrice =
        form.compare_at_price.trim() === ""
          ? null
          : Number(form.compare_at_price)

      const sortOrder = Number(form.sort_order)

      if (!Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid product price.")
      }

      if (
        compareAtPrice !== null &&
        (!Number.isFinite(compareAtPrice) || compareAtPrice < 0)
      ) {
        throw new Error("Enter a valid compare-at price.")
      }

      if (!Number.isInteger(sortOrder)) {
        throw new Error("Sort order must be a whole number.")
      }

      const allowedExtensions = [
        "jpg", "jpeg", "jfif", "png", "webp", "avif",
        "gif", "apng", "svg", "bmp", "dib", "ico",
      ]

      const invalidFile = selectedFiles.find((file) => {
        const extension = file.name.split(".").pop()?.toLowerCase() || ""
        return (
          !allowedExtensions.includes(extension) ||
          file.size > 50 * 1024 * 1024
        )
      })

      if (invalidFile) {
        throw new Error("Use a supported image format. Maximum 50 MB per image.")
      }

      const uploadedUrls: string[] = []

      for (let index = 0; index < selectedFiles.length; index += 1) {
        const file = selectedFiles[index]
        uploadedUrls.push(await uploadProductImage(file))
        setUploadProgress(
          Math.round(((index + 1) / selectedFiles.length) * 100)
        )
      }

      let imageUrl = form.image_url.trim() || null
      const galleryUrls = [...existingGalleryUrls]

      if (!imageUrl && uploadedUrls.length > 0) {
        imageUrl = uploadedUrls.shift() ?? null
      }

      galleryUrls.push(...uploadedUrls)

      const uniqueGalleryUrls = [
        ...new Set(galleryUrls.filter((url) => url && url !== imageUrl)),
      ]

      const baseSlug = form.slug.trim() || makeSlug(form.name)

      if (!baseSlug) {
        throw new Error("A valid product slug is required.")
      }

      let uniqueSlug = baseSlug
      let suffix = 2

      while (true) {
        const { data: existingSlug, error: slugLookupError } = await supabase
          .from("products")
          .select("id")
          .eq("slug", uniqueSlug)
          .maybeSingle()

        if (slugLookupError) throw slugLookupError

        if (
          !existingSlug ||
          (editingId && String(existingSlug.id) === String(editingId))
        ) {
          break
        }

        uniqueSlug = `${baseSlug}-${suffix}`
        suffix += 1
      }

      const payload = {
        category_id: form.category_id,
        subcategory_id: form.subcategory_id || null,
        name: form.name.trim(),
        slug: uniqueSlug,
        sku: form.sku.trim() || null,
        description: form.description.trim() || null,
        sizes: [...new Set(form.sizes.split(",").map((value) => value.trim()).filter(Boolean))],
        colors: [...new Set(form.colors.split(",").map((value) => value.trim()).filter(Boolean))],
        age_groups: [...new Set(form.age_groups.split(",").map((value) => value.trim()).filter(Boolean))],
        price,
        compare_at_price: compareAtPrice,
image_url: imageUrl,
gallery_urls: uniqueGalleryUrls,
is_active: form.is_active,
        is_featured: form.is_featured,
        sort_order: sortOrder,
        updated_at: new Date().toISOString(),
      }

      if (!payload.slug) {
        throw new Error("A valid product slug is required.")
      }

      if (editingId) {
        const { error: updateError } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editingId)

        if (updateError) throw updateError
        setMessage("Product updated successfully.")
      } else {
        const { error: insertError } = await supabase
          .from("products")
          .insert(payload)

        if (insertError) throw insertError
        setMessage("Product added successfully.")
      }

      resetForm()
      await loadData()
    } catch (err) {
      const saveError =
        err && typeof err === "object"
          ? (err as {
              message?: unknown
              details?: unknown
              hint?: unknown
              code?: unknown
            })
          : null

      const errorParts = [
        saveError?.message,
        saveError?.details,
        saveError?.hint,
      ].filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0
      )

      const errorCode =
        typeof saveError?.code === "string" && saveError.code.trim()
          ? ` (Code: ${saveError.code})`
          : ""

      setError(
        errorParts.length > 0
          ? `${errorParts.join(" — ")}${errorCode}`
          : err instanceof Error
            ? err.message
            : "Unable to save product. Check browser console for details."
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Delete "${product.name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setError("")
    setMessage("")

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    if (editingId === product.id) resetForm()

    setMessage("Product deleted successfully.")
    await loadData()
  }

  async function toggleProduct(product: Product) {
    setError("")
    setMessage("")

    const { error: updateError } = await supabase
      .from("products")
      .update({ is_active: !product.is_active, updated_at: new Date().toISOString() })
      .eq("id", product.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setMessage(`"${product.name}" is now ${product.is_active ? "inactive" : "active"}.`)
    await loadData()
  }

  async function duplicateProduct(product: Product) {
    setError("")
    setMessage("")

    const payload = {
      category_id: product.category_id,
      subcategory_id: product.subcategory_id,
      name: `${product.name} Copy`,
      slug: `${product.slug}-copy-${crypto.randomUUID().slice(0, 8)}`,
      sku: product.sku ? `${product.sku}-COPY` : null,
      description: product.description,
      sizes: product.sizes ?? [],
      colors: product.colors ?? [],
      price: product.price,
      compare_at_price: product.compare_at_price,
      image_url: product.image_url,
      gallery_urls: product.gallery_urls,
      is_active: false,
      is_featured: false,
      sort_order: product.sort_order,
    }

    const { error: insertError } = await supabase.from("products").insert(payload)
    if (insertError) {
      setError(insertError.message)
      return
    }

    setMessage(`"${product.name}" duplicated as an inactive draft.`)
    await loadData()
  }

  function categoryName(id: string) {
    return categoryNameById.get(id) ?? "Unknown category"
  }

  function subcategoryName(id: string | null) {
    if (!id) return "No subcategory"
    return subcategoryNameById.get(id) ?? "Unknown subcategory"
  }

  return (
    <div className="min-h-screen bg-[#f8f7f8] text-gray-900">
      <header className="border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-4 px-5 py-5 md:px-8">
          <div>
            <Link
              href="/admin"
              className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-[#873b5a] hover:underline"
            >
              <ArrowLeft size={14} />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Product Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Add, edit and organise your SHAZZ product catalogue.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold hover:border-[#873b5a] hover:text-[#873b5a] disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1800px] space-y-7 px-5 py-7 md:px-8">
        {error && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">
                {editingId ? "Edit Product" : "Add New Product"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Product information and category assignment
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100"
              >
                <X size={16} />
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Product Name *</span>
                <input
                  required
                  value={form.name}
                  onChange={(event) => {
                    const name = event.target.value
                    setForm((current) => ({
                      ...current,
                      name,
                      slug: editingId ? current.slug : makeSlug(name),
                    }))
                  }}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                  placeholder="Enter product name"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Product Slug *</span>
                <input
                  required
                  value={form.slug}
                  onChange={(event) => updateField("slug", makeSlug(event.target.value))}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                  placeholder="product-name"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Category *</span>
                <select
                  required
                  value={form.category_id}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      category_id: event.target.value,
                      subcategory_id: "",
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                >
                  <option value="">Select category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Subcategory</span>
                <select
                  value={form.subcategory_id}
                  onChange={(event) => updateField("subcategory_id", event.target.value)}
                  disabled={!form.category_id}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#873b5a] disabled:bg-gray-50"
                >
                  <option value="">No subcategory</option>
                  {availableSubcategories.map((subcategory) => (
                    <option key={subcategory.id} value={subcategory.id}>
                      {subcategory.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">SKU</span>
                <input
                  value={form.sku}
                  onChange={(event) => updateField("sku", event.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                  placeholder="Optional product SKU"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Price *</span>
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => updateField("price", event.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Compare-at Price</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.compare_at_price}
                  onChange={(event) => updateField("compare_at_price", event.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                  placeholder="Optional original price"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Sort Order</span>
                <input
                  type="number"
                  step="1"
                  value={form.sort_order}
                  onChange={(event) => updateField("sort_order", event.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold">Description</span>
              <textarea
                rows={4}
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                placeholder="Write product details..."
              />
            </label>

            <div className="grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Available Sizes</span>
                <input
                  type="text"
                  value={form.sizes}
                  onChange={(event) => updateField("sizes", event.target.value)}
                  placeholder="S, M, L, XL, XXL"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                />
                <span className="mt-1 block text-xs text-gray-400">Separate sizes with commas</span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Available Colors</span>
                <input
                  type="text"
                  value={form.colors}
                  onChange={(event) => updateField("colors", event.target.value)}
                  placeholder="Black, White, Pink, Navy"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                />
                <span className="mt-1 block text-xs text-gray-400">Separate colors with commas</span>
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-semibold">Available Age Groups</span>
                <input
                  type="text"
                  value={form.age_groups}
                  onChange={(event) => updateField("age_groups", event.target.value)}
                  placeholder="0–1 Years, 1–2 Years, Adult"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
                />
                <span className="mt-1 block text-xs text-gray-400">Separate age groups with commas</span>
              </label>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
                            <div>
                <span className="mb-2 block text-sm font-semibold">Product Images</span>
                <label className="mt-2 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-4 text-center hover:border-[#873b5a]">
                  <ImagePlus size={24} className="text-[#873b5a]" />
                  <span className="text-sm font-semibold">Choose multiple product images</span>
                  <span className="text-xs text-gray-400">JPG, PNG, WebP, AVIF, GIF, SVG, BMP, ICO - Maximum 50 MB each</span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.jfif,.png,.webp,.avif,.gif,.apng,.svg,.bmp,.dib,.ico,image/jpeg,image/png,image/webp,image/avif,image/gif,image/apng,image/svg+xml,image/bmp,image/x-icon"
                    className="sr-only"
                    onChange={(event) => selectImageFiles(Array.from(event.target.files ?? []))}
                  />
                </label>
                {form.image_url && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-semibold text-gray-500">Main product image</p>
                    <img src={form.image_url} alt="Main product" className="h-20 w-20 rounded-lg border border-gray-200 object-cover" />
                  </div>
                )}
                {existingGalleryUrls.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-semibold text-gray-500">Existing gallery images (main, reorder or remove)</p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {existingGalleryUrls.map((url, index) => (
                        <div key={`${url}-${index}`} className="rounded-xl border border-gray-200 bg-white p-2">
                          <img src={url} alt={`Product gallery ${index + 1}`} className="aspect-square w-full rounded-lg object-cover" />
                          <div className="mt-2 flex items-center justify-between gap-1">
                            <button type="button" onClick={() => setMainExistingImage(url)} className={`text-[10px] font-bold ${form.image_url === url ? "text-green-700" : "text-[#873b5a]"}`}>
                              {form.image_url === url ? "MAIN" : "Set main"}
                            </button>
                            <div className="flex gap-1">
                              <button type="button" aria-label="Move image earlier" onClick={() => moveExistingGalleryImage(index, -1)} disabled={index === 0} className="rounded border px-1.5 text-xs disabled:opacity-30">←</button>
                              <button type="button" aria-label="Move image later" onClick={() => moveExistingGalleryImage(index, 1)} disabled={index === existingGalleryUrls.length - 1} className="rounded border px-1.5 text-xs disabled:opacity-30">→</button>
                              <button type="button" aria-label="Remove image" onClick={() => removeExistingGalleryImage(url)} className="rounded border border-red-100 px-1.5 text-xs text-red-600">×</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {selectedFiles.length > 0 && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold text-gray-600">Selected images ({selectedFiles.length})</p>
                      <button type="button" onClick={() => { setSelectedFiles([]); clearSelectedImagePreviews(); setUploadProgress(0) }} className="text-xs font-semibold text-red-600 hover:underline">
                        Remove selected images
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {selectedPreviews.map((preview, index) => (
                        <div key={`${selectedFiles[index]?.name ?? index}-${index}`} className="relative">
                          <img src={preview} alt={`New product image ${index + 1}`} className="aspect-square w-full rounded-lg border border-gray-200 object-cover" />
                          {index === 0 && (
                            <span className="absolute left-1 top-1 rounded bg-[#873b5a] px-1.5 py-0.5 text-[9px] font-bold text-white">MAIN OPTION</span>
                          )}
                        </div>
                      ))}
                    </div>
                    {uploadProgress > 0 && (
                      <div className="mt-3">
                        <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                          <div className="h-full bg-[#873b5a] transition-all" style={{ width: `${uploadProgress}%` }} />
                        </div>
                        <p className="mt-1 text-right text-[10px] font-bold text-gray-500">{uploadProgress}% uploaded</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4 rounded-xl bg-gray-50 p-4">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) => updateField("is_active", event.target.checked)}
                    className="h-4 w-4 accent-[#873b5a]"
                  />
                  Active Product
                </label>
                <p className="pl-7 text-xs text-gray-500">
                  Active products can be displayed on the public storefront.
                </p>

                <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(event) => updateField("is_featured", event.target.checked)}
                    className="h-4 w-4 accent-[#873b5a]"
                  />
                  Featured Product
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-5">
              <button
                type="submit"
                disabled={saving || uploading || categories.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#873b5a] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#6f2e49] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {editingId ? <Pencil size={16} /> : <Plus size={17} />}
                {uploading ? "Uploading image..." : saving ? "Saving..." : editingId ? "Update Product" : "Add Product"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Clear Form
              </button>
            </div>

            {categories.length === 0 && (
              <p className="text-sm text-amber-700">
                Create an active category before adding products.
              </p>
            )}
          </form>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold">All Products</h2>
              <p className="mt-1 text-sm text-gray-500">
                {products.length} products in your catalogue
              </p>
            </div>

            <label className="flex h-11 min-w-[230px] items-center gap-2 rounded-xl border border-gray-200 px-3">
              <Search size={17} className="text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products or SKU"
                className="min-w-0 flex-1 text-sm outline-none"
              />
            </label>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-gray-500">Loading products...</p>
          ) : visibleProducts.length === 0 ? (
            <div className="rounded-xl bg-gray-50 px-4 py-12 text-center">
              <p className="font-semibold text-gray-700">No products found</p>
              <p className="mt-1 text-sm text-gray-500">
                Add a product using the form above.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleProducts.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-gray-400">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-gray-900">{product.name}</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      {categoryName(product.category_id)} · {subcategoryName(product.subcategory_id)}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      SKU: {product.sku || "—"} · Slug: {product.slug}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#873b5a]">
                        ৳{Number(product.price).toLocaleString("en-BD")}
                      </span>
                      {product.compare_at_price !== null && (
                        <span className="text-xs text-gray-400 line-through">
                          ৳{Number(product.compare_at_price).toLocaleString("en-BD")}
                        </span>
                      )}
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${product.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                        {product.is_active ? "ACTIVE" : "INACTIVE"}
                      </span>
                      {product.is_featured && (
                        <span className="rounded-full bg-pink-50 px-2 py-1 text-[10px] font-bold text-[#873b5a]">
                          FEATURED
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                      aria-label={`Edit ${product.name}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold hover:border-[#873b5a] hover:text-[#873b5a]"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void duplicateProduct(product)}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold hover:border-[#873b5a] hover:text-[#873b5a]"
                    >
                      <Plus size={14} />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleProduct(product)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold hover:border-[#873b5a] hover:text-[#873b5a]"
                    >
                      {product.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteProduct(product)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}