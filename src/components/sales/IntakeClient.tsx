"use client"

import { useState, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Upload, FileSearch, Loader2, ArrowRight, CheckCircle2 } from "lucide-react"
import { uploadSalesIntakeAction } from "@/app/actions/sales"
import { SERVICE_PILLARS, getPillarMeta } from "@/lib/pillars"
import { formatMalaysiaDateTime } from "@/lib/dateTime"

export function IntakeClient({
  intakes,
}: {
  intakes: Array<{
    id: string
    fileName: string
    pillar: string | null
    status: string
    customerName: string | null
    errorMessage: string | null
    createdAt: string
    salesOrderId: string | null
  }>
}) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pillar, setPillar] = useState("LED")
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    setUploading(true)
    setError("")
    const fd = new FormData()
    fd.append("file", file)
    fd.append("pillar", pillar)
    const res = await uploadSalesIntakeAction(fd)
    setUploading(false)
    if (res.success && res.intakeId) {
      setFile(null)
      if (fileRef.current) fileRef.current.value = ""
      router.push(`/sales/intake/${res.intakeId}`)
      router.refresh()
    } else {
      setError(res.error || "Upload failed.")
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
      >
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-cyan-600" />
            Upload Client PO / Quotation Approval (AI Extraction)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload a client PO or signed quotation PDF/image to extract line items and convert into a Sales Order.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <select
            value={pillar}
            onChange={(e) => setPillar(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
          >
            {SERVICE_PILLARS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>

          <input
            ref={fileRef}
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-xs flex-1 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:font-bold"
          />

          <button
            type="submit"
            disabled={!file || uploading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload &amp; Extract
          </button>
        </div>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h3 className="text-sm font-black text-slate-900">Intake Queue ({intakes.length})</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {intakes.map((item) => {
            const pMeta = getPillarMeta(item.pillar)
            return (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{item.fileName}</span>
                    {item.pillar && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pMeta.badgeClass}`}
                      >
                        {pMeta.shortLabel}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === "SO_CREATED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Matched Client: {item.customerName || "Pending match"} ·{" "}
                    {formatMalaysiaDateTime(item.createdAt)}
                  </p>
                </div>

                {item.salesOrderId ? (
                  <Link
                    href={`/sales/orders/${item.salesOrderId}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> View Sales Order
                  </Link>
                ) : (
                  <Link
                    href={`/sales/intake/${item.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Review &amp; Convert <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )
          })}
          {intakes.length === 0 && (
            <div className="p-10 text-center text-xs text-slate-500">
              No PO documents uploaded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
