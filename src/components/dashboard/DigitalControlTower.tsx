"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  PageEntrance,
  StaggerContainer,
  StaggerItem,
  MorphPill,
} from "@/components/ui/MotionPrimitives"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  FolderKanban,
  ArrowRight,
  PhoneCall,
  CheckCircle2,
  Wallet,
  CalendarClock,
  X,
  Loader2,
  ClipboardCheck,
  FileSearch,
  Crown,
  MapPin,
} from "lucide-react"
import {
  SERVICE_PILLARS,
  getPillarMeta,
  HEALTH_STATUS_META,
  type ServicePillarKey,
} from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"
import { logCustomerFollowUpAction } from "@/app/actions/follow-up"
import type { EnrichedCustomerHealthRow } from "@/lib/client-health"
import { HealthDiagnosticDrawer } from "@/components/health/HealthDiagnosticDrawer"

export interface DashboardOrderRow {
  id: string
  internalSoNo: string
  customerId: string
  customerName: string
  pillar: ServicePillarKey
  grandTotal: number
  paidAmount: number
  paymentStatus: string
  status: string
  orderDate: string
  dueDate: string | null
}

export interface DashboardProjectRow {
  id: string
  projectCode: string
  title: string
  pillar: ServicePillarKey
  status: string
  clientName: string | null
  totalBqAmount: number
  progressPercent: number
  delayedTaskCount: number
  qaStatus: string
}

export type DashboardCustomerRow = EnrichedCustomerHealthRow

export interface DashboardIntakeRow {
  id: string
  fileName: string
  pillar: ServicePillarKey | null
  status: string
  createdAt: string
}

