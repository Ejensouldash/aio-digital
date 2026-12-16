"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Crown,
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Clock,
  Loader2,
} from "lucide-react"
import { updateProjectStatusAction } from "@/app/actions/projects"
import { getPillarMeta } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"

export function ApprovalsQueueClient({
  projects,
}: {
  projects: Array<{
    id: string
    projectCode: string
    pillar: string
    title: string
    clientName: string | null
    status: string
    totalBqAmount: number
    approvalRemarks: string | null
    _count: { bqItems: number; tasks: number }
  }>
}) {
  const router = useRouter()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [remarksById, setRemarksById] = useState<Record<string, string>>({})

  const pendingList = projects.filter((p) => p.status === "PENDING_APPROVAL")
  const draftList = projects.filter((p) => p.status === "DRAFT" || p.status === "ON_HOLD")
  const approvedList = projects.filter((p) =>
    ["APPROVED", "IN_PROGRESS", "COMPLETED"].includes(p.status)
  )

  const handleAction = async (
    projectId: string,
    status: "APPROVED" | "ON_HOLD" | "PENDING_APPROVAL"
  ) => {
    setBusyId(projectId)
    await updateProjectStatusAction(projectId, status, remarksById[projectId] || undefined)
    setBusyId(null)
    router.refresh()
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      <Link
        href="/projects"
        className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Digital Projects
      </Link>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider mb-2">
          <Crown className="h-3.5 w-3.5" /> Executive Approvals Queue
        </div>
        <h1 className="text-2xl font-black text-slate-900">Project Proposal &amp; Budget Sign-Off</h1>
        <p className="text-xs text-slate-500 mt-1">
          Review submitted project costing estimates, add management remarks, and approve execution.
        </p>
      </div>

      {/* Pending Approvals */}
      <div className="space-y-3">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-600" /> Pending Management Approval ({pendingList.length})
        </h2>

        {pendingList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No projects are currently waiting for approval.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingList.map((p) => {
              const pillar = getPillarMeta(p.pillar)
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-blue-200 p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          {p.projectCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillar.badgeClass}`}
                        >
                          {pillar.shortLabel}
                        </span>
                      </div>
                      <h3 className="text-base font-black text-slate-900 mt-1">{p.title}</h3>
                      <p className="text-xs text-slate-500">
                        {p.clientName || "Internal"} · {p._count.bqItems} costing items ·{" "}
                        {p._count.tasks} tasks
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Budget Ceiling
                      </span>
                      <span className="text-base font-black font-mono text-slate-900">
                        {formatCurrencyMYR(p.totalBqAmount)}
                      </span>
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Optional approval or revision remarks..."
                    value={remarksById[p.id] || ""}
                    onChange={(e) =>
                      setRemarksById((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/projects/${p.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-cyan-700"
                    >
                      Inspect Full Project <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={busyId === p.id}
                        onClick={() => handleAction(p.id, "ON_HOLD")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Request Revision
                      </button>
                      <button
                        disabled={busyId === p.id}
                        onClick={() => handleAction(p.id, "APPROVED")}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {busyId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Drafts Ready to Submit */}
      {draftList.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-700">
            Drafts &amp; On Hold ({draftList.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {draftList.map((p) => (
              <div
                key={p.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-slate-700 mr-2">
                    {p.projectCode}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{p.title}</span>
                  <span className="ml-2 text-xs font-mono text-slate-500">
                    ({formatCurrencyMYR(p.totalBqAmount)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/projects/${p.id}`}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Open
                  </Link>
                  <button
                    disabled={busyId === p.id}
                    onClick={() => handleAction(p.id, "PENDING_APPROVAL")}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white cursor-pointer"
                  >
                    Submit for Approval
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Approved History */}
      {approvedList.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-700">
            Approved &amp; Active ({approvedList.length})
          </h2>
          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {approvedList.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-emerald-700 mr-2">
                    {p.projectCode}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{p.title}</span>
                  <span className="ml-2 text-xs text-slate-500">· {p.status}</span>
                </div>
                <Link
                  href={`/projects/${p.id}`}
                  className="text-xs font-bold text-cyan-700 hover:text-cyan-900"
                >
                  View Project →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
