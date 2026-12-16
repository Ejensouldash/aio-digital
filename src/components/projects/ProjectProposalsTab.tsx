"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  FileText,
  Upload,
  Eye,
  Download,
  Trash2,
  CheckCircle2,
  Loader2,
  X,
  Star,
  AlertCircle,
} from "lucide-react"
import {
  uploadProjectProposal,
  setActiveProjectProposal,
  deleteProjectProposal,
} from "@/app/actions/projects"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"

interface ProposalRow {
  id: string
  versionNumber: number
  title: string
  valuationAmount: number
  status: string
  fileName: string
  fileUrl: string
  fileKey: string | null
  fileSize: number | null
  notes: string | null
  uploadedBy: string | null
  createdAt: string
}

function buildDownloadHref(url: string) {
  if (url.startsWith("/api/projects/files?")) {
    return `${url}&download=1`
  }
  return url
}

function formatFileSize(bytes?: number | null) {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function ProjectProposalsTab({
  projectId,
  proposals = [],
  activeValuation = 0,
}: {
  projectId: string
  proposals: ProposalRow[]
  activeValuation: number
}) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState("")
  const [valuationAmount, setValuationAmount] = useState("")
  const [notes, setNotes] = useState("")
  const [setAsActive, setSetAsActive] = useState(true)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [previewProposal, setPreviewProposal] = useState<ProposalRow | null>(null)

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) {
      setMsg({ type: "error", text: "Please select a Proposal PDF file." })
      return
    }
    const parsedVal = parseFloat(valuationAmount || "0")
    if (Number.isNaN(parsedVal) || parsedVal < 0) {
      setMsg({ type: "error", text: "Please enter a valid Valuation amount (RM)." })
      return
    }

    setUploading(true)
    setMsg(null)
    const fd = new FormData()
    fd.append("title", title.trim())
    fd.append("valuationAmount", String(parsedVal))
    fd.append("notes", notes.trim())
    fd.append("setAsActive", String(setAsActive))
    fd.append("file", selectedFile)

    const res = await uploadProjectProposal(projectId, fd)
    setUploading(false)

    if (res.success) {
      setTitle("")
      setValuationAmount("")
      setNotes("")
      setSelectedFile(null)
      if (fileRef.current) fileRef.current.value = ""
      setMsg({ type: "success", text: "Proposal PDF & Valuation attached successfully." })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to attach proposal." })
    }
  }

  const handleSetActive = async (proposalId: string) => {
    setBusyId(proposalId)
    setMsg(null)
    const res = await setActiveProjectProposal(proposalId, projectId)
    setBusyId(null)
    if (res.success) {
      setMsg({ type: "success", text: "Active proposal and project valuation updated." })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to update active proposal." })
    }
  }

  const handleDelete = async (proposal: ProposalRow) => {
    if (!confirm(`Delete Proposal v${proposal.versionNumber} (${proposal.title})?`)) return
    setBusyId(proposal.id)
    setMsg(null)
    const res = await deleteProjectProposal(proposal.id, projectId)
    setBusyId(null)
    if (res.success) {
      setMsg({ type: "success", text: `Deleted Proposal v${proposal.versionNumber}.` })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to delete proposal." })
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Valuation Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Active Proposal Valuation
          </span>
          <p className="text-2xl font-black font-mono text-rose-700 mt-1">
            {formatCurrencyMYR(activeValuation)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Proposal Versions
          </span>
          <p className="text-2xl font-black text-slate-900 mt-1">{proposals.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Active Document
          </span>
          <p className="text-xs font-bold text-slate-800 mt-2 truncate">
            {proposals.find((p) => p.status === "ACTIVE")?.fileName ||
              proposals[0]?.fileName ||
              "No proposal attached yet"}
          </p>
        </div>
      </div>

      {/* Attach New Proposal Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
      >
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Upload className="h-4 w-4 text-rose-600" />
            Attach New Proposal (PDF) &amp; Valuation
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload a new proposal PDF version with its RM valuation. Setting it as active automatically marks previous active versions as superseded and updates the project card valuation.
          </p>
        </div>

        {msg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
              msg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {msg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {msg.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Proposal Title (e.g. Proposal v${proposals.length + 1} — Final Scope)`}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-rose-500"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={valuationAmount}
            onChange={(e) => setValuationAmount(e.target.value)}
            placeholder="Valuation Amount (RM) *"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-rose-500"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes / revision summary (optional)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              required
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-rose-50 file:text-rose-700 file:font-bold cursor-pointer"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={setAsActive}
                onChange={(e) => setSetAsActive(e.target.checked)}
                className="rounded border-slate-300 text-rose-600"
              />
              Set as Active Proposal
            </label>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 transition"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Attach Proposal PDF
          </button>
        </div>
      </form>

      {/* Proposal Version History */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
            Proposal Revision History ({proposals.length})
          </h4>
        </div>

        <div className="divide-y divide-slate-100">
          {proposals.map((p) => {
            const isActive = p.status === "ACTIVE" || p.status === "APPROVED"
            return (
              <div
                key={p.id}
                className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  isActive ? "bg-rose-50/30" : "bg-white"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`p-2.5 rounded-xl border shrink-0 ${
                      isActive
                        ? "bg-rose-100 text-rose-700 border-rose-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-black px-2 py-0.5 rounded bg-slate-900 text-white">
                        v{p.versionNumber}
                      </span>
                      <span className="text-sm font-black text-slate-900 truncate">{p.title}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {p.fileName}
                      {p.fileSize ? ` · ${formatFileSize(p.fileSize)}` : ""} · Uploaded by{" "}
                      <strong className="text-slate-700">{p.uploadedBy || "Team"}</strong> on{" "}
                      {formatMalaysiaDate(p.createdAt, "medium")}
                    </p>
                    {p.notes && <p className="text-xs text-slate-600 italic">{p.notes}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <div className="text-right mr-2">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Valuation
                    </span>
                    <span className="font-mono text-sm font-black text-rose-700">
                      {formatCurrencyMYR(p.valuationAmount)}
                    </span>
                  </div>

                  {!isActive && (
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleSetActive(p.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
                    >
                      <Star className="h-3.5 w-3.5" /> Set Active
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPreviewProposal(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-200 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>

                  <a
                    href={buildDownloadHref(p.fileUrl)}
                    download={p.fileName}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>

                  <button
                    type="button"
                    disabled={busyId === p.id}
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete Proposal"
                  >
                    {busyId === p.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )
          })}

          {proposals.length === 0 && (
            <div className="p-10 text-center text-xs text-slate-500">
              No proposal PDFs attached yet. Upload Proposal v1 with its valuation above.
            </div>
          )}
        </div>
      </div>

      {/* Inline PDF Preview Modal */}
      {previewProposal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 bo2-fade-in">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 truncate">
                  v{previewProposal.versionNumber} · {previewProposal.title}
                </p>
                <p className="text-[11px] text-slate-500">
                  Valuation:{" "}
                  <strong className="font-mono text-rose-700">
                    {formatCurrencyMYR(previewProposal.valuationAmount)}
                  </strong>{" "}
                  · {previewProposal.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildDownloadHref(previewProposal.fileUrl)}
                  download={previewProposal.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewProposal(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
            </div>
            <div className="p-3 bg-slate-100 flex-1 overflow-hidden">
              <iframe
                src={previewProposal.fileUrl}
                title={previewProposal.title}
                className="w-full h-[74vh] rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
