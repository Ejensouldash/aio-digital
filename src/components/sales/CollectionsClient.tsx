"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Wallet, CheckCircle2, X, Loader2 } from "lucide-react"
import { PageEntrance, MorphPill } from "@/components/ui/MotionPrimitives"
import { recordSalesPaymentAction } from "@/app/actions/sales"
import { getPillarMeta } from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"

export interface CollectionOrderRow {
  id: string
  internalSoNo: string
  customerName: string
  pillar: string
  grandTotal: number
  paidAmount: number
  paymentStatus: string
  dueDate: string | null
}

export function CollectionsClient({ orders }: { orders: CollectionOrderRow[] }) {
  const router = useRouter()
  const [filter, setFilter] = useState<"OPEN" | "ALL" | "PAID">("OPEN")
  const [selectedOrder, setSelectedOrder] = useState<CollectionOrderRow | null>(null)
  const [amount, setAmount] = useState("")
  const [method, setMethod] = useState("BANK_TRANSFER")
  const [refNo, setRefNo] = useState("")
  const [saving, setSaving] = useState(false)

  const filtered = orders.filter((o) => {
    if (filter === "OPEN") return o.paymentStatus !== "PAID"
    if (filter === "PAID") return o.paymentStatus === "PAID"
    return true
  })

  const totalBilled = orders.reduce((s, o) => s + o.grandTotal, 0)
  const totalCollected = orders.reduce((s, o) => s + o.paidAmount, 0)
  const totalOutstanding = Math.max(0, totalBilled - totalCollected)

  const handleOpenPay = (row: CollectionOrderRow) => {
    setSelectedOrder(row)
    setAmount(Math.max(0, row.grandTotal - row.paidAmount).toFixed(2))
    setRefNo("")
  }

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedOrder) return
    setSaving(true)
    await recordSalesPaymentAction({
      salesOrderId: selectedOrder.id,
      amount: parseFloat(amount) || 0,
      method,
      referenceNo: refNo,
    })
    setSaving(false)
    setSelectedOrder(null)
    router.refresh()
  }

  return (
    <PageEntrance className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-500">Total Billed</span>
          <p className="text-2xl font-black font-mono text-slate-900 mt-2">
            {formatCurrencyMYR(totalBilled)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-500">Collected</span>
          <p className="text-2xl font-black font-mono text-emerald-700 mt-2">
            {formatCurrencyMYR(totalCollected)}
          </p>
        </div>
        <div className="bg-rose-50 rounded-2xl border border-rose-200 p-5">
          <span className="text-xs font-bold uppercase text-rose-700">Outstanding AR</span>
          <p className="text-2xl font-black font-mono text-rose-800 mt-2">
            {formatCurrencyMYR(totalOutstanding)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {(["OPEN", "ALL", "PAID"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`relative px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer active:scale-95 transition ${
              filter === f
                ? "text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            {filter === f && <MorphPill layoutId="collections-filter-pill" className="bg-slate-900" />}
            <span className="relative z-10">
              {f === "OPEN" ? "Pending / Overdue" : f === "PAID" ? "Fully Settled" : "All Orders"}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">Sales Order</th>
              <th className="px-5 py-3">Customer</th>
              <th className="px-5 py-3">Pillar</th>
              <th className="px-5 py-3">Due Date</th>
              <th className="px-5 py-3 text-right">Billed</th>
              <th className="px-5 py-3 text-right">Balance</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((row) => {
              const balance = Math.max(0, row.grandTotal - row.paidAmount)
              const pillar = getPillarMeta(row.pillar)
              return (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5 font-mono font-bold">
                    <Link href={`/sales/orders/${row.id}`} className="text-cyan-700 hover:underline">
                      {row.internalSoNo}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-800">{row.customerName}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillar.badgeClass}`}
                    >
                      {pillar.shortLabel}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {row.dueDate ? formatMalaysiaDate(row.dueDate, "medium") : "-"}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono">
                    {formatCurrencyMYR(row.grandTotal)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-rose-700">
                    {formatCurrencyMYR(balance)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        row.paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : row.paymentStatus === "OVERDUE"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {row.paymentStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {balance > 0 ? (
                      <button
                        onClick={() => handleOpenPay(row)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Wallet className="h-3.5 w-3.5" /> Record Payment
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Settled
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="p-10 text-center text-xs text-slate-500">No records in this view.</div>
        )}
      </div>

      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <div>
                <h4 className="text-sm font-black">Record Collection Payment</h4>
                <p className="text-xs text-slate-300">
                  {selectedOrder.internalSoNo} · {selectedOrder.customerName}
                </p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="cursor-pointer">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleRecord} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount (RM)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                >
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="FPX">FPX</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference No.</label>
                <input
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  placeholder="Receipt / transaction reference"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer active:scale-95"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Payment
                </button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageEntrance>
  )
}
