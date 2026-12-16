"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import {
  ShoppingCart,
  Truck,
  Receipt,
  Plus,
  Loader2,
  CheckCircle2,
  FileText,
  FolderOpen,
  Eye,
  Download,
  Trash2,
  Upload,
  Paperclip,
  X,
  AlertCircle,
  Wallet,
} from "lucide-react"
import {
  createProjectPO,
  deleteProjectPO,
  createProjectDO,
  deleteProjectDO,
  createProjectInvoice,
  deleteProjectInvoice,
  updateProjectInvoiceStatus,
  createProjectReceipt,
  deleteProjectReceipt,
  uploadProjectSupportingDoc,
  deleteProjectSupportingDoc,
  attachProjectFinancialFile,
} from "@/app/actions/projects"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"

const SUPPORTING_DOC_TYPES = [
  { value: "INVOICE", label: "Invoice", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  { value: "RECEIPT", label: "Resit / Receipt", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  { value: "PO", label: "Purchase Order (PO)", badge: "bg-purple-50 text-purple-800 border-purple-200" },
  { value: "QUOTATION", label: "Quotation", badge: "bg-blue-50 text-blue-800 border-blue-200" },
  { value: "PAYMENT_SLIP", label: "Payment Slip / Bank Transfer", badge: "bg-cyan-50 text-cyan-800 border-cyan-200" },
  { value: "AGREEMENT", label: "Agreement / Contract", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  { value: "LOA", label: "LOA / Award Letter", badge: "bg-rose-50 text-rose-800 border-rose-200" },
  { value: "OTHER", label: "Other Supporting Doc", badge: "bg-slate-100 text-slate-700 border-slate-200" },
] as const

interface PreviewFile {
  title: string
  fileName: string
  fileUrl: string
  isImage: boolean
}

function buildDownloadHref(url: string) {
  if (url.startsWith("/api/projects/files?")) {
    return `${url}&download=1`
  }
  return url
}

function guessIsImage(fileName?: string | null, fileUrl?: string | null) {
  const target = `${fileName || ""} ${fileUrl || ""}`.toLowerCase()
  return (
    target.includes("data:image/") ||
    /\.(png|jpe?g|webp|gif|bmp)(\?|$|\s)/.test(target)
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectFinancialTab({ projectId, project }: { projectId: string; project: any }) {
  const router = useRouter()
  const [subTab, setSubTab] = useState<"PO" | "DO" | "INVOICE" | "RECEIPT" | "DOCS">("PO")
  const [docTypeFilter, setDocTypeFilter] = useState<string>("ALL")
  const [busy, setBusy] = useState(false)
  const [attachingId, setAttachingId] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [preview, setPreview] = useState<PreviewFile | null>(null)

  const totalBq = project.totalBqAmount || 0
  const totalPo = project.totalPoAmount || 0
  const totalInv = project.totalInvoicedAmount || 0
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const totalReceipts = (project.receipts || []).reduce((s: number, r: any) => s + (r.amount || 0), 0)
  const variance = totalBq - totalPo

  const supportingDocs = useMemo(() => {
    const all = project.supportingDocs || []
    if (docTypeFilter === "ALL") return all
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return all.filter((d: any) => d.docType === docTypeFilter)
  }, [project.supportingDocs, docTypeFilter])

  const openPreview = (title: string, fileName: string | null, fileUrl: string) => {
    setPreview({
      title,
      fileName: fileName || title,
      fileUrl,
      isImage: guessIsImage(fileName, fileUrl),
    })
  }

  const handleAttachExisting = async (
    recordType: "PO" | "DO" | "INVOICE" | "RECEIPT",
    recordId: string,
    file: File | null
  ) => {
    if (!file) return
    setAttachingId(recordId)
    setMsg(null)
    const fd = new FormData()
    fd.append("file", file)
    const res = await attachProjectFinancialFile(projectId, recordType, recordId, fd)
    setAttachingId(null)
    if (!res.success) {
      setMsg({ type: "error", text: res.error || "Failed to attach file." })
    } else {
      setMsg({ type: "success", text: `Attached "${file.name}" successfully.` })
      router.refresh()
    }
  }

  const handleSubmitPO = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMsg(null)
    const res = await createProjectPO(projectId, new FormData(form))
    setBusy(false)
    if (!res.success) setMsg({ type: "error", text: res.error || "Failed to add PO." })
    else {
      form.reset()
      setMsg({ type: "success", text: "Vendor PO recorded." })
      router.refresh()
    }
  }

  const handleSubmitDO = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMsg(null)
    const res = await createProjectDO(projectId, new FormData(form))
    setBusy(false)
    if (!res.success) setMsg({ type: "error", text: res.error || "Failed to add DO." })
    else {
      form.reset()
      setMsg({ type: "success", text: "Handover / DO recorded." })
      router.refresh()
    }
  }

  const handleSubmitInv = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMsg(null)
    const res = await createProjectInvoice(projectId, new FormData(form))
    setBusy(false)
    if (!res.success) setMsg({ type: "error", text: res.error || "Failed to add invoice." })
    else {
      form.reset()
      setMsg({ type: "success", text: "Vendor Invoice recorded." })
      router.refresh()
    }
  }

  const handleSubmitReceipt = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMsg(null)
    const res = await createProjectReceipt(projectId, new FormData(form))
    setBusy(false)
    if (!res.success) setMsg({ type: "error", text: res.error || "Failed to record receipt." })
    else {
      form.reset()
      setMsg({ type: "success", text: "Receipt / Resit recorded." })
      router.refresh()
    }
  }

  const handleSubmitSupportingDoc = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    setBusy(true)
    setMsg(null)
    const res = await uploadProjectSupportingDoc(projectId, new FormData(form))
    setBusy(false)
    if (!res.success) setMsg({ type: "error", text: res.error || "Failed to upload document." })
    else {
      form.reset()
      setMsg({ type: "success", text: "Supporting document uploaded." })
      router.refresh()
    }
  }

  return (
    <div className="space-y-5">
      {/* Variance Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-500">Costing Ceiling</span>
          <p className="text-lg font-black font-mono text-slate-900 mt-1">
            {formatCurrencyMYR(totalBq)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-500">Vendor POs</span>
          <p className="text-lg font-black font-mono text-purple-700 mt-1">
            {formatCurrencyMYR(totalPo)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-500">Invoices</span>
          <p className="text-lg font-black font-mono text-amber-700 mt-1">
            {formatCurrencyMYR(totalInv)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-500">Receipts / Resit</span>
          <p className="text-lg font-black font-mono text-emerald-700 mt-1">
            {formatCurrencyMYR(totalReceipts)}
          </p>
        </div>
        <div
          className={`border rounded-2xl p-4 col-span-2 lg:col-span-1 ${
            variance < 0 ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <span className="text-[11px] font-bold uppercase text-slate-600">Budget Remaining</span>
          <p
            className={`text-lg font-black font-mono mt-1 ${
              variance < 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {formatCurrencyMYR(variance)}
          </p>
        </div>
      </div>

      {/* Subtabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab("PO")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
            subTab === "PO" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <ShoppingCart className="h-3.5 w-3.5" /> PO ({project.purchaseOrders?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("INVOICE")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
            subTab === "INVOICE"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" /> Invoices ({project.invoices?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("RECEIPT")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
            subTab === "RECEIPT"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Wallet className="h-3.5 w-3.5" /> Receipts / Resit ({project.receipts?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("DO")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
            subTab === "DO" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Truck className="h-3.5 w-3.5" /> Handover / DO ({project.deliveryOrders?.length || 0})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("DOCS")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
            subTab === "DOCS"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5" /> Supporting Documents ({project.supportingDocs?.length || 0})
        </button>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            msg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          <span className="flex items-center gap-2">
            {msg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {msg.text}
          </span>
          <button type="button" onClick={() => setMsg(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* VENDOR POs */}
      {subTab === "PO" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitPO}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                name="poNumber"
                required
                placeholder="PO Number (e.g. PO-2026-01)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="vendorName"
                required
                placeholder="Vendor / Freelancer / Supplier"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="amount"
                type="number"
                step="0.01"
                required
                placeholder="Amount (RM)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                name="file"
                type="file"
                accept="application/pdf,image/*,.pdf"
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-purple-50 file:text-purple-700 file:font-bold cursor-pointer"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Add PO &amp; Upload Doc
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.purchaseOrders || []).map((po: any) => (
              <div key={po.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {po.poNumber} · {po.vendorName}
                  </p>
                  <p className="text-slate-500">
                    {formatMalaysiaDate(po.issueDate, "medium")}
                    {po.fileName && <span className="ml-2 text-purple-700 font-semibold">· {po.fileName}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-purple-700 mr-1">
                    {formatCurrencyMYR(po.amount)}
                  </span>
                  {po.fileUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openPreview(`PO ${po.poNumber}`, po.fileName, po.fileUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 font-bold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                      <a
                        href={buildDownloadHref(po.fileUrl)}
                        download={po.fileName || `${po.poNumber}.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-bold"
                      >
                        <Download className="h-3 w-3" />
                      </a>
                    </>
                  ) : (
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer">
                      {attachingId === po.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Paperclip className="h-3 w-3" />
                      )}
                      Attach PO File
                      <input
                        type="file"
                        accept="application/pdf,image/*,.pdf"
                        className="hidden"
                        onChange={(e) => handleAttachExisting("PO", po.id, e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete PO ${po.poNumber}?`)) return
                      await deleteProjectPO(po.id, projectId)
                      router.refresh()
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Delete PO"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {(!project.purchaseOrders || project.purchaseOrders.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No vendor POs recorded.</p>
            )}
          </div>
        </div>
      )}

      {/* VENDOR INVOICES */}
      {subTab === "INVOICE" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitInv}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                name="invoiceNumber"
                required
                placeholder="Invoice No."
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="vendorName"
                required
                placeholder="Vendor / Freelancer"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="amount"
                type="number"
                step="0.01"
                required
                placeholder="Amount (RM)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                name="file"
                type="file"
                accept="application/pdf,image/*,.pdf"
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-50 file:text-amber-800 file:font-bold cursor-pointer"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Add Invoice &amp; Upload Doc
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.invoices || []).map((inv: any) => (
              <div key={inv.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {inv.invoiceNumber} · {inv.vendorName}
                  </p>
                  <p className="text-slate-500">
                    {formatMalaysiaDate(inv.invoiceDate, "medium")}
                    {inv.fileName && <span className="ml-2 text-amber-700 font-semibold">· {inv.fileName}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 mr-1">
                    {formatCurrencyMYR(inv.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateProjectInvoiceStatus(
                        inv.id,
                        projectId,
                        inv.status === "PAID" ? "UNPAID" : "PAID"
                      )
                      router.refresh()
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                      inv.status === "PAID"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" /> {inv.status}
                  </button>
                  {inv.fileUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openPreview(`Invoice ${inv.invoiceNumber}`, inv.fileName, inv.fileUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 font-bold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                      <a
                        href={buildDownloadHref(inv.fileUrl)}
                        download={inv.fileName || `${inv.invoiceNumber}.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-bold"
                      >
                        <Download className="h-3 w-3" />
                      </a>
                    </>
                  ) : (
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer">
                      {attachingId === inv.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Paperclip className="h-3 w-3" />
                      )}
                      Attach File
                      <input
                        type="file"
                        accept="application/pdf,image/*,.pdf"
                        className="hidden"
                        onChange={(e) => handleAttachExisting("INVOICE", inv.id, e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete Invoice ${inv.invoiceNumber}?`)) return
                      await deleteProjectInvoice(inv.id, projectId)
                      router.refresh()
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Delete Invoice"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {(!project.invoices || project.invoices.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No vendor invoices recorded.</p>
            )}
          </div>
        </div>
      )}

      {/* RECEIPTS / RESIT */}
      {subTab === "RECEIPT" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitReceipt}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                name="receiptNumber"
                required
                placeholder="Receipt / Resit No."
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="payerOrVendor"
                required
                placeholder="Payer / Vendor / Payee"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="amount"
                type="number"
                step="0.01"
                required
                placeholder="Amount (RM)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <select
                name="paymentMethod"
                defaultValue="BANK_TRANSFER"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
              >
                <option value="BANK_TRANSFER">Bank Transfer / DuitNow</option>
                <option value="FPX">FPX Online</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Credit / Debit Card</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <input
                name="receiptDate"
                type="date"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="notes"
                placeholder="Notes / payment reference (optional)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="file"
                type="file"
                accept="application/pdf,image/*,.pdf"
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-800 file:font-bold cursor-pointer"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Save Receipt / Resit
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.receipts || []).map((r: any) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {r.receiptNumber} · {r.payerOrVendor}
                  </p>
                  <p className="text-slate-500">
                    {formatMalaysiaDate(r.receiptDate, "medium")} · {r.paymentMethod || "BANK_TRANSFER"}
                    {r.fileName && <span className="ml-2 text-emerald-700 font-semibold">· {r.fileName}</span>}
                  </p>
                  {r.notes && <p className="text-slate-600 italic mt-0.5">{r.notes}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-emerald-700 mr-1">
                    {formatCurrencyMYR(r.amount)}
                  </span>
                  {r.fileUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openPreview(`Receipt ${r.receiptNumber}`, r.fileName, r.fileUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 font-bold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                      <a
                        href={buildDownloadHref(r.fileUrl)}
                        download={r.fileName || `${r.receiptNumber}.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-bold"
                      >
                        <Download className="h-3 w-3" />
                      </a>
                    </>
                  ) : (
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer">
                      {attachingId === r.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Paperclip className="h-3 w-3" />
                      )}
                      Attach Resit
                      <input
                        type="file"
                        accept="application/pdf,image/*,.pdf"
                        className="hidden"
                        onChange={(e) => handleAttachExisting("RECEIPT", r.id, e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete Receipt ${r.receiptNumber}?`)) return
                      await deleteProjectReceipt(r.id, projectId)
                      router.refresh()
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Delete Receipt"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {(!project.receipts || project.receipts.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">
                No receipts / resit uploaded yet.
              </p>
            )}
          </div>
        </div>
      )}

      {/* HANDOVER / DO */}
      {subTab === "DO" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitDO}
            className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                name="doNumber"
                required
                placeholder="DO / Handover Ref"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="vendorName"
                required
                placeholder="Supplier / Partner"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="itemsSummary"
                placeholder="Delivered items / assets summary"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <input
                name="file"
                type="file"
                accept="application/pdf,image/*,.pdf"
                className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-cyan-50 file:text-cyan-800 file:font-bold cursor-pointer"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Record DO &amp; Upload
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.deliveryOrders || []).map((d: any) => (
              <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {d.doNumber} · {d.vendorName}
                  </p>
                  <p className="text-slate-500">
                    {d.itemsSummary || "Delivered"} · Received by {d.receivedBy} (
                    {formatMalaysiaDate(d.receivedDate, "medium")})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {d.fileUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openPreview(`DO ${d.doNumber}`, d.fileName, d.fileUrl)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200 font-bold cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Preview
                      </button>
                      <a
                        href={buildDownloadHref(d.fileUrl)}
                        download={d.fileName || `${d.doNumber}.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 text-slate-700 border border-slate-200 font-bold"
                      >
                        <Download className="h-3 w-3" />
                      </a>
                    </>
                  ) : (
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 font-bold cursor-pointer">
                      {attachingId === d.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Paperclip className="h-3 w-3" />
                      )}
                      Attach DO
                      <input
                        type="file"
                        accept="application/pdf,image/*,.pdf"
                        className="hidden"
                        onChange={(e) => handleAttachExisting("DO", d.id, e.target.files?.[0] || null)}
                      />
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(`Delete DO ${d.doNumber}?`)) return
                      await deleteProjectDO(d.id, projectId)
                      router.refresh()
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Delete DO"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {(!project.deliveryOrders || project.deliveryOrders.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No handover/DO records yet.</p>
            )}
          </div>
        </div>
      )}

      {/* SUPPORTING DOCUMENTS VAULT */}
      {subTab === "DOCS" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitSupportingDoc}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
          >
            <div>
              <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Upload className="h-4 w-4 text-indigo-600" />
                Upload Supporting Document (Invoice, Resit, PO, Agreement, Slip, etc.)
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Store all project documentation in Cloudflare R2 for instant preview and audit retrieval.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <select
                name="docType"
                defaultValue="INVOICE"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold bg-white"
              >
                {SUPPORTING_DOC_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <input
                name="title"
                required
                placeholder="Document Title (e.g. Deposit Payment Slip)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                name="referenceNo"
                placeholder="Ref No. (e.g. INV-001 / PO-88)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
              <input
                name="amount"
                type="number"
                step="0.01"
                placeholder="Amount RM (optional)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                <input
                  name="file"
                  type="file"
                  required
                  accept="application/pdf,image/*,.pdf,.doc,.docx,.xlsx,.xls"
                  className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold cursor-pointer"
                />
                <input
                  name="notes"
                  placeholder="Optional notes..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 cursor-pointer shrink-0"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                Upload Document
              </button>
            </div>
          </form>

          {/* Doc Type Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDocTypeFilter("ALL")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                docTypeFilter === "ALL"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              All ({project.supportingDocs?.length || 0})
            </button>
            {SUPPORTING_DOC_TYPES.map((t) => {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const cnt = (project.supportingDocs || []).filter((d: any) => d.docType === t.value).length
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setDocTypeFilter(t.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    docTypeFilter === t.value
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {t.label} {cnt > 0 ? `(${cnt})` : ""}
                </button>
              )
            })}
          </div>

          {/* Docs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {supportingDocs.map((doc: any) => {
              const typeMeta =
                SUPPORTING_DOC_TYPES.find((t) => t.value === doc.docType) ||
                SUPPORTING_DOC_TYPES[SUPPORTING_DOC_TYPES.length - 1]
              return (
                <div
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${typeMeta.badge}`}>
                        {typeMeta.label}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {formatMalaysiaDate(doc.createdAt, "medium")}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <div className="p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">{doc.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {doc.referenceNo ? `Ref: ${doc.referenceNo} · ` : ""}
                          {doc.fileName}
                        </p>
                        {typeof doc.amount === "number" && (
                          <p className="text-xs font-mono font-bold text-slate-800 mt-0.5">
                            {formatCurrencyMYR(doc.amount)}
                          </p>
                        )}
                      </div>
                    </div>
                    {doc.notes && <p className="text-[11px] text-slate-600 italic">{doc.notes}</p>}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openPreview(doc.title, doc.fileName, doc.fileUrl)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Preview
                      </button>
                      <a
                        href={buildDownloadHref(doc.fileUrl)}
                        download={doc.fileName}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!confirm(`Delete supporting document "${doc.title}"?`)) return
                        await deleteProjectSupportingDoc(doc.id, projectId)
                        router.refresh()
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Delete Document"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {supportingDocs.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
              No supporting documents uploaded for this category yet.
            </div>
          )}
        </div>
      )}

      {/* Inline File Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 bo2-fade-in">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-900 truncate">{preview.title}</p>
                <p className="text-[11px] text-slate-500 truncate">{preview.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildDownloadHref(preview.fileUrl)}
                  download={preview.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 flex-1 overflow-auto flex items-center justify-center">
              {preview.isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.fileUrl}
                  alt={preview.title}
                  className="max-h-[72vh] rounded-xl object-contain"
                />
              ) : (
                <iframe
                  src={preview.fileUrl}
                  title={preview.title}
                  className="w-full h-[74vh] rounded-xl border border-slate-200 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
