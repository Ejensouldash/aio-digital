"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FolderKanban, Loader2, Wallet, Printer, Download } from "lucide-react"
import { createProjectFromSalesOrder } from "@/app/actions/projects"
import { recordSalesPaymentAction } from "@/app/actions/sales"

export function OrderDetailActions({
  orderId,
  linkedProjectId,
  remainingBalance,
}: {
  orderId: string
  linkedProjectId: string | null
  remainingBalance: number
}) {
  const router = useRouter()
  const [creatingProject, setCreatingProject] = useState(false)
  const [showPay, setShowPay] = useState(false)
  const [amount, setAmount] = useState(remainingBalance > 0 ? remainingBalance.toFixed(2) : "")
  const [method, setMethod] = useState("BANK_TRANSFER")
  const [refNo, setRefNo] = useState("")
  const [savingPay, setSavingPay] = useState(false)

  const handleConvertToProject = async () => {
    setCreatingProject(true)
    const res = await createProjectFromSalesOrder(orderId)
    setCreatingProject(false)
    if (res.success && res.projectId) {
      router.push(`/projects/${res.projectId}`)
      router.refresh()
    }
  }

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingPay(true)
    await recordSalesPaymentAction({
      salesOrderId: orderId,
      amount: parseFloat(amount) || 0,
      method,
      referenceNo: refNo,
    })
    setSavingPay(false)
    setShowPay(false)
    router.refresh()
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <a
          href={`/api/sales/pdf/so/${orderId}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-900 hover:text-white transition"
        >
          <Printer className="h-4 w-4" /> Preview PDF
        </a>
        <a
          href={`/api/sales/pdf/so/${orderId}?download=true`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 px-4 py-2 text-xs font-bold text-white transition"
        >
          <Download className="h-4 w-4" /> Download PDF
        </a>

        {linkedProjectId ? (
          <Link
            href={`/projects/${linkedProjectId}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-100"
          >
            <FolderKanban className="h-4 w-4" /> Open Linked Project →
          </Link>
        ) : (
          <button
            onClick={handleConvertToProject}
            disabled={creatingProject}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            {creatingProject ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FolderKanban className="h-4 w-4" />
            )}
            Create Project from Order
          </button>
        )}

        {remainingBalance > 0 && (
          <button
            onClick={() => setShowPay(!showPay)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Wallet className="h-4 w-4" /> Record Payment
          </button>
        )}
      </div>

      {showPay && (
        <form
          onSubmit={handlePay}
          className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-[11px] font-bold text-emerald-900 mb-1">Amount (RM)</label>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-mono w-32"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-emerald-900 mb-1">Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="FPX">FPX</option>
              <option value="CHEQUE">Cheque</option>
              <option value="CASH">Cash</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-emerald-900 mb-1">Reference No.</label>
            <input
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="Transaction ref"
              className="rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={savingPay}
            className="px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold cursor-pointer"
          >
            {savingPay ? "Saving..." : "Save Payment"}
          </button>
        </form>
      )}
    </div>
  )
}
