"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  ClipboardCheck,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Loader2,
  Printer,
} from "lucide-react"
import { saveProjectQaSession } from "@/app/actions/projects"

interface QaItemRow {
  deliverableTitle: string
  deliveryStatus: string
  qaResult: string
  remarks: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectQaSignOffTab({ projectId, project }: { projectId: string; project: any }) {
  const router = useRouter()
  const existing = project.qaSessions?.[0]

  const [qaId, setQaId] = useState<string | undefined>(existing?.id)
  const [reviewerName, setReviewerName] = useState<string>(
    existing?.reviewerName || project.projectManager || ""
  )
  const [reviewerPhone, setReviewerPhone] = useState<string>(existing?.reviewerPhone || "")
  const [platformOrSite, setPlatformOrSite] = useState<string>(
    existing?.platformOrSite || project.siteOrPlatform || ""
  )
  const [clientEntity, setClientEntity] = useState<string>(
    existing?.clientEntity || project.clientName || ""
  )
  const [overallResult, setOverallResult] = useState<string>(existing?.overallResult || "PENDING")
  const [verifiedBySign, setVerifiedBySign] = useState<string>(
    existing?.verifiedBySign || project.projectManager || ""
  )
  const [clientSign, setClientSign] = useState<string>(existing?.clientSign || "")
  const [notes, setNotes] = useState<string>(existing?.notes || "")

  const [items, setItems] = useState<QaItemRow[]>(() => {
    if (existing?.items?.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return existing.items.map((it: any) => ({
        deliverableTitle: it.deliverableTitle,
        deliveryStatus: it.deliveryStatus || "COMPLETED",
        qaResult: it.qaResult || "PASS",
        remarks: it.remarks || "",
      }))
    }
    if (project.bqItems?.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return project.bqItems.map((b: any) => ({
        deliverableTitle: b.description,
        deliveryStatus: "COMPLETED",
        qaResult: "PASS",
        remarks: "",
      }))
    }
    return [
      {
        deliverableTitle: "Deliverable QA & Live Verification",
        deliveryStatus: "COMPLETED",
        qaResult: "PASS",
        remarks: "",
      },
    ]
  })

  const [isSaving, setIsSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  const handleSyncFromCosting = () => {
    if (!project.bqItems?.length) return
    setItems(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      project.bqItems.map((b: any) => ({
        deliverableTitle: b.description,
        deliveryStatus: "COMPLETED",
        qaResult: "PASS",
        remarks: "",
      }))
    )
    setStatusMsg({ type: "success", text: "Checklist populated from project costing items." })
  }

  const handleSave = async () => {
    setIsSaving(true)
    setStatusMsg(null)
    const res = await saveProjectQaSession(projectId, {
      qaId,
      reviewerName,
      reviewerPhone,
      platformOrSite,
      clientEntity,
      overallResult,
      notes,
      verifiedBySign,
      clientSign,
      items,
    })
    setIsSaving(false)
    if (res.success) {
      if (res.qaId) setQaId(res.qaId)
      setStatusMsg({ type: "success", text: "QA & Client Sign-Off saved successfully." })
      router.refresh()
    } else {
      setStatusMsg({ type: "error", text: res.error || "Failed to save QA sign-off." })
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-purple-600" />
            QA &amp; Client Delivery Sign-Off
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify LED playback/calibration, Content final cuts, Ad campaign launch checks, or System AIO acceptance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleSyncFromCosting}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync from Costing
          </button>
          <a
            href={`/api/projects/${projectId}/pdf?type=qa`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
          >
            <Printer className="h-3.5 w-3.5" /> Export QA Sign-Off PDF
          </a>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Sign-Off
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            statusMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Metadata Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 shadow-xs">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            QA / Delivery Lead
          </label>
          <input
            type="text"
            value={reviewerName}
            onChange={(e) => setReviewerName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Contact No.
          </label>
          <input
            type="text"
            value={reviewerPhone}
            onChange={(e) => setReviewerPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Site / Platform
          </label>
          <input
            type="text"
            value={platformOrSite}
            onChange={(e) => setPlatformOrSite(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Client Entity
          </label>
          <input
            type="text"
            value={clientEntity}
            onChange={(e) => setClientEntity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Overall Result
          </label>
          <select
            value={overallResult}
            onChange={(e) => setOverallResult(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
          >
            <option value="PENDING">PENDING</option>
            <option value="PASSED">PASSED / SIGNED OFF</option>
            <option value="REVISION_REQUIRED">REVISION REQUIRED</option>
          </select>
        </div>
      </div>

      {/* Checklist Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Deliverable / Quality Check</th>
              <th className="px-4 py-3 w-40">Delivery Status</th>
              <th className="px-4 py-3 w-36">QA Outcome</th>
              <th className="px-4 py-3">Client / QA Remarks</th>
              <th className="px-3 py-3 w-12 print:hidden"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((it, idx) => (
              <tr key={idx}>
                <td className="px-4 py-2.5">
                  <input
                    type="text"
                    value={it.deliverableTitle}
                    onChange={(e) => {
                      const next = [...items]
                      next[idx].deliverableTitle = e.target.value
                      setItems(next)
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </td>
                <td className="px-4 py-2.5">
                  <select
                    value={it.deliveryStatus}
                    onChange={(e) => {
                      const next = [...items]
                      next[idx].deliveryStatus = e.target.value
                      setItems(next)
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="IN_PROGRESS">IN PROGRESS</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <select
                    value={it.qaResult}
                    onChange={(e) => {
                      const next = [...items]
                      next[idx].qaResult = e.target.value
                      setItems(next)
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold"
                  >
                    <option value="PASS">PASS</option>
                    <option value="REVISION">REVISION</option>
                    <option value="PENDING">PENDING</option>
                    <option value="NA">N/A</option>
                  </select>
                </td>
                <td className="px-4 py-2.5">
                  <input
                    type="text"
                    value={it.remarks}
                    onChange={(e) => {
                      const next = [...items]
                      next[idx].remarks = e.target.value
                      setItems(next)
                    }}
                    placeholder="Notes or revision feedback..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </td>
                <td className="px-3 py-2.5 text-center print:hidden">
                  <button
                    type="button"
                    onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-3 bg-slate-50 border-t border-slate-200 print:hidden">
          <button
            type="button"
            onClick={() =>
              setItems([
                ...items,
                {
                  deliverableTitle: "",
                  deliveryStatus: "COMPLETED",
                  qaResult: "PASS",
                  remarks: "",
                },
              ])
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Check Item
          </button>
        </div>
      </div>

      {/* Sign-Off Block */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 shadow-xs">
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Internal QA Verified By
          </label>
          <input
            type="text"
            value={verifiedBySign}
            onChange={(e) => setVerifiedBySign(e.target.value)}
            placeholder="Name of QA / PM"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Client Sign-Off / PIC Name
          </label>
          <input
            type="text"
            value={clientSign}
            onChange={(e) => setClientSign(e.target.value)}
            placeholder="Client approver name"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
            Handover Notes
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Final handover or launch notes"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
      </div>
    </div>
  )
}
