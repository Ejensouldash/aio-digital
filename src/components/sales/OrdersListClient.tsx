"use client"

import { useState } from "react"
import Link from "next/link"
import { Plus, Printer, Download } from "lucide-react"
import { PageEntrance, MorphPill } from "@/components/ui/MotionPrimitives"
import { SERVICE_PILLARS, getPillarMeta, type ServicePillarKey } from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"
import { CreateOrderModal } from "./CreateOrderModal"

export function OrdersListClient({
  orders,
  customers,
  skus,
}: {
  orders: Array<{
    id: string
    internalSoNo: string
    pillar: ServicePillarKey
    customerName: string
    customerCode: string
    poNumber: string | null
    itemCount: number
    grandTotal: number
    paidAmount: number
    paymentStatus: string
    status: string
    createdAt: string
    linkedProjectId: string | null
  }>
  customers: Array<{ id: string; customerCode: string; legalName: string; primaryPillar: string }>
  skus: Array<{ sku: string; name: string; pillar: string; defaultPrice: number; uom: string }>
}) {
  const [pillarFilter, setPillarFilter] = useState<"ALL" | ServicePillarKey>("ALL")
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const filtered =
    pillarFilter === "ALL" ? orders : orders.filter((o) => o.pillar === pillarFilter)

  return (
    <PageEntrance className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPillarFilter("ALL")}
            className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer active:scale-95 transition ${
              pillarFilter === "ALL"
                ? "text-white border-slate-900"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            {pillarFilter === "ALL" && (
              <MorphPill layoutId="orders-pillar-pill" className="bg-slate-900" />
            )}
            <span className="relative z-10">All Pillars</span>
          </button>
          {SERVICE_PILLARS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPillarFilter(p.key)}
              className={`relative px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer active:scale-95 transition ${
                pillarFilter === p.key
                  ? "text-white border-cyan-600"
                  : "bg-white text-slate-700 border-slate-200"
              }`}
            >
              {pillarFilter === p.key && (
                <MorphPill layoutId="orders-pillar-pill" className="bg-cyan-600" />
              )}
              <span className="relative z-10">{p.shortLabel}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/api/sales/export/orders"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700"
          >
            <Download className="h-3.5 w-3.5" /> Export Excel
          </a>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Sales Order
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">SO Number</th>
                <th className="px-5 py-3">Pillar</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">PO Ref</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">AR Payment</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((order) => {
                const pMeta = getPillarMeta(order.pillar)
                return (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-bold text-slate-900">{order.internalSoNo}</p>
                      <p className="text-[11px] text-slate-400">
                        {formatMalaysiaDate(order.createdAt, "medium")}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pMeta.badgeClass}`}
                      >
                        {pMeta.shortLabel}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-800">{order.customerName}</p>
                      <p className="text-[11px] text-slate-400">{order.customerCode}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-600">
                      {order.poNumber || "-"}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                      {formatCurrencyMYR(order.grandTotal)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          order.paymentStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : order.paymentStatus === "OVERDUE"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={`/api/sales/pdf/so/${order.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-900 hover:text-white transition"
                        >
                          <Printer className="h-3 w-3" /> PDF
                        </a>
                        <Link
                          href={`/sales/orders/${order.id}`}
                          className="rounded-lg bg-cyan-50 border border-cyan-200 px-3 py-1.5 text-[11px] font-bold text-cyan-800 hover:bg-cyan-600 hover:text-white transition"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-10 text-center text-xs text-slate-500">No sales orders yet.</div>
          )}
        </div>
      </div>

      <CreateOrderModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        customers={customers}
        skus={skus}
      />
    </PageEntrance>
  )
}
