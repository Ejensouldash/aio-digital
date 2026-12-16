import Link from "next/link"
import {
  Users,
  ShoppingCart,
  FileSearch,
  Wallet,
  ArrowRight,
  Tag,
  AlertTriangle,
} from "lucide-react"
import { prisma } from "@/lib/prisma"
import { SERVICE_PILLARS, getPillarMeta } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"

export const dynamic = "force-dynamic"

export default async function SalesOverviewPage() {
  const [customerCount, orders, pendingIntakeCount, skuCount] = await Promise.all([
    prisma.customer.count().catch(() => 0),
    prisma.salesOrder
      .findMany({
        orderBy: { createdAt: "desc" },
        include: { customer: { select: { legalName: true } } },
      })
      .catch(() => []),
    prisma.salesDocumentIntake
      .count({ where: { status: { in: ["UPLOADED", "NEEDS_REVIEW"] } } })
      .catch(() => 0),
    prisma.skuMasterPrice.count({ where: { isActive: true } }).catch(() => 0),
  ])

  const totalRevenue = orders.reduce((s, o) => s + Number(o.grandTotal || 0), 0)
  const totalCollected = orders.reduce((s, o) => s + Number(o.paidAmount || 0), 0)
  const totalOutstanding = Math.max(0, totalRevenue - totalCollected)
  const overdueOrders = orders.filter((o) => o.paymentStatus === "OVERDUE")

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl bg-slate-900 px-6 py-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-widest text-cyan-400">
            LED · Content Creation · Advertisement · System AIO
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight">
            Digital Sales &amp; Order Management
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Manage client-specific SKU pricing, AI PO intake, confirmed Sales Orders, and AR collections.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/sales/customers?tab=PRICING"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 text-xs font-bold text-white transition"
          >
            <Tag className="h-4 w-4 text-amber-400" /> SKU Pricing Matrix
          </Link>
          <Link
            href="/sales/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 text-xs font-black text-slate-950 transition"
          >
            Manage Sales Orders <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Overdue Alert */}
      {overdueOrders.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <div>
              <p className="text-xs font-black text-rose-900">
                {overdueOrders.length} Sales Order(s) Marked Overdue
              </p>
              <p className="text-xs text-rose-700">
                Follow up with customers or record payments in Collections &amp; AR.
              </p>
            </div>
          </div>
          <Link
            href="/sales/collections"
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0"
          >
            Open Collections
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Customers &amp; SKUs</span>
            <Users className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-3 text-3xl font-black text-slate-900">{customerCount}</p>
          <p className="mt-1 text-xs text-slate-500">{skuCount} active digital service SKUs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Total Sales Orders</span>
            <ShoppingCart className="h-4 w-4 text-cyan-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-slate-900 font-mono">
            {formatCurrencyMYR(totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{orders.length} orders recorded</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Pending PO Review</span>
            <FileSearch className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 text-3xl font-black text-amber-700">{pendingIntakeCount}</p>
          <p className="mt-1 text-xs text-slate-500">Uploaded documents awaiting conversion</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Outstanding AR</span>
            <Wallet className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-3 text-2xl font-black text-rose-700 font-mono">
            {formatCurrencyMYR(totalOutstanding)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Collected {formatCurrencyMYR(totalCollected)}</p>
        </div>
      </div>

      {/* 4-Pillar Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SERVICE_PILLARS.map((pillar) => {
          const pOrders = orders.filter((o) => o.pillar === pillar.key)
          const pTotal = pOrders.reduce((s, o) => s + Number(o.grandTotal || 0), 0)
          const pPaid = pOrders.reduce((s, o) => s + Number(o.paidAmount || 0), 0)
          return (
            <div
              key={pillar.key}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2"
            >
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillar.badgeClass}`}
              >
                {pillar.label}
              </span>
              <p className="text-xl font-black font-mono text-slate-900">
                {formatCurrencyMYR(pTotal)}
              </p>
              <p className="text-xs text-slate-500">
                {pOrders.length} orders · Paid {formatCurrencyMYR(pPaid)}
              </p>
            </div>
          )
        })}
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-900">Recent Sales Orders</h3>
          <Link href="/sales/orders" className="text-xs font-bold text-cyan-700 hover:underline">
            View All →
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {orders.slice(0, 6).map((o) => {
            const pillar = getPillarMeta(o.pillar)
            return (
              <Link
                key={o.id}
                href={`/sales/orders/${o.id}`}
                className="p-4 flex items-center justify-between hover:bg-slate-50 transition text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-slate-900">{o.internalSoNo}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillar.badgeClass}`}
                  >
                    {pillar.shortLabel}
                  </span>
                  <span className="font-semibold text-slate-700">{o.customer?.legalName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-slate-900">
                    {formatCurrencyMYR(Number(o.grandTotal))}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-700">
                    {o.paymentStatus}
                  </span>
                </div>
              </Link>
            )
          })}
          {orders.length === 0 && (
            <p className="p-8 text-center text-xs text-slate-500">No sales orders yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}
