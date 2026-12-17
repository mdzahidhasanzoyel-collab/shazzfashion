"use client"

import { useEffect, useRef, useState } from "react"

export function usePauseAutoSlides(pauseDurationMs = 1000) {
  const [isScrolling, setIsScrolling] = useState(false)
  const timeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolling(true)

      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current)
      }

      timeoutRef.current = window.setTimeout(() => {
        setIsScrolling(false)
        timeoutRef.current = undefined
      }, pauseDurationMs)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", handleScroll)

      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current)
        timeoutRef.current = undefined
      }
    }
  }, [])

  return isScrolling
}