import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getPillarMeta } from "@/lib/pillars"
import { formatCurrencyMYR, formatMalaysiaDate } from "@/lib/dateTime"
import { OrderDetailActions } from "@/components/sales/OrderDetailActions"

export const dynamic = "force-dynamic"

export default async function SalesOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES", "SALES_ORDERS"])) redirect("/sales")

  const { id } = await params
  const order = await prisma.salesOrder.findUnique({
    where: { id },
    include: {
      customer: { include: { addresses: { take: 1 } } },
      items: true,
      payments: { orderBy: { paidAt: "desc" } },
      createdBy: { select: { name: true } },
      linkedProject: { select: { id: true, projectCode: true } },
    },
  })

  if (!order) notFound()

  const pillar = getPillarMeta(order.pillar)
  const grandTotal = Number(order.grandTotal)
  const paidAmount = Number(order.paidAmount)
  const remaining = Math.max(0, grandTotal - paidAmount)

  return (
    <div className="space-y-6">
      <Link
        href="/sales/orders"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 hover:text-cyan-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Sales Orders
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-black font-mono text-slate-900">{order.internalSoNo}</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${pillar.badgeClass}`}
              >
                {pillar.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800">
                {order.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Client: <strong className="text-slate-800">{order.customer.legalName}</strong> · PO:{" "}
              <span className="font-mono">{order.poNumber || "-"}</span> · Created by{" "}
              {order.createdBy?.name || "System"}
            </p>
          </div>

          <div className="text-left lg:text-right">
            <span className="text-[11px] uppercase font-bold text-slate-400 block">Grand Total</span>
            <span className="text-2xl font-black font-mono text-slate-900">
              {formatCurrencyMYR(grandTotal)}
            </span>
            <p className="text-xs text-slate-500">
              Paid: {formatCurrencyMYR(paidAmount)} · Balance:{" "}
              <strong className={remaining > 0 ? "text-rose-700" : "text-emerald-700"}>
                {formatCurrencyMYR(remaining)}
              </strong>
            </p>
          </div>
        </div>

        <OrderDetailActions
          orderId={order.id}
          linkedProjectId={order.linkedProject?.id || null}
          remainingBalance={remaining}
        />
      </div>

      {/* Line Items */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">SKU</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">UOM</th>
              <th className="px-5 py-3 text-right">Qty</th>
              <th className="px-5 py-3 text-right">Unit Price</th>
              <th className="px-5 py-3 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((it) => (
              <tr key={it.id}>
                <td className="px-5 py-3 font-mono font-bold text-slate-700">{it.sku || "-"}</td>
                <td className="px-5 py-3 font-semibold text-slate-900">{it.descriptionSnapshot}</td>
                <td className="px-5 py-3 text-slate-600">{it.uom}</td>
                <td className="px-5 py-3 text-right font-mono">{Number(it.qtyOrdered)}</td>
                <td className="px-5 py-3 text-right font-mono">
                  {formatCurrencyMYR(Number(it.unitPrice))}
                </td>
                <td className="px-5 py-3 text-right font-mono font-bold text-slate-900">
                  {formatCurrencyMYR(Number(it.lineTotal))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payment Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="text-sm font-black text-slate-900 mb-3">
          Payment &amp; Collection History ({order.payments.length})
        </h3>
        {order.payments.length === 0 ? (
          <p className="text-xs text-slate-400">No payments recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {order.payments.map((pay) => (
              <div key={pay.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800">{pay.method}</span>
                  {pay.referenceNo && (
                    <span className="ml-2 font-mono text-slate-500">Ref: {pay.referenceNo}</span>
                  )}
                  <span className="ml-2 text-slate-400">
                    {formatMalaysiaDate(pay.paidAt, "medium")}
                  </span>
                </div>
                <span className="font-mono font-bold text-emerald-700">
                  + {formatCurrencyMYR(Number(pay.amount))}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
