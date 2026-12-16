"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createDigitalProject } from "@/app/actions/projects"
import { SERVICE_PILLARS } from "@/lib/pillars"
import { ArrowLeft, FolderPlus, Loader2, AlertCircle, Send, FileText } from "lucide-react"

export function NewProjectForm({
  customers,
}: {
  customers: Array<{ id: string; customerCode: string; legalName: string }>
}) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const res = await createDigitalProject(formData)
    setIsSubmitting(false)

    if (res.success && res.projectId) {
      router.push(`/projects/${res.projectId}`)
      router.refresh()
    } else {
      setError(res.error || "Failed to create project.")
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <Link
        href="/projects"
        className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Digital Projects
      </Link>

      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="h-11 w-11 rounded-2xl bg-cyan-50 text-cyan-700 border border-cyan-200 flex items-center justify-center shrink-0">
            <FolderPlus className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">Register New Digital Project</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Start a project workspace for costing/BQ, weekly timeline, briefs/mockups, and QA sign-off.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Service Pillar <span className="text-rose-500">*</span>
              </label>
              <select
                name="pillar"
                required
                defaultValue="LED"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
              >
                {SERVICE_PILLARS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Linked Client (Optional)
              </label>
              <select
                name="customerId"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
              >
                <option value="">-- Internal / Unlinked Client --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.legalName} ({c.customerCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Project Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Pavilion Bukit Jalil LED Screen Campaign & Creative"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Scope / Brief Summary
            </label>
            <textarea
              name="description"
              rows={3}
              placeholder="Deliverables, screen specs, campaign objectives, or system modules..."
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Client / Brand Name (if not in Master)
              </label>
              <input
                type="text"
                name="clientName"
                placeholder="e.g. BubblesO2 HQ / Brand Partner"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Site / Channel / Platform
              </label>
              <input
                type="text"
                name="siteOrPlatform"
                placeholder="e.g. KLCC LED Billboard / TikTok + Meta / Web Portal"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Project Manager / PIC
              </label>
              <input
                type="text"
                name="projectManager"
                placeholder="Assigned lead"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Target Completion
              </label>
              <input
                type="date"
                name="targetCompletionDate"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
              />
            </div>
          </div>

          {/* Optional Initial Proposal (PDF) & Valuation */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-rose-600" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Initial Proposal (PDF) &amp; Valuation (Optional)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Attach Proposal v1 PDF and estimated project valuation (RM) now, or add versions later inside the project workspace.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Proposal Title</label>
                <input
                  type="text"
                  name="proposalTitle"
                  placeholder="e.g. Initial Commercial Proposal v1"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">
                  Proposal Valuation (RM)
                </label>
                <input
                  type="number"
                  name="proposalValuation"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 25000.00"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Proposal PDF File</label>
                <input
                  type="file"
                  name="proposalFile"
                  accept="application/pdf,.pdf"
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-rose-50 file:text-rose-700 file:font-bold cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Proposal Notes</label>
                <input
                  type="text"
                  name="proposalNotes"
                  placeholder="Validity, discount notes, or key scope..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Link
              href="/projects"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-cyan-700 text-white text-xs font-bold transition disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Create Project Workspace
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
