"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wallet,
  FolderKanban,
  PhoneCall,
  MapPin,
  ShieldAlert,
  RotateCcw,
  SlidersHorizontal,
  ArrowUpRight,
  CalendarClock,
  MessageSquare,
  Loader2,
  Info,
  TrendingUp,
} from "lucide-react"
import { getPillarMeta, HEALTH_STATUS_META } from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"
import type { ClientHealthKey, EnrichedCustomerHealthRow } from "@/lib/client-health"
import {
  logCustomerFollowUpAction,
  setCustomerHealthOverrideAction,
  clearCustomerHealthOverrideAction,
} from "@/app/actions/follow-up"

function getScoreVisual(status: ClientHealthKey) {
  switch (status) {
    case "CRITICAL":
      return {
        bar: "bg-rose-500",
        ring: "text-rose-600 bg-rose-50 border-rose-200",
        headerBg: "from-rose-950 via-slate-900 to-slate-900",
      }
    case "AT_RISK":
      return {
        bar: "bg-amber-500",
        ring: "text-amber-700 bg-amber-50 border-amber-200",
        headerBg: "from-amber-950 via-slate-900 to-slate-900",
      }
    case "DORMANT":
      return {
        bar: "bg-slate-400",
        ring: "text-slate-600 bg-slate-100 border-slate-200",
        headerBg: "from-slate-800 via-slate-900 to-slate-900",
      }
    default:
      return {
        bar: "bg-emerald-500",
        ring: "text-emerald-700 bg-emerald-50 border-emerald-200",
        headerBg: "from-emerald-950 via-slate-900 to-slate-900",
      }
  }
}

export function HealthDiagnosticDrawer({
  customer,
  onClose,
  onCustomerUpdated,
  canLogFollowUps = true,
  hideMapLink = false,
}: {
  customer: EnrichedCustomerHealthRow | null
  onClose: () => void
  onCustomerUpdated?: (updated: EnrichedCustomerHealthRow) => void
  canLogFollowUps?: boolean
  hideMapLink?: boolean
}) {
  return (
    <AnimatePresence>
      {customer && (
        <HealthDiagnosticDrawerContent
          key={customer.id}
          customer={customer}
          onClose={onClose}
          onCustomerUpdated={onCustomerUpdated}
          canLogFollowUps={canLogFollowUps}
          hideMapLink={hideMapLink}
        />
      )}
    </AnimatePresence>
  )
}

