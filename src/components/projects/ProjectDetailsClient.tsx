"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PageEntrance } from "@/components/ui/MotionPrimitives"
import {
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  FileSpreadsheet,
  KanbanSquare,
  Layers,
  Sparkles,
  ClipboardCheck,
  DollarSign,
  Building2,
  Send,
  Play,
  CheckCircle2,
  Loader2,
  RotateCcw,
  FileDown,
  FileText,
} from "lucide-react"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"
import { getPillarMeta } from "@/lib/pillars"
import { updateProjectStatusAction } from "@/app/actions/projects"
import { ProjectTimelineTab } from "./ProjectTimelineTab"
import { ProjectCostingTab } from "./ProjectCostingTab"
import { ProjectQaSignOffTab } from "./ProjectQaSignOffTab"
import { ProjectAssetsTab } from "./ProjectAssetsTab"
import { ProjectFinancialTab } from "./ProjectFinancialTab"
import { ProjectFullReportTab } from "./ProjectFullReportTab"
import { ProjectProposalsTab } from "./ProjectProposalsTab"

type TabType = "timeline" | "proposals" | "costing" | "qa" | "assets" | "financial" | "report"

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: "Draft / Quotation", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  PENDING_APPROVAL: {
    label: "Pending Approval",
    cls: "bg-blue-50 text-blue-800 border-blue-200",
  },
  APPROVED: { label: "Approved", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  IN_PROGRESS: { label: "In Progress", cls: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  ON_HOLD: { label: "On Hold", cls: "bg-amber-50 text-amber-800 border-amber-300" },
  COMPLETED: { label: "Completed", cls: "bg-emerald-50 text-emerald-800 border-emerald-300" },
  CANCELLED: { label: "Cancelled", cls: "bg-rose-50 text-rose-800 border-rose-200" },
}

export interface ProjectTabPermissions {
  timeline: boolean
  costing: boolean
  qa: boolean
  assets: boolean
  financial: boolean
  report: boolean
  approvals: boolean
}

const DEFAULT_PERMS: ProjectTabPermissions = {
  timeline: true,
  costing: true,
  qa: true,
  assets: true,
  financial: true,
  report: true,
  approvals: true,
}

export function ProjectDetailsClient({
  project,
  initialTab,
  tabPermissions = DEFAULT_PERMS,
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  project: any
  initialTab?: string
  tabPermissions?: ProjectTabPermissions
}) {
  const router = useRouter()
  const allowedTabs = ([
    ...(tabPermissions.timeline ? ["timeline"] : []),
    ...(tabPermissions.costing || tabPermissions.assets ? ["proposals"] : []),
    ...(tabPermissions.costing ? ["costing"] : []),
    ...(tabPermissions.qa ? ["qa"] : []),
    ...(tabPermissions.assets ? ["assets"] : []),
    ...(tabPermissions.financial ? ["financial"] : []),
    ...(tabPermissions.report ? ["report"] : []),
  ] as TabType[])

  const fallbackTab: TabType = allowedTabs[0] || "timeline"
  const [activeTab, setActiveTab] = useState<TabType>(
    initialTab && allowedTabs.includes(initialTab as TabType)
      ? (initialTab as TabType)
      : fallbackTab
  )
  const [updatingStatus, setUpdatingStatus] = useState(false)

  const totalTasks = project.tasks?.length || 0
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const completedTasks = project.tasks?.filter((t: any) => t.status === "COMPLETED").length || 0
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const statusConfig = STATUS_BADGES[project.status] || {
    label: project.status,
    cls: "bg-slate-100 text-slate-800 border-slate-200",
  }
  const pillarMeta = getPillarMeta(project.pillar)
  const latestQa = project.qaSessions?.[0]

  const changeStatus = async (
    next: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CANCELLED"
  ) => {
    setUpdatingStatus(true)
    await updateProjectStatusAction(project.id, next)
    setUpdatingStatus(false)
    router.refresh()
  }

  return (
    <PageEntrance className="space-y-6 max-w-7xl mx-auto pb-16 print:max-w-none print:pb-0 print:space-y-0">
      {/* Top Breadcrumb & Workflow Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link
            href="/projects"
            className="hover:text-cyan-700 flex items-center gap-1.5 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Digital Projects</span>
          </Link>
          <span>/</span>
          <span className="font-mono text-slate-800 font-bold">{project.projectCode}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/api/projects/${project.id}/pdf?type=full-report`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
          >
            <FileDown className="h-3.5 w-3.5" />
            Full Dossier PDF
          </a>

          {project.status === "DRAFT" && (
            <button
              disabled={updatingStatus}
              onClick={() => changeStatus("PENDING_APPROVAL")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
            >
              {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Submit for Approval
            </button>
          )}
          {project.status === "PENDING_APPROVAL" && (
            <button
              disabled={updatingStatus}
              onClick={() => changeStatus("APPROVED")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
            >
              {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Approve Project
            </button>
          )}
          {project.status === "APPROVED" && (
            <button
              disabled={updatingStatus}
              onClick={() => changeStatus("IN_PROGRESS")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
            >
              {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Start Execution
            </button>
          )}
          {project.status !== "COMPLETED" && project.status !== "CANCELLED" && (
            <button
              disabled={updatingStatus}
              onClick={() => changeStatus("COMPLETED")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
            >
              {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              Mark Completed
            </button>
          )}
          {project.status === "COMPLETED" && (
            <button
              disabled={updatingStatus}
              onClick={() => changeStatus("IN_PROGRESS")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer active:scale-95 transition"
            >
              {updatingStatus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              Reopen Execution
            </button>
          )}

          <select
            aria-label="Change Project Status"
            disabled={updatingStatus}
            value={project.status}
            onChange={(e) =>
              changeStatus(
                e.target.value as
                  | "DRAFT"
                  | "PENDING_APPROVAL"
                  | "APPROVED"
                  | "IN_PROGRESS"
                  | "ON_HOLD"
                  | "COMPLETED"
                  | "CANCELLED"
              )
            }
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer focus:outline-none ${statusConfig.cls}`}
          >
            <option value="DRAFT">Draft / Quotation</option>
            <option value="PENDING_APPROVAL">Pending Approval</option>
            <option value="APPROVED">Approved</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Header Banner */}
      <div
        className={`bg-white border border-slate-200 rounded-2xl p-6 shadow-xs ${
          activeTab === "report" ? "print:hidden" : ""
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold bg-slate-100 border border-slate-200 text-slate-800 px-2.5 py-1 rounded-md">
                {project.projectCode}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillarMeta.badgeClass}`}
              >
                {pillarMeta.label}
              </span>
              {(project.clientName || project.customer?.legalName) && (
                <span className="text-xs text-slate-600 font-semibold flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {project.clientName || project.customer?.legalName}
                </span>
              )}
              {project.salesOrder && (
                <Link
                  href={`/sales/orders/${project.salesOrder.id}`}
                  className="text-xs font-mono font-bold text-cyan-700 hover:underline bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200"
                >
                  SO: {project.salesOrder.internalSoNo}
                </Link>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {project.title}
            </h1>

            {project.description && (
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                {project.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 pt-1">
              {project.siteOrPlatform && (
                <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span className="font-medium">{project.siteOrPlatform}</span>
                </div>
              )}
              {project.projectManager && (
                <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-medium">PM: {project.projectManager}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-medium">
                  {project.startDate ? formatMalaysiaDate(project.startDate, "medium") : "Start: TBD"}
                  {" → "}
                  {project.targetCompletionDate
                    ? formatMalaysiaDate(project.targetCompletionDate, "medium")
                    : "Target: TBD"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 min-w-[260px]">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-600 font-medium">Delivery Progress</span>
                <span className="font-bold text-emerald-700 font-mono text-sm">
                  {progressPercent}%
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="flex justify-between items-center gap-3 text-[10px] text-slate-500 mt-2">
                <span>
                  {completedTasks} of {totalTasks} tasks done
                </span>
                <span>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {project.tasks?.filter((t: any) => t.status === "DELAYED").length || 0} rescheduled
                </span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                  Proposal Valuation
                </span>
                <span className="text-sm font-black text-rose-700 font-mono">
                  {formatCurrencyMYR(project.proposalValuation || 0)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                  Costing / BQ
                </span>
                <span className="text-sm font-black text-slate-900 font-mono">
                  {formatCurrencyMYR(project.totalBqAmount || 0)}
                </span>
              </div>
              <div className="col-span-2 pt-2 border-t border-slate-200/80 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  QA Sign-Off
                </span>
                <span
                  className={`text-xs font-bold font-mono ${
                    latestQa?.overallResult === "PASSED" ? "text-emerald-700" : "text-amber-600"
                  }`}
                >
                  {latestQa?.overallResult || "PENDING"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto pb-px print:hidden">
        {tabPermissions.timeline && (
          <button
            type="button"
            onClick={() => setActiveTab("timeline")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "timeline"
                ? "text-blue-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "timeline" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 rounded-full" />
            )}
            <KanbanSquare className="w-4 h-4" />
            <span>1. Work Plan &amp; Timeline</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-mono">
              {project.tasks?.length || 0}
            </span>
          </button>
        )}

        {(tabPermissions.costing || tabPermissions.assets) && (
          <button
            type="button"
            onClick={() => setActiveTab("proposals")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "proposals"
                ? "text-rose-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "proposals" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-rose-600 rounded-full" />
            )}
            <FileText className="w-4 h-4" />
            <span>2. Proposals &amp; Valuation</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-50 text-rose-700 border border-rose-200 font-mono">
              {project.proposals?.length || 0}
            </span>
          </button>
        )}

        {tabPermissions.costing && (
          <button
            type="button"
            onClick={() => setActiveTab("costing")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "costing"
                ? "text-emerald-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "costing" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600 rounded-full" />
            )}
            <FileSpreadsheet className="w-4 h-4" />
            <span>3. Costing &amp; Quotation</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-mono">
              {project.bqItems?.length || 0}
            </span>
          </button>
        )}

        {tabPermissions.qa && (
          <button
            type="button"
            onClick={() => setActiveTab("qa")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "qa"
                ? "text-purple-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "qa" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-purple-600 rounded-full" />
            )}
            <ClipboardCheck className="w-4 h-4" />
            <span>4. QA &amp; Client Sign-Off</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-mono">
              {latestQa?.items?.length || project.bqItems?.length || 0}
            </span>
          </button>
        )}

        {tabPermissions.assets && (
          <button
            type="button"
            onClick={() => setActiveTab("assets")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "assets"
                ? "text-teal-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "assets" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-teal-600 rounded-full" />
            )}
            <Layers className="w-4 h-4" />
            <span>5. Briefs, Mockups &amp; Specs</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-700 border border-slate-200 font-mono">
              {project.assets?.length || 0}
            </span>
          </button>
        )}

        {tabPermissions.financial && (
          <button
            type="button"
            onClick={() => setActiveTab("financial")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "financial"
                ? "text-amber-800 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "financial" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-600 rounded-full" />
            )}
            <DollarSign className="w-4 h-4" />
            <span>6. Finance &amp; Supporting Docs</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-50 text-amber-800 border border-amber-200 font-mono">
              {(project.purchaseOrders?.length || 0) +
                (project.invoices?.length || 0) +
                (project.receipts?.length || 0) +
                (project.supportingDocs?.length || 0)}
            </span>
          </button>
        )}

        {tabPermissions.report && (
          <button
            type="button"
            onClick={() => setActiveTab("report")}
            className={`relative flex items-center gap-2 px-4 py-3 text-xs whitespace-nowrap cursor-pointer transition active:scale-95 ${
              activeTab === "report"
                ? "text-indigo-700 font-bold"
                : "text-slate-600 hover:text-slate-900 font-medium"
            }`}
          >
            {activeTab === "report" && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-indigo-600 rounded-full" />
            )}
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>7. Executive Report (AI)</span>
          </button>
        )}
      </div>

      {/* Instant Tab Content */}
      <div key={activeTab} className="bo2-fade-in">
        {activeTab === "timeline" && tabPermissions.timeline && (
          <ProjectTimelineTab projectId={project.id} tasks={project.tasks || []} />
        )}
        {activeTab === "proposals" && (tabPermissions.costing || tabPermissions.assets) && (
          <ProjectProposalsTab
            projectId={project.id}
            proposals={project.proposals || []}
            activeValuation={project.proposalValuation || 0}
          />
        )}
        {activeTab === "costing" && tabPermissions.costing && (
          <ProjectCostingTab projectId={project.id} initialItems={project.bqItems || []} />
        )}
        {activeTab === "qa" && tabPermissions.qa && (
          <ProjectQaSignOffTab projectId={project.id} project={project} />
        )}
        {activeTab === "assets" && tabPermissions.assets && (
          <ProjectAssetsTab projectId={project.id} assets={project.assets || []} />
        )}
        {activeTab === "financial" && tabPermissions.financial && (
          <ProjectFinancialTab projectId={project.id} project={project} />
        )}
        {activeTab === "report" && tabPermissions.report && (
          <ProjectFullReportTab projectId={project.id} project={project} />
        )}
      </div>
    </PageEntrance>
  )
}
