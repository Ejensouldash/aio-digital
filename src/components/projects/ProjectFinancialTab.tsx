"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ShoppingCart, Truck, Receipt, Plus, Loader2, CheckCircle2 } from "lucide-react"
import {
  createProjectPO,
  createProjectDO,
  createProjectInvoice,
  updateProjectInvoiceStatus,
} from "@/app/actions/projects"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectFinancialTab({ projectId, project }: { projectId: string; project: any }) {
  const router = useRouter()
  const [subTab, setSubTab] = useState<"PO" | "DO" | "INVOICE">("PO")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const totalBq = project.totalBqAmount || 0
  const totalPo = project.totalPoAmount || 0
  const totalInv = project.totalInvoicedAmount || 0
  const variance = totalBq - totalPo

  const handleSubmitPO = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    const res = await createProjectPO(projectId, new FormData(e.currentTarget))
    setBusy(false)
    if (!res.success) setError(res.error || "Failed")
    else {
      e.currentTarget.reset()
      router.refresh()
    }
  }

  const handleSubmitDO = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    const res = await createProjectDO(projectId, new FormData(e.currentTarget))
    setBusy(false)
    if (!res.success) setError(res.error || "Failed")
    else {
      e.currentTarget.reset()
      router.refresh()
    }
  }

  const handleSubmitInv = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    const res = await createProjectInvoice(projectId, new FormData(e.currentTarget))
    setBusy(false)
    if (!res.success) setError(res.error || "Failed")
    else {
      e.currentTarget.reset()
      router.refresh()
    }
  }

  return (
    <div className="space-y-5">
      {/* Variance Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
          <span className="text-[11px] font-bold uppercase text-slate-500">Vendor Invoiced</span>
          <p className="text-lg font-black font-mono text-amber-700 mt-1">
            {formatCurrencyMYR(totalInv)}
          </p>
        </div>
        <div
          className={`border rounded-2xl p-4 ${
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
      <div className="flex gap-2">
        <button
          onClick={() => setSubTab("PO")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === "PO" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"
          }`}
        >
          <ShoppingCart className="h-3.5 w-3.5" /> Vendor POs ({project.purchaseOrders?.length || 0})
        </button>
        <button
          onClick={() => setSubTab("DO")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === "DO" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-700"
          }`}
        >
          <Truck className="h-3.5 w-3.5" /> Handover / DO ({project.deliveryOrders?.length || 0})
        </button>
        <button
          onClick={() => setSubTab("INVOICE")}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            subTab === "INVOICE"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" /> Vendor Invoices ({project.invoices?.length || 0})
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {subTab === "PO" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitPO}
            className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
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
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add Vendor PO
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.purchaseOrders || []).map((po: any) => (
              <div key={po.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {po.poNumber} · {po.vendorName}
                  </p>
                  <p className="text-slate-500">{formatMalaysiaDate(po.issueDate, "medium")}</p>
                </div>
                <span className="font-mono font-bold text-purple-700">
                  {formatCurrencyMYR(po.amount)}
                </span>
              </div>
            ))}
            {(!project.purchaseOrders || project.purchaseOrders.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No vendor POs recorded.</p>
            )}
          </div>
        </div>
      )}

      {subTab === "DO" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitDO}
            className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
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
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Record DO
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.deliveryOrders || []).map((d: any) => (
              <div key={d.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {d.doNumber} · {d.vendorName}
                  </p>
                  <p className="text-slate-500">{d.itemsSummary || "Delivered"}</p>
                </div>
                <span className="text-slate-500">
                  Received by {d.receivedBy} ({formatMalaysiaDate(d.receivedDate, "medium")})
                </span>
              </div>
            ))}
            {(!project.deliveryOrders || project.deliveryOrders.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No handover/DO records yet.</p>
            )}
          </div>
        </div>
      )}

      {subTab === "INVOICE" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmitInv}
            className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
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
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Invoice
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {(project.invoices || []).map((inv: any) => (
              <div key={inv.id} className="p-4 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {inv.invoiceNumber} · {inv.vendorName}
                  </p>
                  <p className="text-slate-500">{formatMalaysiaDate(inv.invoiceDate, "medium")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-slate-900">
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
                </div>
              </div>
            ))}
            {(!project.invoices || project.invoices.length === 0) && (
              <p className="p-8 text-center text-xs text-slate-400">No vendor invoices recorded.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
