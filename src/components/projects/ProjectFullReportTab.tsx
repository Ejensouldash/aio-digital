"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import {
  Sparkles,
  Save,
  Loader2,
  Printer,
  Edit3,
  FileText,
  FileDown,
  Clock,
  DollarSign,
  ClipboardCheck,
  ShieldCheck,
} from "lucide-react"
import {
  generateDigitalProjectAiSummary,
  updateDigitalProjectAiSummary,
} from "@/app/actions/project-ai"
import { formatCurrencyMYR, formatMalaysiaDateTime } from "@/lib/dateTime"
import { ProMarkdown } from "@/components/ui/ProMarkdown"
import { ProjectPrintDossier } from "./ProjectPrintDossier"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectFullReportTab({ projectId, project }: { projectId: string; project: any }) {
  const router = useRouter()
  const [summary, setSummary] = useState<string>(project.aiSummary || "")
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isPrintPreview, setIsPrintPreview] = useState(false)
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const tasks = project.tasks || []
  const totalTasks = tasks.length
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const completedTasks = tasks.filter((t: any) => t.status === "COMPLETED").length
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const totalBq = project.totalBqAmount || 0
  const totalPo = project.totalPoAmount || 0
  const latestQa = project.qaSessions?.[0]

  const handleGenerate = async () => {
    setIsGenerating(true)
    setMsg(null)
    const res = await generateDigitalProjectAiSummary(projectId)
    setIsGenerating(false)
    if (res.success && res.aiSummary) {
      setSummary(res.aiSummary)
      setIsEditing(false)
      setMsg({
        type: "success",
        text: `Executive summary generated (${res.modelUsed || "Gemini AI"}).`,
      })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to generate report." })
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setMsg(null)
    const res = await updateDigitalProjectAiSummary(projectId, summary)
    setIsSaving(false)
    if (res.success) {
      setIsEditing(false)
      setMsg({ type: "success", text: "Report notes saved." })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to save." })
    }
  }

  return (
    <div className="space-y-5 print:space-y-0">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs print:hidden">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            Executive Project Dossier &amp; Full Report
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {project.aiGeneratedAt
              ? `Last AI synthesis: ${formatMalaysiaDateTime(project.aiGeneratedAt)}`
              : "Consolidated corporate report binding AI synthesis, work plan timeline, BQ costing, PO finance, specs, and QA sign-off."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsEditing(!isEditing)
              setIsPrintPreview(false)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer active:scale-95 transition"
          >
            <Edit3 className="h-3.5 w-3.5" /> {isEditing ? "Formatted View" : "Edit Markdown"}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPrintPreview(!isPrintPreview)
              setIsEditing(false)
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer active:scale-95 transition ${
              isPrintPreview
                ? "bg-indigo-600 text-white border-indigo-600"
                : "border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            {isPrintPreview ? "Exit A4 Preview" : "A4 Dossier Preview"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer active:scale-95 transition"
          >
            <Printer className="h-3.5 w-3.5" /> Print Browser
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 active:scale-95 transition"
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {isGenerating ? "Generating..." : summary ? "Refresh AI Summary" : "Generate with AI"}
          </button>
          <a
            href={`/api/projects/${projectId}/pdf?type=full-report`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer active:scale-95 transition shadow-xs"
          >
            <FileDown className="h-3.5 w-3.5" /> Download Full Dossier PDF
          </a>
        </div>
      </div>

      {/* Consolidated Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span>Work Plan Progress</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="text-xl font-black font-mono text-slate-900">{progressPercent}%</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {completedTasks} of {totalTasks} milestone(s) done
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span>BQ Costing Ceiling</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black font-mono text-emerald-700">
            {formatCurrencyMYR(totalBq)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {project.bqItems?.length || 0} costing item(s) · PO: {formatCurrencyMYR(totalPo)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span>QA &amp; Client Sign-Off</span>
            <ClipboardCheck className="h-4 w-4 text-purple-600" />
          </div>
          <p
            className={`text-xl font-black font-mono ${
              latestQa?.overallResult === "PASSED" ? "text-emerald-700" : "text-amber-600"
            }`}
          >
            {latestQa?.overallResult || "PENDING"}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {latestQa?.items?.length || 0} verification check(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span>Dossier Governance</span>
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-sm font-black text-slate-900 mt-1">All 6 Modules Bound</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            AI + Timeline + BQ + PO + Specs + QA
          </p>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border print:hidden ${
            msg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Interactive Screen Report Card (hidden in A4 Print Preview & browser print) */}
      {!isPrintPreview && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs print:hidden">
          {isEditing ? (
            <div className="space-y-3">
              <textarea
                rows={16}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write or refine the project executive report in Markdown..."
                className="w-full rounded-xl border border-slate-300 p-4 text-xs font-mono leading-relaxed focus:outline-none focus:border-indigo-500"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer active:scale-95"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Report
                </button>
              </div>
            </div>
          ) : summary ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <ProMarkdown>{summary}</ProMarkdown>
            </motion.div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              No AI narrative generated yet. Click <strong>Generate with AI</strong> or{" "}
              <strong>Download Full Dossier PDF</strong> to export the complete project package.
            </div>
          )}
        </div>
      )}

      {/* Dossier Contents Notice */}
      {!isPrintPreview && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
          <div className="space-y-0.5">
            <span className="font-bold text-slate-900 block">
              Consolidated Full Project Dossier PDF Inclusions:
            </span>
            <p className="text-[11px] text-slate-500">
              Includes: (1) AI Executive Synthesis, (2) Weekly Work Plan Gantt &amp; Delay Logs, (3) Bill of Quantities Costing, (4) Vendor POs &amp; Cost Governance, (5) Briefs &amp; Specs Register, (6) QA Sign-Off Verification, and (7) Formal Management Endorsements.
            </p>
          </div>
          <a
            href={`/api/projects/${projectId}/pdf?type=full-report`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold whitespace-nowrap shrink-0 transition"
          >
            <FileDown className="h-3.5 w-3.5" /> Open Full PDF
          </a>
        </div>
      )}

      {/* Enterprise A4 Print Dossier (shown on screen when A4 Preview is active, and ALWAYS used for browser print) */}
      <div
        className={
          isPrintPreview
            ? "bg-slate-200/70 rounded-2xl p-4 sm:p-8 border border-slate-300 print:bg-white print:p-0 print:border-0 print:rounded-none"
            : "hidden print:block"
        }
      >
        <div
          className={
            isPrintPreview
              ? "bg-white shadow-xl border border-slate-300 rounded-sm p-8 sm:p-10 max-w-[210mm] mx-auto print:shadow-none print:border-0 print:p-0 print:max-w-none"
              : ""
          }
        >
          <ProjectPrintDossier project={project} summary={summary} />
        </div>
      </div>
    </div>
  )
}
