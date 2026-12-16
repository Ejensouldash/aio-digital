"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import {
  PageEntrance,
  StaggerContainer,
  StaggerItem,
  MorphPill,
} from "@/components/ui/MotionPrimitives"
import {
  Plus,
  FolderKanban,
  Clock,
  FileSpreadsheet,
  ShoppingCart,
  ChevronRight,
  MapPin,
  User,
  Crown,
  CalendarClock,
  DollarSign,
  Search,
  Filter,
  RotateCcw,
  FileText,
} from "lucide-react"
import { SERVICE_PILLARS, getPillarMeta, type ServicePillarKey } from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"

export interface ProjectSummaryItem {
  id: string
  projectCode: string
  pillar: ServicePillarKey
  title: string
  description: string | null
  siteOrPlatform: string | null
  projectManager: string | null
  clientName: string | null
  status: string
  startDate: string | null
  targetCompletionDate: string | null
  totalBqAmount: number
  totalPoAmount: number
  totalInvoicedAmount: number
  proposalValuation: number
  progressPercent: number
  qaStatus: string
  counts: {
    tasks: number
    bqItems: number
    assets: number
    proposals?: number
    purchaseOrders: number
    deliveryOrders: number
    invoices: number
    receipts?: number
    supportingDocs?: number
  }
}

