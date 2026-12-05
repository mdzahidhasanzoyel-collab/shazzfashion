"use client"

import { useEffect, useState } from "react"
import { Plus, Trash2, Save, LoaderCircle } from "lucide-react"
import {
  DEFAULT_FOOTER_CONTENT,
  type FooterContent,
  type FooterSection,
} from "@/lib/footer-settings"

const fieldClass =
  "mt-2 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-[#873b5a]"

export default function FooterSettingsManager() {
  const [content, setContent] = useState<FooterContent>(DEFAULT_FOOTER_CONTENT)
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    fetch("/api/footer-settings", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok || !result.success) {
          throw new Error(result.error || "Could not load footer settings.")
        }
        if (!cancelled) setContent(result.content)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load footer settings.")
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  function updateSection(index: number, patch: Partial<FooterSection>) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section, i) =>
        i === index ? { ...section, ...patch } : section
      ),
    }))
  }

  function addSection() {
    if (content.sections.length >= 8) {
      setError("You can add up to 8 footer sections.")
      return
    }

    setError("")
    setContent((current) => ({
      ...current,
      sections: [
        ...current.sections,
        { id: crypto.randomUUID(), title: "New Section", items: [] },
      ],
    }))
  }

  async function saveSection(section: FooterSection) {
    setSavingKey(section.id)
    setError("")
    setMessage("")

    try {
      const response = await fetch("/api/footer-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "section", section }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Section could not be saved.")
      }

      setMessage(`"${section.title}" section saved successfully.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Section could not be saved.")
    } finally {
      setSavingKey("")
    }
  }

  async function removeSection(section: FooterSection) {
    if (!window.confirm(`Remove "${section.title}" section from the footer?`)) return

    setSavingKey(section.id)
    setError("")
    setMessage("")

    try {
      const response = await fetch("/api/footer-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "delete-section", sectionId: section.id }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Section could not be removed.")
      }

      setContent((current) => ({
        ...current,
        sections: current.sections.filter((item) => item.id !== section.id),
      }))
      setMessage("Footer section removed successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Section could not be removed.")
    } finally {
      setSavingKey("")
    }
  }

  function addItem(sectionIndex: number) {
    const section = content.sections[sectionIndex]
    if (section.items.length >= 20) {
      setError("Each section can contain up to 20 items.")
      return
    }

    setError("")
    updateSection(sectionIndex, {
      items: [
        ...section.items,
        { id: crypto.randomUUID(), label: "New heading", content: "" },
      ],
    })
  }

  function updateItem(
    sectionIndex: number,
    itemIndex: number,
    patch: Partial<FooterSection["items"][number]>
  ) {
    const section = content.sections[sectionIndex]
    updateSection(sectionIndex, {
      items: section.items.map((item, i) =>
        i === itemIndex ? { ...item, ...patch } : item
      ),
    })
  }

  function removeItem(sectionIndex: number, itemIndex: number) {
    const section = content.sections[sectionIndex]
    updateSection(sectionIndex, {
      items: section.items.filter((_, i) => i !== itemIndex),
    })
  }

  async function saveBrand() {
    setSavingKey("brand")
    setError("")
    setMessage("")

    try {
      const response = await fetch("/api/footer-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "brand",
          brand: content.brand,
          copyright: content.copyright,
        }),
      })

      const result = await response.json()
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Brand Information could not be saved.")
      }

      setMessage("Brand Information and Copyright saved successfully.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Brand Information could not be saved.")
    } finally {
      setSavingKey("")
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-2xl bg-white text-sm text-gray-500">
        <LoaderCircle className="mr-2 animate-spin" size={20} />
        Loading Footer Settings...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700">
          {message}
        </p>
      )}

      <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7">
        <div>
          <h2 className="text-lg font-bold">Brand Information</h2>
          <p className="text-sm text-gray-500">The logo and its existing design remain unchanged.</p>
        </div>

        <label className="block text-sm font-semibold">
          Brand name
          <input
            className={fieldClass}
            value={content.brand.name}
            onChange={(e) => setContent((c) => ({
              ...c,
              brand: { ...c.brand, name: e.target.value },
            }))}
          />
        </label>

        <label className="block text-sm font-semibold">
          Brand description
          <textarea
            rows={2}
            className={fieldClass}
            value={content.brand.description}
            onChange={(e) => setContent((c) => ({
              ...c,
              brand: { ...c.brand, description: e.target.value },
            }))}
          />
        </label>

        <label className="block text-sm font-semibold">
          Copyright text
          <input
            className={fieldClass}
            value={content.copyright}
            onChange={(e) => setContent((c) => ({
              ...c,
              copyright: e.target.value,
            }))}
          />
          <span className="mt-1 block text-xs font-normal text-gray-500">
            Use {"{year}"} to show the current year.
          </span>
        </label>

        <div className="flex justify-end border-t border-gray-100 pt-4">
          <button
            type="button"
            onClick={() => void saveBrand()}
            disabled={savingKey !== ""}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#873b5a] px-5 text-sm font-bold text-white hover:bg-black disabled:opacity-50"
          >
            {savingKey === "brand"
              ? <LoaderCircle size={17} className="animate-spin" />
              : <Save size={17} />}
            Save Brand Information
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">Footer Sections</h2>
          <p className="text-sm text-gray-500">
            Each section has its own independent Save button.
          </p>
        </div>

        <button
          type="button"
          onClick={addSection}
          disabled={savingKey !== ""}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#873b5a] px-4 text-sm font-bold text-[#873b5a] hover:bg-[#faf1f5]"
        >
          <Plus size={16} /> Add Section
        </button>
      </div>

      {content.sections.map((section, sectionIndex) => (
        <section
          key={section.id}
          className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-7"
        >
          <div className="flex items-end gap-3">
            <label className="block flex-1 text-sm font-semibold">
              Section heading
              <input
                className={fieldClass}
                value={section.title}
                onChange={(e) => updateSection(sectionIndex, { title: e.target.value })}
              />
            </label>

            <button
              type="button"
              onClick={() => void removeSection(section)}
              disabled={savingKey !== ""}
              className="mb-0.5 inline-flex h-11 items-center gap-2 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 size={15} /> Remove
            </button>
          </div>

          {section.items.map((item, itemIndex) => (
            <div
              key={item.id}
              className="space-y-3 rounded-xl border border-gray-100 bg-gray-50 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wide text-[#873b5a]">
                  Subheading {itemIndex + 1}
                </p>

                <button
                  type="button"
                  onClick={() => removeItem(sectionIndex, itemIndex)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>

              <label className="block text-sm font-semibold">
                Subheading / Label
                <input
                  className={fieldClass}
                  value={item.label}
                  onChange={(e) => updateItem(sectionIndex, itemIndex, {
                    label: e.target.value,
                  })}
                />
              </label>

              <label className="block text-sm font-semibold">
                Information / Description
                <textarea
                  rows={5}
                  maxLength={10000}
                  className={fieldClass}
                  value={item.content ?? ""}
                  placeholder="Write the information to display on its separate page..."
                  onChange={(e) => updateItem(sectionIndex, itemIndex, {
                    content: e.target.value,
                  })}
                />
                <span className="mt-1 block text-xs font-normal text-gray-500">
                  {(item.content ?? "").length.toLocaleString()} / 10,000 characters
                </span>
              </label>

              <label className="block text-sm font-semibold">
                External Link URL (optional)
                <input
                  className={fieldClass}
                  value={item.href ?? ""}
                  placeholder="https://example.com"
                  onChange={(e) => updateItem(sectionIndex, itemIndex, {
                    href: e.target.value,
                    action: undefined,
                  })}
                />
                <span className="mt-1 block text-xs font-normal text-gray-500">
                  This link will also be available from the information page.
                </span>
              </label>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={() => addItem(sectionIndex)}
              disabled={savingKey !== ""}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#faf1f5] px-4 text-sm font-bold text-[#873b5a] hover:bg-[#f3e4eb]"
            >
              <Plus size={16} /> Add Subheading & Information
            </button>

            <button
              type="button"
              onClick={() => void saveSection(section)}
              disabled={savingKey !== ""}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#873b5a] px-5 text-sm font-bold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingKey === section.id
                ? <LoaderCircle size={17} className="animate-spin" />
                : <Save size={17} />}
              {savingKey === section.id ? "Saving..." : "Save Section"}
            </button>
          </div>
        </section>
      ))}
    </div>
  )
}
