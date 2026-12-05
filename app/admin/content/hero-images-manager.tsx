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

type HeroImage = {
  id: string
  image_url: string
  storage_path: string
  alt_text: string
  is_active: boolean
  sort_order: number
  created_at: string
}

const MAX_FILE_SIZE = 50 * 1024 * 1024
const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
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

function safeFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9.-]+/g, "-")
}

export default function HeroImagesManager() {
  const supabase = useMemo(() => createClient(), [])

  const [images, setImages] = useState<HeroImage[]>([])
  const [file, setFile] = useState<File | null>(null)
  const [altText, setAltText] = useState("SHAZZ Fashion collection")
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  const fetchImages = useCallback(() => {
    return supabase
      .from("shazz_hero_images")
      .select("id, image_url, storage_path, alt_text, is_active, sort_order, created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
  }, [supabase])

  const loadImages = useCallback(async () => {
    const { data, error: loadError } = await fetchImages()

    if (loadError) {
      setError(`Could not load Hero Images: ${loadError.message}`)
      setLoading(false)
      return
    }

    setImages((data ?? []) as HeroImage[])
    setLoading(false)
  }, [fetchImages])

  const refreshImages = useCallback(async () => {
    setLoading(true)
    setError("")
    await loadImages()
  }, [loadImages])

  useEffect(() => {
    let cancelled = false

    void fetchImages().then(
      ({ data, error: loadError }) => {
        if (cancelled) return

        if (loadError) {
          setError(`Could not load Hero Images: ${loadError.message}`)
        } else {
          setImages((data ?? []) as HeroImage[])
        }

        setLoading(false)
      },
      (loadError: unknown) => {
        if (cancelled) return

        setError(
          `Could not load Hero Images: ${
            loadError instanceof Error ? loadError.message : "Unexpected error."
          }`
        )
        setLoading(false)
      }
    )

    return () => {
      cancelled = true
    }
  }, [fetchImages])

  async function handleUpload() {
    setError("")
    setSuccess("")

    if (!file) {
      setError("Please choose an image first.")
      return
    }

    const fileExtension = file.name.split(".").pop()?.toLowerCase() ?? ""
    const detectedContentType = CONTENT_TYPE_BY_EXTENSION[fileExtension]

    if (!detectedContentType) {
      setError("Supported formats: JPG, JPEG, JFIF, PNG, WebP, AVIF, GIF, APNG, SVG, BMP and ICO.")
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image size must not exceed 5 MB.")
      return
    }

    setUploading(true)

    const path = `homepage/${crypto.randomUUID()}-${safeFileName(file.name)}`

    try {
      const { error: uploadError } = await supabase.storage
        .from("shazz-hero-images")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: CONTENT_TYPE_BY_EXTENSION[fileExtension],
        })

      if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`)
      }

      const { data: publicData } = supabase.storage
        .from("shazz-hero-images")
        .getPublicUrl(path)

      const { error: insertError } = await supabase
        .from("shazz_hero_images")
        .insert({
          image_url: publicData.publicUrl,
          storage_path: path,
          alt_text: altText.trim() || "SHAZZ Fashion collection",
          is_active: true,
          sort_order: images.length,
        })

      if (insertError) {
        await supabase.storage.from("shazz-hero-images").remove([path])
        throw new Error(`Database save failed: ${insertError.message}`)
      }

      setFile(null)
      setSuccess("Hero image uploaded and activated successfully.")

      const input = document.getElementById("shazz-hero-file") as HTMLInputElement | null
      if (input) input.value = ""

      await refreshImages()
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed."
      )
    } finally {
      setUploading(false)
    }
  }

  async function toggleActive(image: HeroImage) {
    setError("")
    setSuccess("")
    setWorkingId(image.id)

    const { error: updateError } = await supabase
      .from("shazz_hero_images")
      .update({ is_active: !image.is_active })
      .eq("id", image.id)

    if (updateError) {
      setError(`Could not update image: ${updateError.message}`)
    } else {
      setSuccess("Hero image status updated.")
      await refreshImages()
    }

    setWorkingId(null)
  }

  async function deleteImage(image: HeroImage) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this Hero Image?"
    )

    if (!confirmed) return

    setError("")
    setSuccess("")
    setWorkingId(image.id)

    const { error: deleteError } = await supabase
      .from("shazz_hero_images")
      .delete()
      .eq("id", image.id)

    if (deleteError) {
      setError(`Could not delete image record: ${deleteError.message}`)
      setWorkingId(null)
      return
    }

    const { error: storageError } = await supabase.storage
      .from("shazz-hero-images")
      .remove([image.storage_path])

    if (storageError) {
      setError(`Image record deleted, but Storage cleanup failed: ${storageError.message}`)
    } else {
      setSuccess("Hero image and its stored file were deleted.")
    }

    await refreshImages()
    setWorkingId(null)
  }

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#873b5a]/10 text-[#873b5a]">
            <ImagePlus size={21} />
          </div>

          <div>
            <h3 className="font-bold">Upload Homepage Hero Image</h3>
            <p className="text-xs text-gray-500">
              JPG, PNG, WebP or AVIF · Maximum 5 MB
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-sm font-semibold text-gray-700">
            Choose image
            <input
              id="shazz-hero-file"
              type="file"
              accept=".jpg,.jpeg,.jfif,.png,.webp,.avif,.gif,.apng,.svg,.bmp,.dib,.ico,image/jpeg,image/png,image/webp,image/avif,image/gif,image/apng,image/svg+xml,image/bmp,image/x-icon"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="mt-2 block w-full rounded-xl border border-gray-200 bg-white p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#873b5a]/10 file:px-3 file:py-2 file:font-semibold file:text-[#873b5a]"
            />
          </label>

          <label className="block text-sm font-semibold text-gray-700">
            Image description
            <input
              value={altText}
              onChange={(event) => setAltText(event.target.value)}
              maxLength={160}
              placeholder="SHAZZ Fashion collection"
              className="mt-2 h-[48px] w-full rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-[#873b5a]"
            />
          </label>

          <button
            type="button"
            disabled={!file || uploading}
            onClick={() => void handleUpload()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#873b5a] px-6 text-sm font-bold text-white transition hover:bg-[#6f2e49] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <ImagePlus size={17} />
            )}
            {uploading ? "Uploading..." : "Upload Image"}
          </button>
        </div>

        {file && (
          <p className="mt-3 text-xs text-gray-500">
            Selected: {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        )}
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold">Saved Hero Images</h3>
            <p className="mt-1 text-sm text-gray-500">
              {images.length} image{images.length === 1 ? "" : "s"} saved · Active images appear on the homepage
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshImages()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 hover:border-[#873b5a] hover:text-[#873b5a]"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-40 items-center justify-center rounded-2xl border border-gray-200 bg-white text-sm text-gray-500">
            <LoaderCircle size={20} className="mr-2 animate-spin" />
            Loading Hero Images...
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
            <ImagePlus size={34} className="mx-auto text-gray-300" />
            <p className="mt-3 font-bold text-gray-700">No Hero Images yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Upload your first image above.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((image) => (
              <article
                key={image.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
              >
                <div className="relative aspect-[1.3/1] bg-gray-100">
                  <img
                    src={image.image_url}
                    alt={image.alt_text}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                    style={{ filter: "brightness(1.07) contrast(1.08) saturate(1.12)" }}
                  />

                  <span
                    className={`absolute left-3 top-3 rounded-full px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      image.is_active
                        ? "bg-green-600 text-white"
                        : "bg-gray-900/75 text-white"
                    }`}
                  >
                    {image.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="space-y-4 p-4">
                  <p className="truncate text-sm font-semibold text-gray-800">
                    {image.alt_text}
                  </p>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={workingId === image.id}
                      onClick={() => void toggleActive(image)}
                      className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition disabled:opacity-50 ${
                        image.is_active
                          ? "border border-gray-200 text-gray-700 hover:border-[#873b5a] hover:text-[#873b5a]"
                          : "bg-[#873b5a] text-white hover:bg-[#6f2e49]"
                      }`}
                    >
                      <Power size={14} />
                      {image.is_active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      disabled={workingId === image.id}
                      onClick={() => void deleteImage(image)}
                      aria-label="Delete Hero Image"
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
