"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LogOut, LoaderCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

export default function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      setLoading(false)
      return
    }

    router.replace("/admin/login")
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
    >
      {loading ? <LoaderCircle size={18} className="animate-spin" /> : <LogOut size={18} />}
      Sign out
    </button>
  )
}