function HealthDiagnosticDrawerContent({
  customer,
  onClose,
  onCustomerUpdated,
  canLogFollowUps = true,
  hideMapLink = false,
}: {
  customer: EnrichedCustomerHealthRow
  onClose: () => void
  onCustomerUpdated?: (updated: EnrichedCustomerHealthRow) => void
  canLogFollowUps?: boolean
  hideMapLink?: boolean
}) {
  const router = useRouter()
  const [activeAction, setActiveAction] = useState<"NONE" | "FOLLOWUP" | "OVERRIDE">("NONE")

  // Follow-up form state
  const [fuChannel, setFuChannel] = useState<"WHATSAPP" | "CALL" | "EMAIL" | "MEETING">("WHATSAPP")
  const [fuSummary, setFuSummary] = useState("")
  const [fuOutcome, setFuOutcome] = useState("")
  const [fuNextDate, setFuNextDate] = useState(() =>
    customer.nextFollowUpAt
      ? customer.nextFollowUpAt.slice(0, 10)
      : new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  )
  const [fuSaving, setFuSaving] = useState(false)
  const [fuError, setFuError] = useState("")

  // Override form state
  const [ovStatus, setOvStatus] = useState<ClientHealthKey>(customer.diagnostic.effectiveStatus)
  const [ovReason, setOvReason] = useState(customer.diagnostic.overrideReason || "")
  const [ovSaving, setOvSaving] = useState(false)
  const [ovError, setOvError] = useState("")

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [onClose])

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return
    setFuSaving(true)
    setFuError("")
    const res = await logCustomerFollowUpAction({
      customerId: customer.id,
      pillar: customer.primaryPillar,
      channel: fuChannel,
      summary: fuSummary,
      outcome: fuOutcome,
      nextFollowUpDate: fuNextDate || undefined,
    })
    setFuSaving(false)
    if (!res.success) {
      setFuError(res.error || "Failed to log follow-up.")
      return
    }
    setActiveAction("NONE")
    setFuSummary("")
    setFuOutcome("")
    if (res.customer && onCustomerUpdated) {
      onCustomerUpdated(res.customer)
    }
    router.refresh()
  }

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customer) return
    setOvSaving(true)
    setOvError("")
    const res = await setCustomerHealthOverrideAction({
      customerId: customer.id,
      healthStatus: ovStatus,
      reason: ovReason,
    })
    setOvSaving(false)
    if (!res.success) {
      setOvError(res.error || "Failed to save manual override.")
      return
    }
    setActiveAction("NONE")
    if (res.customer && onCustomerUpdated) {
      onCustomerUpdated(res.customer)
    }
    router.refresh()
  }

  const handleRevertAuto = async () => {
    if (!customer) return
    setOvSaving(true)
    setOvError("")
    const res = await clearCustomerHealthOverrideAction(customer.id)
    setOvSaving(false)
    if (!res.success) {
      setOvError(res.error || "Failed to revert to auto-calculated status.")
      return
    }
    if (res.customer && onCustomerUpdated) {
      onCustomerUpdated(res.customer)
    }
    router.refresh()
  }

  const diag = customer.diagnostic
  const pillarMeta = getPillarMeta(customer.primaryPillar)
  const statusMeta = HEALTH_STATUS_META[diag.effectiveStatus] || HEALTH_STATUS_META.HEALTHY
  const autoMeta = HEALTH_STATUS_META[diag.autoStatus] || HEALTH_STATUS_META.HEALTHY
  const visual = getScoreVisual(diag.effectiveStatus)
  const { metrics } = diag.evidence
  const hasCoords =
    customer.location.latitude !== null && customer.location.longitude !== null

  return (
          <motion.div
            key="health-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
          >
            <motion.aside
              key="health-drawer-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className={`bg-gradient-to-r ${visual.headerBg} px-6 py-5 text-white shrink-0`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/15 text-slate-200">
                        {customer.customerCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillarMeta.badgeClass}`}
                      >
                        {pillarMeta.label}
                      </span>
                      {diag.isOverridden && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/30 text-indigo-100 border border-indigo-400/40">
                          Manual Override
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-black tracking-tight truncate">
                      {customer.legalName}
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {customer.pic && <span>PIC: {customer.pic}</span>}
                      {customer.phonePrimary && <span>· {customer.phonePrimary}</span>}
                      {customer.creditTermsRaw && <span>· Terms: {customer.creditTermsRaw}</span>}
                    </p>
                  </div>

                  <button
                    onClick={onClose}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                    aria-label="Close health diagnostic drawer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Address Strip */}
                <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300 min-w-0">
                    <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">
                      {customer.location.fullAddress || "No address saved yet (Unmapped)"}
                    </span>
                  </div>
                  {!hideMapLink && hasCoords && (
                    <Link
                      href={`/dashboard/heatmap?customer=${customer.id}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200 shrink-0"
                    >
                      View on Heatmap <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/70">
                {/* Score & Status Summary Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-14 h-14 rounded-2xl border flex flex-col items-center justify-center shrink-0 ${visual.ring}`}
                      >
                        <span className="text-xl font-black leading-none">{diag.score}</span>
                        <span className="text-[9px] font-bold uppercase tracking-wider opacity-75 mt-0.5">
                          / 100
                        </span>
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black border ${statusMeta.badgeClass}`}
                          >
                            <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
                            {statusMeta.label}
                          </span>
                          {diag.isOverridden && (
                            <span className="text-[11px] text-slate-500 font-semibold">
                              (System Auto: {autoMeta.label})
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-700 mt-1">{diag.headline}</p>
                      </div>
                    </div>
                  </div>

                  {/* Score Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${visual.bar}`}
                      style={{ width: `${diag.score}%` }}
                    />
                  </div>

                  {/* Manual Override Transparency Box */}
                  {diag.isOverridden && (
                    <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-xs text-indigo-950">
                        <p className="font-bold flex items-center gap-1.5">
                          <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
                          Manual Override by {diag.overrideBy || "Staff"}
                          {diag.overrideAt && (
                            <span className="font-normal text-indigo-600">
                              · {formatMalaysiaDate(diag.overrideAt, "medium")}
                            </span>
                          )}
                        </p>
                        <p className="text-indigo-800 mt-0.5">
                          Reason: &ldquo;{diag.overrideReason}&rdquo;
                        </p>
                      </div>
                      {canLogFollowUps && (
                        <button
                          type="button"
                          onClick={handleRevertAuto}
                          disabled={ovSaving}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-100 text-[11px] font-bold text-indigo-800 transition cursor-pointer shrink-0"
                        >
                          {ovSaving ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <RotateCcw className="h-3 w-3" />
                          )}
                          Revert to Auto
                        </button>
                      )}
                    </div>
                  )}

                  {/* Action Buttons */}
                  {canLogFollowUps && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveAction(activeAction === "FOLLOWUP" ? "NONE" : "FOLLOWUP")
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                          activeAction === "FOLLOWUP"
                            ? "bg-cyan-700 text-white"
                            : "bg-slate-900 hover:bg-cyan-700 text-white"
                        }`}
                      >
                        <PhoneCall className="h-3.5 w-3.5" />
                        Log Follow-Up
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveAction(activeAction === "OVERRIDE" ? "NONE" : "OVERRIDE")
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          activeAction === "OVERRIDE"
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Manual Override
                      </button>
                    </div>
                  )}

                  {/* Inline Follow-Up Form */}
                  {activeAction === "FOLLOWUP" && (
                    <form
                      onSubmit={handleSaveFollowUp}
                      className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3 mt-2"
                    >
                      <p className="text-xs font-black text-slate-800">Log New Client Follow-Up</p>
                      {fuError && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                          {fuError}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Channel
                          </label>
                          <select
                            value={fuChannel}
                            onChange={(e) =>
                              setFuChannel(
                                e.target.value as "WHATSAPP" | "CALL" | "EMAIL" | "MEETING"
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                          >
                            <option value="WHATSAPP">WhatsApp</option>
                            <option value="CALL">Phone Call</option>
                            <option value="EMAIL">Email</option>
                            <option value="MEETING">Meeting</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Next Follow-Up Date
                          </label>
                          <input
                            type="date"
                            value={fuNextDate}
                            onChange={(e) => setFuNextDate(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Summary <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={fuSummary}
                          onChange={(e) => setFuSummary(e.target.value)}
                          placeholder="e.g. Called finance PIC on overdue balance; payment scheduled this Friday."
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Outcome / Next Step
                        </label>
                        <input
                          type="text"
                          value={fuOutcome}
                          onChange={(e) => setFuOutcome(e.target.value)}
                          placeholder="e.g. Verify bank slip on Friday"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveAction("NONE")}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={fuSaving}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-xs font-bold text-white cursor-pointer"
                        >
                          {fuSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Save Log
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Inline Manual Override Form */}
                  {activeAction === "OVERRIDE" && (
                    <form
                      onSubmit={handleSaveOverride}
                      className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-3 mt-2"
                    >
                      <p className="text-xs font-black text-indigo-950">
                        Manual Client Health Override
                      </p>
                      <p className="text-[11px] text-indigo-800">
                        System auto-score stays visible for auditability. A written reason is required.
                      </p>
                      {ovError && (
                        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                          {ovError}
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                          Override Status
                        </label>
                        <select
                          value={ovStatus}
                          onChange={(e) => setOvStatus(e.target.value as ClientHealthKey)}
                          className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                        >
                          <option value="HEALTHY">Healthy</option>
                          <option value="AT_RISK">Needs Attention</option>
                          <option value="CRITICAL">Critical Follow-Up</option>
                          <option value="DORMANT">Dormant</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-indigo-900 mb-1">
                          Written Reason / Proof <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                          required
                          rows={2}
                          value={ovReason}
                          onChange={(e) => setOvReason(e.target.value)}
                          placeholder="e.g. Client signed payment instalment plan approved by Director until 15th."
                          className="w-full rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveAction("NONE")}
                          className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={ovSaving}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white cursor-pointer"
                        >
                          {ovSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          Apply Override
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* SECTION 1: WHY THIS STATUS (SCORE FACTORS) */}
                <section className="space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-cyan-600" />
                    Why This Status — Scoring Breakdown (Base 85 pts)
                  </h3>
                  <div className="space-y-2">
                    {diag.factors.map((f) => {
                      const style =
                        f.sentiment === "CRITICAL"
                          ? "bg-rose-50/90 border-rose-200 text-rose-950"
                          : f.sentiment === "WARNING"
                            ? "bg-amber-50/90 border-amber-200 text-amber-950"
                            : f.sentiment === "POSITIVE"
                              ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                              : "bg-indigo-50/80 border-indigo-200 text-indigo-950"
                      const badge =
                        f.pointsDelta > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : f.pointsDelta < 0
                            ? f.sentiment === "CRITICAL"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-900"
                            : "bg-indigo-100 text-indigo-800"

                      return (
                        <div
                          key={f.id}
                          className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${style}`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            {f.sentiment === "CRITICAL" ? (
                              <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                            ) : f.sentiment === "WARNING" ? (
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            ) : f.sentiment === "POSITIVE" ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-black">{f.title}</p>
                              <p className="text-[11px] opacity-85 mt-0.5 leading-relaxed">
                                {f.detail}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-black shrink-0 ${badge}`}
                          >
                            {f.pointsDelta > 0
                              ? `+${f.pointsDelta}`
                              : f.pointsDelta < 0
                                ? `${f.pointsDelta}`
                                : "OVRD"}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </section>

                {/* SECTION 2: BILLING & AR EVIDENCE */}
                <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Wallet className="h-3.5 w-3.5 text-cyan-600" />
                      Proof 1: Billing, Sales Orders &amp; AR
                    </h3>
                    <span className="text-[11px] font-bold text-slate-500">
                      {metrics.totalOrders} Order{metrics.totalOrders === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Total Billed</p>
                      <p className="text-xs font-black font-mono text-slate-900 mt-0.5">
                        {formatCurrencyMYR(metrics.totalBilled)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Collected</p>
                      <p className="text-xs font-black font-mono text-emerald-700 mt-0.5">
                        {metrics.collectionRate}%
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Outstanding AR</p>
                      <p
                        className={`text-xs font-black font-mono mt-0.5 ${
                          metrics.outstandingAr > 0 ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {formatCurrencyMYR(metrics.outstandingAr)}
                      </p>
                    </div>
                  </div>

                  {diag.evidence.recentOrders.length > 0 ? (
                    <div className="space-y-2">
                      {diag.evidence.recentOrders.map((o) => (
                        <Link
                          key={o.id}
                          href={`/sales/orders/${o.id}`}
                          onClick={onClose}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition hover:shadow-xs ${
                            o.isOverdue
                              ? "bg-rose-50/60 border-rose-200 hover:border-rose-300"
                              : "bg-slate-50/60 border-slate-200 hover:border-cyan-300"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-black font-mono text-slate-900">
                                {o.internalSoNo}
                              </span>
                              {o.poNumber && (
                                <span className="text-[10px] text-slate-500">
                                  PO: {o.poNumber}
                                </span>
                              )}
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  o.isOverdue
                                    ? "bg-rose-100 text-rose-800"
                                    : o.paymentStatus === "PAID"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {o.isOverdue
                                  ? `OVERDUE ${o.daysOverdue}d`
                                  : o.paymentStatus}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Billed {formatCurrencyMYR(o.grandTotal)} · Paid{" "}
                              {formatCurrencyMYR(o.paidAmount)}
                              {o.dueDate ? ` · Due ${formatMalaysiaDate(o.dueDate, "short")}` : ""}
                            </p>
                          </div>
                          <div className="text-right shrink-0 flex items-center gap-1.5">
                            {o.balance > 0 ? (
                              <span className="text-xs font-black font-mono text-rose-700">
                                {formatCurrencyMYR(o.balance)}
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-emerald-700">Paid</span>
                            )}
                            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic bg-slate-50 rounded-xl p-3 border border-dashed border-slate-200">
                      No sales orders recorded for this customer yet.
                    </p>
                  )}
                </section>

                {/* SECTION 3: PROJECT DELIVERY & QA EVIDENCE */}
                <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <FolderKanban className="h-3.5 w-3.5 text-indigo-600" />
                      Proof 2: Project Delivery, Delays &amp; QA
                    </h3>
                    <span className="text-[11px] font-bold text-slate-500">
                      {diag.evidence.activeProjects.length} Project
                      {diag.evidence.activeProjects.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {diag.evidence.activeProjects.length > 0 ? (
                    <div className="space-y-2.5">
                      {diag.evidence.activeProjects.map((p) => {
                        const hasDelay = p.delayedTasks.length > 0
                        const hasQaIssue = p.qaResult === "REVISION_REQUIRED"
                        return (
                          <Link
                            key={p.id}
                            href={`/projects/${p.id}`}
                            onClick={onClose}
                            className={`block p-3 rounded-xl border transition hover:shadow-xs ${
                              hasDelay || hasQaIssue
                                ? "bg-amber-50/60 border-amber-200 hover:border-amber-300"
                                : "bg-slate-50/60 border-slate-200 hover:border-indigo-300"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-black font-mono text-slate-900">
                                    {p.projectCode}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[10px] font-bold">
                                    {p.status.replace(/_/g, " ")}
                                  </span>
                                  <span className="text-[10px] font-semibold text-slate-500">
                                    QA: {p.qaResult}
                                  </span>
                                </div>
                                <p className="text-xs font-bold text-slate-800 mt-0.5 truncate">
                                  {p.title}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 text-xs font-bold text-indigo-700 shrink-0">
                                {p.progressPercent}%
                                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                              </div>
                            </div>

                            {hasDelay && (
                              <div className="mt-2 pt-2 border-t border-amber-200/70 space-y-1">
                                {p.delayedTasks.map((t, idx) => (
                                  <div
                                    key={`${p.id}-delay-${idx}`}
                                    className="text-[11px] text-amber-950 flex items-start gap-1.5"
                                  >
                                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                                    <span>
                                      <strong>{t.taskName}</strong> (W{t.plannedWeek} → W
                                      {t.currentWeek})
                                      {t.latestReason ? ` — "${t.latestReason}"` : ""}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </Link>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic bg-slate-50 rounded-xl p-3 border border-dashed border-slate-200">
                      No digital projects linked to this customer yet.
                    </p>
                  )}
                </section>

                {/* SECTION 4: FOLLOW-UP & ENGAGEMENT LOGS */}
                <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-cyan-600" />
                      Proof 3: Follow-Up History &amp; Schedule
                    </h3>
                    {customer.nextFollowUpAt && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          metrics.nextFollowUpDaysDelta !== null &&
                          metrics.nextFollowUpDaysDelta < 0
                            ? "bg-rose-100 text-rose-800"
                            : "bg-cyan-50 text-cyan-800"
                        }`}
                      >
                        <CalendarClock className="h-3 w-3" />
                        Next: {formatMalaysiaDate(customer.nextFollowUpAt, "medium")}
                      </span>
                    )}
                  </div>

                  {customer.followUpNotes && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                      <span className="font-bold text-slate-900">Latest Note: </span>
                      {customer.followUpNotes}
                    </div>
                  )}

                  {diag.evidence.followUpLogs.length > 0 ? (
                    <div className="space-y-2">
                      {diag.evidence.followUpLogs.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-black text-cyan-800 uppercase tracking-wider">
                              {log.channel}
                              {log.loggedByName ? ` · ${log.loggedByName}` : ""}
                            </span>
                            <span className="text-slate-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatMalaysiaDate(log.createdAt, "medium")}
                            </span>
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed">{log.summary}</p>
                          {log.outcome && (
                            <p className="text-[11px] font-semibold text-emerald-700">
                              Outcome: {log.outcome}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic bg-slate-50 rounded-xl p-3 border border-dashed border-slate-200">
                      No follow-up check-ins have been logged yet. Click &ldquo;Log Follow-Up&rdquo;
                      above to record contact proof.
                    </p>
                  )}
                </section>
              </div>
            </motion.aside>
          </motion.div>
  )
}
