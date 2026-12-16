"use client"

import { Suspense, useEffect, useState, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"

function ProgressBarInner() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [navigating, setNavigating] = useState(false)
  const [progress, setProgress] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const startBar = (e: Event) => {
      if (e instanceof MouseEvent) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
      }
      const target = e.target as HTMLElement | null
      const anchor = target?.closest("a") as HTMLAnchorElement | null
      if (!anchor) return

      const href = anchor.getAttribute("href")
      if (!href) return

      if (
        href.startsWith("/") &&
        !href.startsWith("/#") &&
        !href.startsWith("/api/") &&
        !anchor.hasAttribute("download") &&
        anchor.target !== "_blank"
      ) {
        const currentFull = window.location.pathname + window.location.search
        if (href === currentFull) return

        setNavigating(true)
        setProgress(32)

        if (timerRef.current) clearInterval(timerRef.current)
        timerRef.current = setInterval(() => {
          setProgress((prev) => {
            if (prev >= 88) {
              if (timerRef.current) clearInterval(timerRef.current)
              return 88
            }
            return prev + (88 - prev) * 0.25
          })
        }, 110)
      }
    }

    document.addEventListener("pointerdown", startBar, true)
    return () => {
      document.removeEventListener("pointerdown", startBar, true)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!navigating) return
    if (timerRef.current) clearInterval(timerRef.current)
    const completeTimer = setTimeout(() => setProgress(100), 0)
    const resetTimer = setTimeout(() => {
      setNavigating(false)
      setProgress(0)
    }, 220)
    return () => {
      clearTimeout(completeTimer)
      clearTimeout(resetTimer)
    }
  }, [pathname, searchParams, navigating])

  if (!navigating && progress === 0) return null

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-[9999] pointer-events-none"
    >
      <div
        className="h-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 shadow-[0_0_10px_rgba(6,182,212,0.7)] transition-all duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <ProgressBarInner />
    </Suspense>
  )
}
