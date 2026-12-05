"use client"

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import {
  CheckCircle2,
  CircleAlert,
  FolderTree,
  ImagePlus,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"

type Category = {
  id: string
  name: string
  slug: string
  description: string | null
  image_url: string | null
  is_active: boolean
  sort_order: number
  created_at?: string
}

type Subcategory = {
  id: string
  category_id: string
  name: string
  slug: string
  image_url: string | null
  is_active: boolean
  sort_order: number
}

const emptyCategory = {
  name: "",
  description: "",
  sort_order: "0",
}

const emptySubcategory = {
  name: "",
  sort_order: "0",
}

function makeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function safeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.-]+/g, "-")
}

export default function CategoriesManager() {
  const supabase = useMemo(() => createClient(), [])
  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<Subcategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [search, setSearch] = useState("")

  const [editingId, setEditingId] = useState<string | null>(null)
  const [categoryForm, setCategoryForm] = useState(emptyCategory)
  const [categoryImage, setCategoryImage] = useState<File | null>(null)
  const [currentImage, setCurrentImage] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState("")
  const [editingSubcategoryId, setEditingSubcategoryId] = useState<string | null>(null)
  const [subcategoryForm, setSubcategoryForm] = useState(emptySubcategory)
  const [subcategoryImage, setSubcategoryImage] = useState<File | null>(null)
  const [currentSubcategoryImage, setCurrentSubcategoryImage] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError("")

    const [categoryResult, subcategoryResult] = await Promise.all([
      supabase
        .from("categories")
        .select("id,name,slug,description,image_url,is_active,sort_order,created_at")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("subcategories")
        .select("id,category_id,name,slug,image_url,is_active,sort_order")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ])

    if (categoryResult.error) {
      setError(`Could not load categories: ${categoryResult.error.message}`)
      setLoading(false)
      return
    }

    if (subcategoryResult.error) {
      setError(`Could not load subcategories: ${subcategoryResult.error.message}`)
      setLoading(false)
      return
    }

    const categoryRows = (categoryResult.data ?? []) as Category[]
    setCategories(categoryRows)
    setSubcategories((subcategoryResult.data ?? []) as Subcategory[])

    if (!selectedCategory && categoryRows.length > 0) {
      setSelectedCategory(categoryRows[0].id)
    } else if (selectedCategory && !categoryRows.some((item) => item.id === selectedCategory)) {
      setSelectedCategory(categoryRows[0]?.id ?? "")
    }

    setLoading(false)
  }, [supabase, selectedCategory])

  useEffect(() => {
    // Initial data loading is intentional for this management screen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadData()
  }, [loadData])

  async function uploadImage(file: File, folder: string) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"]

    if (!allowedTypes.includes(file.type)) {
      throw new Error("Please select a JPG, PNG, WebP or AVIF image.")
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image size must be 5 MB or less.")
    }

    const path = `${folder}/${crypto.randomUUID()}-${safeFileName(file.name)}`
    const { error: uploadError } = await supabase.storage
      .from("shazz-category-images")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      })

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`)
    }

    const { data } = supabase.storage
      .from("shazz-category-images")
      .getPublicUrl(path)

    return data.publicUrl
  }

  function resetCategoryForm() {
    setEditingId(null)
    setCategoryForm(emptyCategory)
    setCategoryImage(null)
    setCurrentImage(null)
  }

  function startEditCategory(category: Category) {
    setEditingId(category.id)
    setCategoryForm({
      name: category.name,
      description: category.description ?? "",
      sort_order: String(category.sort_order ?? 0),
    })
    setCurrentImage(category.image_url)
    setCategoryImage(null)
    setError("")
    setSuccess("")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSuccess("")

    const name = categoryForm.name.trim()
    const slug = makeSlug(name)

    if (!name || !slug) {
      setError("Enter a category name using English letters or numbers to create its URL slug.")
      return
    }

    setSaving(true)

    try {
      let imageUrl = currentImage

      if (categoryImage) {
        imageUrl = await uploadImage(categoryImage, "categories")
      }

      const payload = {
        name,
        slug,
        description: categoryForm.description.trim() || null,
        image_url: imageUrl,
        sort_order: Math.max(0, Number(categoryForm.sort_order) || 0),
      }

      const result = editingId
        ? await supabase.from("categories").update(payload).eq("id", editingId)
        : await supabase.from("categories").insert(payload)

      if (result.error) {
        throw new Error(result.error.message)
      }

      setSuccess(editingId ? "Category updated successfully." : "Category created successfully.")
      resetCategoryForm()
      await loadData()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save category.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteCategory(category: Category) {
    const confirmed = window.confirm(
      `Delete "${category.name}"? Its subcategories will also be deleted. Categories linked to products cannot be deleted.`
    )
    if (!confirmed) return

    setError("")
    setSuccess("")

    const { error: deleteError } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id)

    if (deleteError) {
      setError(`Could not delete category. It may be linked to existing products. ${deleteError.message}`)
      return
    }

    if (editingId === category.id) resetCategoryForm()
    setSuccess("Category deleted successfully.")
    await loadData()
  }

  async function toggleCategory(category: Category) {
    setError("")
    setSuccess("")

    const { error: updateError } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess(`"${category.name}" is now ${category.is_active ? "inactive" : "active"}.`)
    await loadData()
  }

  function startEditSubcategory(item: Subcategory) {
    setSelectedCategory(item.category_id)
    setEditingSubcategoryId(item.id)
    setSubcategoryForm({
      name: item.name,
      sort_order: String(item.sort_order ?? 0),
    })
    setCurrentSubcategoryImage(item.image_url)
    setSubcategoryImage(null)
    setError("")
    setSuccess("")
  }

  function resetSubcategoryForm() {
    setEditingSubcategoryId(null)
    setSubcategoryForm(emptySubcategory)
    setSubcategoryImage(null)
    setCurrentSubcategoryImage(null)
  }

  async function saveSubcategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSuccess("")

    const name = subcategoryForm.name.trim()
    const slug = makeSlug(name)

    if (!selectedCategory) {
      setError("Select a category first.")
      return
    }

    if (!name || !slug) {
      setError("Enter a valid subcategory name using English letters or numbers.")
      return
    }

    setSaving(true)

    try {
      let imageUrl = currentSubcategoryImage

      if (subcategoryImage) {
        imageUrl = await uploadImage(subcategoryImage, "subcategories")
      }

      const payload = {
        category_id: selectedCategory,
        name,
        slug,
        image_url: imageUrl,
        sort_order: Math.max(0, Number(subcategoryForm.sort_order) || 0),
      }

      const result = editingSubcategoryId
        ? await supabase.from("subcategories").update(payload).eq("id", editingSubcategoryId)
        : await supabase.from("subcategories").insert(payload)

      if (result.error) {
        throw new Error(result.error.message)
      }

      setSuccess(editingSubcategoryId ? "Subcategory updated successfully." : "Subcategory created successfully.")
      resetSubcategoryForm()
      await loadData()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save subcategory.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteSubcategory(item: Subcategory) {
    if (!window.confirm(`Delete subcategory "${item.name}"?`)) return

    setError("")
    setSuccess("")

    const { error: deleteError } = await supabase
      .from("subcategories")
      .delete()
      .eq("id", item.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    if (editingSubcategoryId === item.id) resetSubcategoryForm()
    setSuccess("Subcategory deleted successfully.")
    await loadData()
  }

  async function toggleSubcategory(item: Subcategory) {
    setError("")
    setSuccess("")

    const { error: updateError } = await supabase
      .from("subcategories")
      .update({ is_active: !item.is_active })
      .eq("id", item.id)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess(`"${item.name}" status updated.`)
    await loadData()
  }

  const filteredCategories = categories.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  )

  const visibleSubcategories = subcategories.filter(
    (item) => item.category_id === selectedCategory
  )

  const activeCount = categories.filter((item) => item.is_active).length

  return (
    <div className="space-y-7">
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Categories", value: categories.length, icon: FolderTree },
          { label: "Active Categories", value: activeCount, icon: CheckCircle2 },
          { label: "Total Subcategories", value: subcategories.length, icon: Layers3 },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-500">{stat.label}</p>
                <Icon size={20} className="text-[#873b5a]" />
              </div>
              <p className="mt-3 text-3xl font-extrabold">{stat.value}</p>
            </div>
          )
        })}
      </section>

      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
          <button type="button" onClick={() => setError("")} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={19} className="shrink-0" />
          <p>{success}</p>
          <button type="button" onClick={() => setSuccess("")} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">
              {editingId ? "Edit Category" : "Create New Category"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Add category details, image and display position.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={resetCategoryForm} className="rounded-lg px-3 py-2 text-xs font-bold text-gray-500 hover:bg-gray-100">
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={saveCategory} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="md:col-span-1 xl:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Category Name *</label>
            <input
              required
              value={categoryForm.name}
              onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })}
              placeholder="e.g. Women"
              className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-[#873b5a] focus:ring-2 focus:ring-[#873b5a]/10"
            />
            <p className="mt-2 text-xs text-gray-400">
              URL slug: {makeSlug(categoryForm.name) || "category-name"}
            </p>
          </div>

          <div className="md:col-span-1 xl:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Display Order</label>
            <input
              type="number"
              min="0"
              value={categoryForm.sort_order}
              onChange={(event) => setCategoryForm({ ...categoryForm, sort_order: event.target.value })}
              className="h-12 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-[#873b5a]"
            />
            <p className="mt-2 text-xs text-gray-400">Smaller numbers appear first.</p>
          </div>

          <div className="md:col-span-2 xl:col-span-4">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Description</label>
            <textarea
              rows={3}
              value={categoryForm.description}
              onChange={(event) => setCategoryForm({ ...categoryForm, description: event.target.value })}
              placeholder="Write a short category description..."
              className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#873b5a]"
            />
          </div>

          <div className="md:col-span-2 xl:col-span-4">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Category Image</label>
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-5 text-center transition hover:border-[#873b5a] hover:bg-[#faf5f7]">
              {categoryImage ? (
                <>
                  <UploadCloud size={23} className="text-[#873b5a]" />
                  <span className="mt-2 text-sm font-bold text-gray-800">{categoryImage.name}</span>
                  <span className="mt-1 text-xs text-gray-400">Click to choose another image</span>
                </>
              ) : currentImage ? (
                <>
                  <img src={currentImage} alt="Current category" className="mb-2 h-16 w-16 rounded-lg object-cover" />
                  <span className="text-xs font-semibold text-gray-600">Current image · Choose to replace</span>
                </>
              ) : (
                <>
                  <ImagePlus size={25} className="text-[#873b5a]" />
                  <span className="mt-2 text-sm font-bold text-gray-700">Upload category image</span>
                  <span className="mt-1 text-xs text-gray-400">JPG, PNG, WebP or AVIF · Max 5 MB</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(event) => setCategoryImage(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="md:col-span-2 xl:col-span-4">
            <button
              type="submit"
              disabled={saving}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#873b5a] px-5 text-sm font-bold text-white transition hover:bg-[#702d49] disabled:opacity-60 sm:w-auto"
            >
              {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Plus size={18} />}
              {saving ? "Saving..." : editingId ? "Save Category Changes" : "Create Category"}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-lg font-extrabold">All Categories</h2>
            <p className="mt-1 text-sm text-gray-500">Manage visibility, order and category details.</p>
          </div>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1 sm:w-56">
              <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories..."
                className="h-10 w-full rounded-xl border border-gray-200 pl-9 pr-3 text-sm outline-none focus:border-[#873b5a]"
              />
            </div>
            <button type="button" onClick={() => void loadData()} className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:border-[#873b5a] hover:text-[#873b5a]" aria-label="Refresh categories">
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
            <LoaderCircle size={20} className="animate-spin text-[#873b5a]" />
            Loading categories...
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="p-12 text-center">
            <FolderTree size={35} className="mx-auto text-gray-300" />
            <p className="mt-3 font-bold text-gray-700">No categories found</p>
            <p className="mt-1 text-sm text-gray-400">Create your first category using the form above.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredCategories.map((category) => (
              <div key={category.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  {category.image_url ? (
                    <img src={category.image_url} alt={category.name} className="h-16 w-16 shrink-0 rounded-xl border border-gray-100 object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#faf1f5] text-[#873b5a]">
                      <FolderTree size={24} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-gray-900">{category.name}</h3>
                    <p className="mt-1 truncate text-xs text-gray-400">/{category.slug}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      Order: {category.sort_order} · {subcategories.filter((item) => item.category_id === category.id).length} subcategories
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleCategory(category)}
                    className={`rounded-full px-3 py-2 text-xs font-bold ${category.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}
                  >
                    {category.is_active ? "Active" : "Inactive"}
                  </button>
                  <button type="button" onClick={() => startEditCategory(category)} className="flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-xs font-bold text-gray-600 hover:border-[#873b5a] hover:text-[#873b5a]">
                    <Pencil size={14} /> Edit
                  </button>
                  <button type="button" onClick={() => void deleteCategory(category)} className="flex h-9 items-center gap-2 rounded-lg border border-red-100 px-3 text-xs font-bold text-red-600 hover:bg-red-50">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#faf1f5] text-[#873b5a]">
            <Layers3 size={21} />
          </div>
          <div>
            <h2 className="text-lg font-extrabold">Subcategories Management</h2>
            <p className="mt-1 text-sm text-gray-500">Create subcategories under a parent category.</p>
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-2 block text-sm font-semibold text-gray-700">Parent Category</label>
          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value)
              resetSubcategoryForm()
            }}
            className="h-12 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm outline-none focus:border-[#873b5a] sm:max-w-md"
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>

        <form onSubmit={saveSubcategory} className="grid gap-4 rounded-xl bg-gray-50 p-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">Subcategory Name *</label>
            <input
              required
              value={subcategoryForm.name}
              onChange={(event) => setSubcategoryForm({ ...subcategoryForm, name: event.target.value })}
              placeholder="e.g. Dresses"
              className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#873b5a]"
            />
            <p className="mt-1 text-xs text-gray-400">Slug: {makeSlug(subcategoryForm.name) || "subcategory-name"}</p>
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">Display Order</label>
            <input
              type="number"
              min="0"
              value={subcategoryForm.sort_order}
              onChange={(event) => setSubcategoryForm({ ...subcategoryForm, sort_order: event.target.value })}
              className="h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#873b5a]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-gray-700">Subcategory Image (optional)</label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-white p-3 text-sm text-gray-500 hover:border-[#873b5a]">
              <ImagePlus size={19} className="text-[#873b5a]" />
              {subcategoryImage?.name ?? (currentSubcategoryImage ? "Current image · Choose to replace" : "Choose image · Max 5 MB")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(event) => setSubcategoryImage(event.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <button
              type="submit"
              disabled={saving || !selectedCategory}
              className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#873b5a] px-5 text-sm font-bold text-white hover:bg-[#702d49] disabled:opacity-50"
            >
              {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Plus size={17} />}
              {editingSubcategoryId ? "Save Subcategory" : "Add Subcategory"}
            </button>
            {editingSubcategoryId && (
              <button type="button" onClick={resetSubcategoryForm} className="flex h-11 items-center rounded-lg border border-gray-200 px-4 text-sm font-bold text-gray-600 hover:bg-white">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="mt-5">
          {!selectedCategory ? (
            <p className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">Select a parent category to view its subcategories.</p>
          ) : visibleSubcategories.length === 0 ? (
            <p className="rounded-xl bg-gray-50 p-6 text-center text-sm text-gray-500">No subcategories in this category yet.</p>
          ) : (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-100">
              {visibleSubcategories.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="h-11 w-11 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#faf1f5] text-[#873b5a]">
                        <Layers3 size={18} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                      <p className="text-xs text-gray-400">/{item.slug} · Order {item.sort_order}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => void toggleSubcategory(item)} className={`rounded-full px-3 py-2 text-xs font-bold ${item.is_active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                      {item.is_active ? "Active" : "Inactive"}
                    </button>
                    <button type="button" onClick={() => startEditSubcategory(item)} aria-label={`Edit ${item.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 hover:border-[#873b5a] hover:text-[#873b5a]">
                      <Pencil size={15} />
                    </button>
                    <button type="button" onClick={() => void deleteSubcategory(item)} aria-label={`Delete ${item.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 hover:bg-red-50">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <p className="text-center text-xs text-gray-400">
        SHAZZ Fashion · Category data is managed securely through Supabase.
      </p>
    </div>
  )
}