"use client"

import { Suspense, useActionState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { loginWithCredentials, type LoginActionState } from "@/app/actions/auth"
import { Loader2, Sparkles, CheckCircle2 } from "lucide-react"

function resolveCallbackUrl(url: string | null): string {
  if (!url || url === "/" || !url.startsWith("/") || url.startsWith("//")) {
    return "/dashboard"
  }
  return url
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = resolveCallbackUrl(searchParams.get("callbackUrl"))
  const [state, formAction, isPending] = useActionState<LoginActionState, FormData>(
    loginWithCredentials,
    null
  )

  const isSuccess = Boolean(state?.success)

  useEffect(() => {
    if (!state?.success) return
    const target = state.redirectTo || "/dashboard"
    const timer = setTimeout(() => {
      router.push(target)
      router.refresh()
    }, 780)
    return () => clearTimeout(timer)
  }, [state, router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle Ambient Background Motion */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-40 -left-32 h-96 w-96 rounded-full bg-cyan-200/40 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="pointer-events-none absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl"
      />

      {/* Post-Login Warp / Portal Reveal */}
      <AnimatePresence>
        {isSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white overflow-hidden"
          >
            {/* Expanding Radial Warp Rings */}
            <motion.div
              initial={{ scale: 0.2, opacity: 0.9 }}
              animate={{ scale: 4.2, opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute h-48 w-48 rounded-full border-2 border-cyan-400/70"
            />
            <motion.div
              initial={{ scale: 0.1, opacity: 0.8 }}
              animate={{ scale: 3.4, opacity: 0 }}
              transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="absolute h-48 w-48 rounded-full border border-indigo-400/70"
            />
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1.4, opacity: 0.28 }}
              transition={{ duration: 0.6 }}
              className="absolute h-72 w-72 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 blur-3xl"
            />

            {/* Morphing Brand Badge */}
            <motion.div
              initial={{ scale: 0.6, opacity: 0, y: 12 }}
              animate={{ scale: [0.6, 1.08, 1], opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex flex-col items-center text-center"
            >
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center shadow-2xl shadow-cyan-500/30 mb-4">
                <CheckCircle2 className="h-9 w-9 text-white" />
              </div>
              <p className="text-[11px] font-black uppercase tracking-[0.28em] text-cyan-400">
                Access Verified
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-black tracking-tight">
                Entering BubblesO2 Digital
              </h2>
              <p className="mt-2 text-xs text-slate-400 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                Preparing your workspace...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={
          isSuccess
            ? { opacity: 0, scale: 1.08, filter: "blur(8px)" }
            : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
        }
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md space-y-8 bg-white p-10 rounded-2xl shadow-xl border border-slate-200/80 relative overflow-hidden z-10"
      >
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-cyan-600 to-indigo-600" />

        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-700 mb-3">
            <Sparkles className="h-3.5 w-3.5" /> BO2DG Lite
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            BubblesO2 Digital
          </h1>
          <p className="mt-1.5 text-xs font-bold uppercase tracking-widest text-slate-500">
            LED · Content · Advertisement · System AIO
          </p>
          <p className="mt-3 text-sm text-slate-500">Sign in with your team account</p>
        </div>

        <form className="mt-8 space-y-5" action={formAction}>
          <input type="hidden" name="callbackUrl" value={callbackUrl} />
          <div className="space-y-4">
            <div>
              <label
                htmlFor="email-address"
                className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5"
              >
                Email Address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="block w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-cyan-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-600/20 text-sm transition-colors"
                placeholder="admin@bubbleso2digital.com"
              />
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="block w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 placeholder-slate-400 focus:border-cyan-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-600/20 text-sm transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          {state?.error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-rose-700 text-sm text-center font-semibold bg-rose-50 py-3 px-4 rounded-xl border border-rose-200"
            >
              {state.error}
            </motion.div>
          )}

          <motion.button
            type="submit"
            disabled={isPending || isSuccess}
            whileTap={{ scale: 0.98 }}
            className="flex w-full justify-center items-center rounded-xl bg-slate-900 hover:bg-slate-800 py-3.5 px-4 text-sm font-bold text-white transition-all shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {isPending || isSuccess ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {isSuccess ? "Launching Workspace..." : "Signing in..."}
              </span>
            ) : (
              "Sign In"
            )}
          </motion.button>
        </form>
      </motion.div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-8 w-8 animate-spin text-cyan-600" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