export function DigitalControlTower({
  orders,
  projects,
  customers: initialCustomers,
  pendingIntakes,
  serverNowMs,
  canLogFollowUps = true,
}: {
  orders: DashboardOrderRow[]
  projects: DashboardProjectRow[]
  customers: DashboardCustomerRow[]
  pendingIntakes: DashboardIntakeRow[]
  serverNowMs: number
  canLogFollowUps?: boolean
}) {
  const router = useRouter()
  const [customers, setCustomers] = useState<DashboardCustomerRow[]>(initialCustomers)
  const [selectedPillar, setSelectedPillar] = useState<"ALL" | ServicePillarKey>("ALL")
  const [healthFilter, setHealthFilter] = useState<string>("ALL")
  const [drawerCustomerId, setDrawerCustomerId] = useState<string | null>(null)

  // Follow-up Modal State
  const [followUpCustomer, setFollowUpCustomer] = useState<DashboardCustomerRow | null>(null)
  const [fuChannel, setFuChannel] = useState<"WHATSAPP" | "CALL" | "EMAIL" | "MEETING">("WHATSAPP")
  const [fuSummary, setFuSummary] = useState("")
  const [fuOutcome, setFuOutcome] = useState("")
  const [fuNextDate, setFuNextDate] = useState("")
  const [fuSaving, setFuSaving] = useState(false)
  const [fuError, setFuError] = useState("")

  const drawerCustomer = useMemo(
    () => customers.find((c) => c.id === drawerCustomerId) || null,
    [customers, drawerCustomerId]
  )

  const handleCustomerUpdated = (updated: DashboardCustomerRow) => {
    setCustomers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
  }

  const filteredOrders = useMemo(
    () => (selectedPillar === "ALL" ? orders : orders.filter((o) => o.pillar === selectedPillar)),
    [orders, selectedPillar]
  )

  const filteredProjects = useMemo(
    () => (selectedPillar === "ALL" ? projects : projects.filter((p) => p.pillar === selectedPillar)),
    [projects, selectedPillar]
  )

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (selectedPillar !== "ALL" && c.primaryPillar !== selectedPillar) return false
      if (healthFilter !== "ALL" && c.diagnostic.effectiveStatus !== healthFilter) return false
      return true
    })
  }, [customers, selectedPillar, healthFilter])

  // Aggregate Metrics
  const totalSales = filteredOrders.reduce((sum, o) => sum + o.grandTotal, 0)
  const totalCollected = filteredOrders.reduce((sum, o) => sum + o.paidAmount, 0)
  const totalOutstanding = Math.max(0, totalSales - totalCollected)
  const collectionRate = totalSales > 0 ? Math.round((totalCollected / totalSales) * 100) : 0

  const activeProjects = filteredProjects.filter((p) =>
    ["APPROVED", "IN_PROGRESS", "PENDING_APPROVAL"].includes(p.status)
  )
  const pendingApprovalProjects = filteredProjects.filter((p) => p.status === "PENDING_APPROVAL")
  const delayedProjects = filteredProjects.filter((p) => p.delayedTaskCount > 0)
  const pendingQaProjects = filteredProjects.filter(
    (p) => p.status === "IN_PROGRESS" && p.qaStatus !== "PASSED"
  )
  const overdueOrders = filteredOrders.filter(
    (o) => o.paymentStatus === "OVERDUE" || o.paymentStatus === "UNPAID" || o.paymentStatus === "PARTIAL"
  )

  const dueFollowUpCustomers = filteredCustomers.filter((c) => {
    const status = c.diagnostic.effectiveStatus
    if (status === "CRITICAL" || status === "AT_RISK") return true
    if (c.diagnostic.evidence.metrics.outstandingAr > 0) return true
    if (c.nextFollowUpAt && new Date(c.nextFollowUpAt).getTime() <= serverNowMs + 3 * 86400_000) return true
    return false
  })

  // Chart data across all 4 pillars (unfiltered by selectedPillar so executive comparison is clear)
  const pillarChartData = SERVICE_PILLARS.map((pillar) => {
    const pOrders = orders.filter((o) => o.pillar === pillar.key)
    const pProjects = projects.filter((p) => p.pillar === pillar.key)
    const revenue = pOrders.reduce((s, o) => s + o.grandTotal, 0)
    const collected = pOrders.reduce((s, o) => s + o.paidAmount, 0)
    return {
      key: pillar.key,
      name: pillar.shortLabel,
      fullName: pillar.label,
      revenue: Math.round(revenue),
      collected: Math.round(collected),
      orders: pOrders.length,
      projects: pProjects.length,
      color: pillar.accentHex,
    }
  })

  // Client Health Heatmap Counts
  const healthCounts = {
    HEALTHY: customers.filter((c) => c.diagnostic.effectiveStatus === "HEALTHY").length,
    AT_RISK: customers.filter((c) => c.diagnostic.effectiveStatus === "AT_RISK").length,
    CRITICAL: customers.filter((c) => c.diagnostic.effectiveStatus === "CRITICAL").length,
    DORMANT: customers.filter((c) => c.diagnostic.effectiveStatus === "DORMANT").length,
  }

  const openFollowUpModal = (c: DashboardCustomerRow) => {
    setFollowUpCustomer(c)
    setFuSummary("")
    setFuOutcome("")
    const inSevenDays = new Date(serverNowMs + 7 * 86400_000).toISOString().slice(0, 10)
    setFuNextDate(c.nextFollowUpAt ? c.nextFollowUpAt.slice(0, 10) : inSevenDays)
    setFuError("")
  }

  const handleSaveFollowUp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!followUpCustomer) return
    setFuSaving(true)
    setFuError("")

    const res = await logCustomerFollowUpAction({
      customerId: followUpCustomer.id,
      pillar: followUpCustomer.primaryPillar,
      channel: fuChannel,
      summary: fuSummary,
      outcome: fuOutcome,
      nextFollowUpDate: fuNextDate || undefined,
    })

    setFuSaving(false)
    if (!res.success) {
      setFuError(res.error || "Failed to save follow-up.")
      return
    }

    if (res.customer) {
      handleCustomerUpdated(res.customer)
    }
    setFollowUpCustomer(null)
    router.refresh()
  }

  return (
    <PageEntrance className="space-y-6 max-w-[1550px] mx-auto pb-12">
      {/* Header + Pillar Filter Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-cyan-700">
            BubblesO2 Digital AIO
          </p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Sales, Projects &amp; Client Follow-Up Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track revenue, pending approvals, project delays, and customer follow-ups across your 4 digital pillars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedPillar("ALL")}
            className={`relative px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
              selectedPillar === "ALL"
                ? "text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {selectedPillar === "ALL" && (
              <MorphPill layoutId="dashboard-pillar-pill" className="bg-slate-900 shadow-xs" />
            )}
            <span className="relative z-10">All Pillars</span>
          </button>
          {SERVICE_PILLARS.map((p) => (
            <button
              key={p.key}
              onClick={() => setSelectedPillar(p.key)}
              className={`relative px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
                selectedPillar === p.key
                  ? "text-white border-cyan-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {selectedPillar === p.key && (
                <MorphPill layoutId="dashboard-pillar-pill" className="bg-cyan-600 shadow-xs" />
              )}
              <span className="relative z-10">{p.shortLabel}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Cards */}
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StaggerItem className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Total Sales Value</span>
            <TrendingUp className="h-4 w-4 text-cyan-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-slate-900 font-mono">
            {formatCurrencyMYR(totalSales)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {filteredOrders.length} sales orders · Collected {collectionRate}%
          </p>
        </StaggerItem>

        <StaggerItem className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Outstanding AR</span>
            <Wallet className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-amber-700 font-mono">
            {formatCurrencyMYR(totalOutstanding)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {overdueOrders.length} orders pending payment
          </p>
        </StaggerItem>

        <StaggerItem className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Active Projects</span>
            <FolderKanban className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-slate-900">{activeProjects.length}</p>
          <p className="mt-1 text-xs text-slate-500">
            {pendingApprovalProjects.length} awaiting approval · {delayedProjects.length} with delays
          </p>
        </StaggerItem>

        <StaggerItem className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>Follow-Ups Needed</span>
            <PhoneCall className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-rose-700">
            {dueFollowUpCustomers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Clients due for check-in or AR reminder
          </p>
        </StaggerItem>
      </StaggerContainer>

      {/* Analytics + Pending Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 4-Pillar Revenue Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-black text-slate-900">
                Revenue by Service Pillar (MYR)
              </h2>
              <p className="text-xs text-slate-500">
                Sales comparison across LED, Content Creation, Advertisement &amp; System AIO
              </p>
            </div>
            <Link
              href="/sales/orders"
              className="text-xs font-bold text-cyan-700 hover:text-cyan-900 inline-flex items-center gap-1"
            >
              View Orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pillarChartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569", fontWeight: 700 }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  formatter={(value) => formatCurrencyMYR(Number(value ?? 0))}
                  contentStyle={{ borderRadius: "12px", borderColor: "#e2e8f0", fontSize: "12px" }}
                />
                <Bar dataKey="revenue" name="Billed Sales" radius={[8, 8, 0, 0]}>
                  {pillarChartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* 4-Pillar Mini Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
            {pillarChartData.map((item) => {
              const meta = getPillarMeta(item.key)
              return (
                <div key={item.key} className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${meta.badgeClass}`}
                  >
                    {meta.shortLabel}
                  </span>
                  <p className="mt-2 text-sm font-black text-slate-900 font-mono">
                    {formatCurrencyMYR(item.revenue)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {item.orders} SOs · {item.projects} Projects
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Pending Work & Action Queue */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-black text-slate-900">Pending Items Queue</h2>
                <p className="text-xs text-slate-500">Items requiring review, approval, or action</p>
              </div>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>

            <div className="space-y-3">
              <Link
                href="/projects/approvals"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                    <Crown className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Projects Awaiting Approval</p>
                    <p className="text-[11px] text-slate-500">Submitted proposals for boss review</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800">
                  {pendingApprovalProjects.length}
                </span>
              </Link>

              <Link
                href="/sales/intake"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-cyan-300 hover:bg-cyan-50/40 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-cyan-50 text-cyan-700">
                    <FileSearch className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">PO / Brief Documents to Review</p>
                    <p className="text-[11px] text-slate-500">Uploaded documents pending SO conversion</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-cyan-100 text-cyan-800">
                  {pendingIntakes.length}
                </span>
              </Link>

              <Link
                href="/projects/timeline"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/40 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Projects with Delayed Tasks</p>
                    <p className="text-[11px] text-slate-500">Rescheduled deliverables needing attention</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800">
                  {delayedProjects.length}
                </span>
              </Link>

              <Link
                href="/projects"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/40 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-50 text-purple-700">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Pending QA &amp; Client Sign-Off</p>
                    <p className="text-[11px] text-slate-500">In-progress projects without final sign-off</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-purple-100 text-purple-800">
                  {pendingQaProjects.length}
                </span>
              </Link>

              <Link
                href="/sales/collections"
                className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-rose-300 hover:bg-rose-50/40 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-50 text-rose-700">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Unpaid / Overdue Invoices (AR)</p>
                    <p className="text-[11px] text-slate-500">Orders with outstanding client balance</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800">
                  {overdueOrders.length}
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Client-Health Heatmap & Customer Follow-Up Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-cyan-600" />
                Customer Follow-Up &amp; Client-Health Heatmap
              </h2>
              <Link
                href="/dashboard/heatmap"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-[11px] font-bold text-cyan-800 transition"
              >
                <MapPin className="h-3 w-3 text-rose-500" />
                Open Interactive Map <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any Health badge to inspect score breakdown &amp; verified proof (overdue invoices, project delays, follow-up logs).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "CRITICAL", "AT_RISK", "HEALTHY", "DORMANT"] as const).map((status) => {
              const count =
                status === "ALL" ? customers.length : healthCounts[status as keyof typeof healthCounts]
              return (
                <button
                  key={status}
                  onClick={() => setHealthFilter(status)}
                  className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
                    healthFilter === status
                      ? "text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {healthFilter === status && (
                    <MorphPill layoutId="dashboard-health-pill" className="bg-slate-900" />
                  )}
                  <span className="relative z-10">
                    {status === "ALL"
                      ? `All (${count})`
                      : `${HEALTH_STATUS_META[status].label} (${count})`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Primary Pillar</th>
                <th className="px-5 py-3">Health</th>
                <th className="px-5 py-3">Outstanding AR</th>
                <th className="px-5 py-3">Last Follow-Up</th>
                <th className="px-5 py-3">Next Follow-Up</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.slice(0, 12).map((c) => {
                const pillarMeta = getPillarMeta(c.primaryPillar)
                const effectiveStatus = c.diagnostic.effectiveStatus
                const healthMeta =
                  HEALTH_STATUS_META[effectiveStatus] || HEALTH_STATUS_META.HEALTHY
                const outstandingAr = c.diagnostic.evidence.metrics.outstandingAr
                const isDue =
                  c.nextFollowUpAt &&
                  new Date(c.nextFollowUpAt).getTime() <= serverNowMs + 2 * 86400_000
                return (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{c.legalName}</p>
                      <p className="text-xs text-slate-500">
                        {c.customerCode}
                        {c.pic ? ` · PIC: ${c.pic}` : ""}
                        {c.phonePrimary ? ` · ${c.phonePrimary}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillarMeta.badgeClass}`}
                      >
                        {pillarMeta.label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setDrawerCustomerId(c.id)}
                        title="Click to inspect why & verified proof"
                        className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer hover:shadow-xs active:scale-95 ${healthMeta.badgeClass}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${healthMeta.dotClass}`} />
                        <span>{healthMeta.label}</span>
                        <span className="font-mono text-[10px] opacity-75">
                          ({c.diagnostic.score})
                        </span>
                        {c.diagnostic.isOverridden && (
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-indigo-500"
                            title="Manual Override Applied"
                          />
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold">
                      {outstandingAr > 0 ? (
                        <span className="text-rose-700">{formatCurrencyMYR(outstandingAr)}</span>
                      ) : (
                        <span className="text-emerald-700">Settled</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {c.lastFollowUpAt ? formatMalaysiaDate(c.lastFollowUpAt, "medium") : "None yet"}
                      {c.followUpNotes && (
                        <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                          {c.followUpNotes}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {c.nextFollowUpAt ? (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isDue ? "text-rose-700" : "text-slate-700"
                          }`}
                        >
                          <CalendarClock className="h-3.5 w-3.5" />
                          {formatMalaysiaDate(c.nextFollowUpAt, "medium")}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not scheduled</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canLogFollowUps ? (
                        <button
                          onClick={() => openFollowUpModal(c)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white transition active:scale-95 cursor-pointer"
                        >
                          <PhoneCall className="h-3.5 w-3.5" /> Log Follow-Up
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">View Only</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filteredCustomers.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">
              No customers match the selected filters.
            </div>
          )}
        </div>
      </div>

      {/* Quick Log Follow-Up Modal */}
      <AnimatePresence>
        {followUpCustomer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
            <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
              <div>
                <h3 className="text-base font-black">Log Customer Follow-Up</h3>
                <p className="text-xs text-slate-300">{followUpCustomer.legalName}</p>
              </div>
              <button
                onClick={() => setFollowUpCustomer(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFollowUp} className="p-6 space-y-4">
              {fuError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {fuError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Channel</label>
                  <select
                    value={fuChannel}
                    onChange={(e) =>
                      setFuChannel(e.target.value as "WHATSAPP" | "CALL" | "EMAIL" | "MEETING")
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="CALL">Phone Call</option>
                    <option value="EMAIL">Email</option>
                    <option value="MEETING">Meeting</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Next Follow-Up Date
                  </label>
                  <input
                    type="date"
                    value={fuNextDate}
                    onChange={(e) => setFuNextDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Discussion / Follow-Up Summary <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={fuSummary}
                  onChange={(e) => setFuSummary(e.target.value)}
                  placeholder="e.g. Confirmed LED campaign renewal quotation for Q1; client reviewing final media slot rate."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Outcome / Action Item
                </label>
                <input
                  type="text"
                  value={fuOutcome}
                  onChange={(e) => setFuOutcome(e.target.value)}
                  placeholder="e.g. Send revised quotation"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFollowUpCustomer(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={fuSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-xs font-bold text-white disabled:opacity-60 cursor-pointer active:scale-95"
                >
                  {fuSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Save Follow-Up
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Health Diagnostic & Evidence Slide-Over Drawer */}
      <HealthDiagnosticDrawer
        customer={drawerCustomer}
        onClose={() => setDrawerCustomerId(null)}
        onCustomerUpdated={handleCustomerUpdated}
        canLogFollowUps={canLogFollowUps}
      />
    </PageEntrance>
  )
}