const STATUS_BADGES: Record<string, { label: string; badgeClass: string }> = {
  DRAFT: { label: "Draft / Quotation", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
  PENDING_APPROVAL: {
    label: "Pending Approval",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  APPROVED: { label: "Approved", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  IN_PROGRESS: { label: "In Progress", badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  ON_HOLD: { label: "On Hold", badgeClass: "bg-amber-50 text-amber-700 border-amber-200" },
  COMPLETED: { label: "Completed", badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-300" },
  CANCELLED: { label: "Cancelled", badgeClass: "bg-rose-50 text-rose-800 border-rose-200" },
}

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "DRAFT", label: "Draft / Quotation" },
  { value: "PENDING_APPROVAL", label: "Pending Approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "ON_HOLD", label: "On Hold" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
]

export function ProjectsCatalogClient({ projects }: { projects: ProjectSummaryItem[] }) {
  const [pillarFilter, setPillarFilter] = useState<"ALL" | ServicePillarKey>("ALL")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")
  const [search, setSearch] = useState("")

  const hasActiveFilters =
    pillarFilter !== "ALL" || statusFilter !== "ALL" || search.trim().length > 0

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects.filter((p) => {
      if (pillarFilter !== "ALL" && p.pillar !== pillarFilter) return false
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        p.projectCode.toLowerCase().includes(q) ||
        (p.clientName && p.clientName.toLowerCase().includes(q)) ||
        (p.siteOrPlatform && p.siteOrPlatform.toLowerCase().includes(q)) ||
        (p.projectManager && p.projectManager.toLowerCase().includes(q))
      )
    })
  }, [projects, pillarFilter, statusFilter, search])

  const activeCount = filtered.filter((p) =>
    ["APPROVED", "IN_PROGRESS"].includes(p.status)
  ).length
  const pendingApprovalCount = filtered.filter((p) => p.status === "PENDING_APPROVAL").length
  const totalValuation = filtered.reduce((sum, p) => sum + (p.proposalValuation || 0), 0)
  const totalBudget = filtered.reduce((sum, p) => sum + (p.totalBqAmount || 0), 0)
  const totalPo = filtered.reduce((sum, p) => sum + (p.totalPoAmount || 0), 0)

  const resetFilters = () => {
    setPillarFilter("ALL")
    setStatusFilter("ALL")
    setSearch("")
  }

  return (
    <PageEntrance className="max-w-7xl mx-auto space-y-6 pb-16">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[11px] font-bold uppercase tracking-wider">
            <FolderKanban className="h-3.5 w-3.5" /> Digital Delivery &amp; Production Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Digital Projects Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Manage LED deployments, Content Creation shoots, Advertisement campaigns, System AIO rollouts, and Rental solutions — from proposals &amp; valuation to supporting documents and QA sign-off.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/projects/approvals"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 border border-slate-700 transition"
          >
            <Crown className="h-4 w-4 text-amber-400" /> Approvals ({pendingApprovalCount})
          </Link>
          <Link
            href="/projects/timeline"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 border border-slate-700 transition"
          >
            <CalendarClock className="h-4 w-4 text-cyan-400" /> Timeline
          </Link>
          <Link
            href="/projects/financial"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-100 border border-slate-700 transition"
          >
            <DollarSign className="h-4 w-4 text-emerald-400" /> Finance
          </Link>
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black uppercase tracking-wider transition shadow-sm"
          >
            <Plus className="h-4 w-4" /> New Project
          </Link>
        </div>
      </div>

      {/* KPI Metrics */}
      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StaggerItem className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold uppercase tracking-wider mb-1.5">
            <span>Total Projects</span>
            <FolderKanban className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-black text-slate-900">{filtered.length}</div>
          <p className="text-xs text-slate-500 mt-1">{activeCount} active in execution</p>
        </StaggerItem>

        <StaggerItem className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-amber-700 text-xs font-bold uppercase tracking-wider mb-1.5">
            <span>Pending Approval</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-black text-amber-600">{pendingApprovalCount}</div>
          <p className="text-xs text-slate-500 mt-1">Awaiting sign-off</p>
        </StaggerItem>

        <StaggerItem className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-rose-700 text-xs font-bold uppercase tracking-wider mb-1.5">
            <span>Proposal Valuation</span>
            <FileText className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-700 font-mono">
            {formatCurrencyMYR(totalValuation)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Active proposal value</p>
        </StaggerItem>

        <StaggerItem className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-emerald-700 text-xs font-bold uppercase tracking-wider mb-1.5">
            <span>Costing / BQ Ceiling</span>
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono">
            {formatCurrencyMYR(totalBudget)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Approved budget total</p>
        </StaggerItem>

        <StaggerItem className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-purple-700 text-xs font-bold uppercase tracking-wider mb-1.5">
            <span>Vendor PO</span>
            <ShoppingCart className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-purple-700 font-mono">
            {formatCurrencyMYR(totalPo)}
          </div>
          <p className="text-xs text-slate-500 mt-1">Committed POs</p>
        </StaggerItem>
      </StaggerContainer>

      {/* Filters: Category/Pillar + Status + Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPillarFilter("ALL")}
              className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
                pillarFilter === "ALL"
                  ? "text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {pillarFilter === "ALL" && (
                <MorphPill layoutId="projects-pillar-pill" className="bg-slate-900" />
              )}
              <span className="relative z-10">All Categories</span>
            </button>
            {SERVICE_PILLARS.map((p) => (
              <button
                type="button"
                key={p.key}
                onClick={() => setPillarFilter(p.key)}
                className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer active:scale-95 ${
                  pillarFilter === p.key
                    ? "text-white border-cyan-600"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {pillarFilter === p.key && (
                  <MorphPill layoutId="projects-pillar-pill" className="bg-cyan-600" />
                )}
                <span className="relative z-10">{p.shortLabel}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex items-center">
              <Filter className="h-3.5 w-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <select
                aria-label="Filter by Project Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-44 pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-cyan-600 cursor-pointer"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code, title, client, PIC..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium outline-none focus:border-cyan-600"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        {hasActiveFilters && (
          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
            <span>
              Showing <strong className="text-slate-800">{filtered.length}</strong> of{" "}
              <strong className="text-slate-800">{projects.length}</strong> projects
            </span>
          </div>
        )}
      </div>

      {/* Project List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((project) => {
          const pillarMeta = getPillarMeta(project.pillar)
          const statusMeta = STATUS_BADGES[project.status] || {
            label: project.status,
            badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
          }
          const docsCount =
            (project.counts.purchaseOrders || 0) +
            (project.counts.invoices || 0) +
            (project.counts.receipts || 0) +
            (project.counts.supportingDocs || 0)

          return (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-cyan-400 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 flex flex-col justify-between gap-4 h-full"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-md border border-slate-200">
                      {project.projectCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillarMeta.badgeClass}`}
                    >
                      {pillarMeta.shortLabel}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-black text-slate-900 group-hover:text-cyan-700 transition-colors">
                    {project.title}
                  </h3>
                  {project.clientName && (
                    <p className="text-xs font-semibold text-slate-600 mt-0.5">
                      Client: {project.clientName}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  {project.siteOrPlatform && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-rose-500" />
                      {project.siteOrPlatform}
                    </span>
                  )}
                  {project.projectManager && (
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-blue-600" />
                      {project.projectManager}
                    </span>
                  )}
                  <span>
                    Target:{" "}
                    {project.targetCompletionDate
                      ? formatMalaysiaDate(project.targetCompletionDate, "medium")
                      : "TBD"}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">
                    Progress ({project.progressPercent}%)
                  </span>
                  <div className="flex items-center gap-3 font-mono font-bold">
                    {project.proposalValuation > 0 && (
                      <span
                        className="text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded text-[11px]"
                        title="Active Proposal Valuation"
                      >
                        Val: {formatCurrencyMYR(project.proposalValuation)}
                      </span>
                    )}
                    <span className="text-slate-900" title="BQ / Costing Ceiling">
                      {formatCurrencyMYR(project.totalBqAmount)}
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all"
                    style={{ width: `${project.progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>
                    {project.counts.tasks} tasks · {project.counts.proposals || 0} proposal ·{" "}
                    {docsCount} docs · QA:{" "}
                    <strong className="text-slate-700">{project.qaStatus}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-cyan-700 group-hover:translate-x-0.5 transition-transform">
                    Open <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FolderKanban className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-slate-800">No digital projects found</p>
          <p className="text-xs text-slate-500 mt-1">
            {hasActiveFilters
              ? "Try adjusting your Category, Status, or search keyword filters."
              : "Create your first LED, Content Creation, Advertisement, System AIO, or Rental project."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset All Filters
            </button>
          )}
        </div>
      )}
    </PageEntrance>
  )
}
