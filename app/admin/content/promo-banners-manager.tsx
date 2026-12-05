"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Trash2,
  Power,
} from "lucide-react"

type BannerKey = "new_arrivals" | "trending_products"

type PromoImage = {
  id: string
  banner_key: BannerKey
  image_url: string
  storage_path: string
  alt_text: string
  target_category: string
  is_active: boolean
  sort_order: number
  created_at: string
}

type Category = {
  id: string
  name: string
}

const GROUPS: { key: BannerKey; title: string; description: string }[] = [
  {
    key: "new_arrivals",
    title: "New Arrivals Banner",
    description: "নতুন পণ্যের প্রচারের জন্য",
  },
  {
    key: "trending_products",
    title: "Trending Products Banner",
    description: "জনপ্রিয় পণ্যের প্রচারের জন্য",
  },
]

const BUCKET = "shazz-promo-banners"
const MAX_FILE_SIZE = 10 * 1024 * 1024

function safeFileName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9.-]+/g, "-")
}

export default function PromoBannersManager() {
  const supabase = useMemo(() => createClient(), [])

  const [images, setImages] = useState<PromoImage[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [files, setFiles] = useState<Record<BannerKey, File[]>>({
    new_arrivals: [],
    trending_products: [],
  })
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState<BannerKey | null>(null)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const loadData = useCallback(async () => {
    setError("")

    const [imageResult, categoryResult] = await Promise.all([
      supabase
        .from("shazz_promo_banner_images")
        .select("*")
        .order("banner_key", { ascending: true })
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),

      supabase
        .from("categories")
        .select("id, name")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
    ])

    if (imageResult.error) {
      setError(`Promo Banner loading failed: ${imageResult.error.message}`)
    } else {
      setImages((imageResult.data ?? []) as PromoImage[])
    }

    if (categoryResult.error) {
      setError((previous) =>
        previous
          ? `${previous} | Category loading failed: ${categoryResult.error.message}`
          : `Category loading failed: ${categoryResult.error.message}`
      )
    } else {
      setCategories((categoryResult.data ?? []) as Category[])
    }

    setLoading(false)
  }, [supabase])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function selectFiles(key: BannerKey, selected: FileList | null) {
    if (!selected) return

    const chosen = Array.from(selected)

    const invalid = chosen.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > MAX_FILE_SIZE
    )

    if (invalid) {
      setError(
        `${invalid.name}: শুধু JPG, PNG বা WebP ছবি গ্রহণযোগ্য। সর্বোচ্চ 10 MB।`
      )
      return
    }

    setError("")
    setSuccess("")
    setFiles((previous) => ({ ...previous, [key]: chosen }))
  }

  async function uploadImages(key: BannerKey) {
    const selected = files[key]

    if (!selected.length) {
      setError("প্রথমে ছবি নির্বাচন করো।")
      return
    }

    if (!categories.length) {
      setError("আগে একটি Active Category তৈরি করতে হবে।")
      return
    }

    setUploading(key)
    setError("")
    setSuccess("")

    let uploadedCount = 0

    try {
      const existing = images.filter((image) => image.banner_key === key)
      let nextOrder =
        existing.length > 0
          ? Math.max(...existing.map((image) => image.sort_order)) + 1
          : 0

      for (const file of selected) {
        const path = `${key}/${crypto.randomUUID()}-${safeFileName(file.name)}`

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
          })

        if (uploadError) {
          throw new Error(`${file.name}: ${uploadError.message}`)
        }

        const { data: publicData } = supabase.storage
          .from(BUCKET)
          .getPublicUrl(path)

        const { error: insertError } = await supabase
          .from("shazz_promo_banner_images")
          .insert({
            banner_key: key,
            image_url: publicData.publicUrl,
            storage_path: path,
            alt_text: file.name.replace(/\.[^.]+$/, ""),
            target_category: categories[0].name,
            is_active: true,
            sort_order: nextOrder,
          })

        if (insertError) {
          await supabase.storage.from(BUCKET).remove([path])
          throw new Error(`${file.name}: ${insertError.message}`)
        }

        nextOrder += 1
        uploadedCount += 1
      }

      setFiles((previous) => ({ ...previous, [key]: [] }))
      setSuccess(`${uploadedCount}টি ছবি সফলভাবে Upload হয়েছে।`)
      await loadData()
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "ছবি Upload করা যায়নি।"
      )
    } finally {
      setUploading(null)
    }
  }

  async function toggleActive(image: PromoImage) {
    setWorkingId(image.id)
    setError("")
    setSuccess("")

    const { error: updateError } = await supabase
      .from("shazz_promo_banner_images")
      .update({
        is_active: !image.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", image.id)

    if (updateError) {
      setError(updateError.message)
    } else {
      setImages((previous) =>
        previous.map((item) =>
          item.id === image.id
            ? { ...item, is_active: !item.is_active }
            : item
        )
      )
      setSuccess("Banner status পরিবর্তন হয়েছে।")
    }

    setWorkingId(null)
  }

  async function changeCategory(image: PromoImage, category: string) {
    setWorkingId(image.id)
    setError("")
    setSuccess("")

    const { error: updateError } = await supabase
      .from("shazz_promo_banner_images")
      .update({
        target_category: category,
        updated_at: new Date().toISOString(),
      })
      .eq("id", image.id)

    if (updateError) {
      setError(updateError.message)
    } else {
      setImages((previous) =>
        previous.map((item) =>
          item.id === image.id
            ? { ...item, target_category: category }
            : item
        )
      )
      setSuccess("Banner-এর Category Destination পরিবর্তন হয়েছে।")
    }

    setWorkingId(null)
  }

  async function deleteImage(image: PromoImage) {
    if (!window.confirm("এই Promo Banner ছবিটি Delete করতে চাও?")) return

    setWorkingId(image.id)
    setError("")
    setSuccess("")

    const { error: deleteError } = await supabase
      .from("shazz_promo_banner_images")
      .delete()
      .eq("id", image.id)

    if (deleteError) {
      setError(deleteError.message)
      setWorkingId(null)
      return
    }

    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([image.storage_path])

    setImages((previous) =>
      previous.filter((item) => item.id !== image.id)
    )

    if (storageError) {
      setError(
        `Database থেকে সরানো হয়েছে, কিন্তু Storage থেকে সরানো যায়নি: ${storageError.message}`
      )
    } else {
      setSuccess("Promo Banner ছবি Delete হয়েছে।")
    }

    setWorkingId(null)
  }

  return (
    <section className="mt-10 space-y-7">
      <div className="border-b border-gray-200 pb-5">
        <h2 className="text-2xl font-extrabold tracking-tight">
          Promo Banner Management
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
          New Arrivals এবং Trending Products-এর জন্য আলাদা ছবি Upload,
          Category Link ও Active Status নিয়ন্ত্রণ করো।
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      {GROUPS.map((group) => {
        const groupImages = images.filter(
          (image) => image.banner_key === group.key
        )

        return (
          <div
            key={group.key}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold">{group.title}</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {group.description}
                </p>
              </div>

              <span className="rounded-full bg-pink-50 px-3 py-1.5 text-xs font-bold text-pink-700">
                {groupImages.length} Slides
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4">
              <label className="mb-2 block text-sm font-bold text-gray-700">
                এক বা একাধিক ছবি নির্বাচন করো
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(event) =>
                  selectFiles(group.key, event.target.files)
                }
                className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#873b5a] file:px-4 file:py-2.5 file:font-semibold file:text-white"
              />

              {files[group.key].length > 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  {files[group.key].length}টি ছবি নির্বাচিত
                </p>
              )}

              <button
                type="button"
                disabled={
                  uploading !== null || files[group.key].length === 0
                }
                onClick={() => void uploadImages(group.key)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#873b5a] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#6f2f49] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading === group.key ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <ImagePlus size={17} />
                )}
                Upload Images
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groupImages.map((image) => (
                <div
                  key={image.id}
                  className="overflow-hidden rounded-xl border border-gray-200"
                >
                  <div className="relative aspect-[3.5/1] bg-gray-100">
                    <img
                      src={image.image_url}
                      alt={image.alt_text}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute right-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        image.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {image.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </div>

                  <div className="space-y-3 p-3">
                    <p className="truncate text-xs font-semibold text-gray-600">
                      {image.alt_text}
                    </p>

                    <label className="block text-xs font-bold text-gray-600">
                      Click Destination
                    </label>

                    <select
                      value={image.target_category}
                      disabled={workingId === image.id}
                      onChange={(event) =>
                        void changeCategory(image, event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                    >
                      {categories.map((category) => (
                        <option key={category.id} value={category.name}>
                          {category.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={workingId === image.id}
                        onClick={() => void toggleActive(image)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        <Power size={14} />
                        {image.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        type="button"
                        disabled={workingId === image.id}
                        onClick={() => void deleteImage(image)}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        aria-label="Delete image"
                      >
                        {workingId === image.id ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {!loading && groupImages.length === 0 && (
              <p className="mt-5 rounded-xl bg-gray-50 p-5 text-center text-sm text-gray-500">
                এখনো কোনো ছবি Upload করা হয়নি।
              </p>
            )}
          </div>
        )
      })}

      <button
        type="button"
        onClick={() => {
          setLoading(true)
          void loadData()
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50"
      >
        <RefreshCw size={16} />
        Refresh Banners
      </button>
    </section>
  )
}