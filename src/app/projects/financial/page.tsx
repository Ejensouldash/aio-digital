import Link from "next/link"
import { redirect } from "next/navigation"
import {
  ArrowLeft,
  DollarSign,
  ShoppingCart,
  Receipt,
  TrendingUp,
  ExternalLink,
} from "lucide-react"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getAllProjectsFinancialOverview } from "@/app/actions/projects"
import { formatCurrencyMYR } from "@/lib/dateTime"
import { getPillarMeta } from "@/lib/pillars"

export const dynamic = "force-dynamic"

export default async function ProjectsFinancialOverviewPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["PROJECTS_FINANCIAL", "PROJECTS"])) redirect("/projects")

  const res = await getAllProjectsFinancialOverview()
  const projects = res.success && res.data ? res.data : []

  const totalBqAll = projects.reduce((sum, p) => sum + (p.totalBqAmount || 0), 0)
  const totalPoAll = projects.reduce((sum, p) => sum + (p.totalPoAmount || 0), 0)
  const totalInvoicedAll = projects.reduce((sum, p) => sum + (p.totalInvoicedAmount || 0), 0)
  const variance = totalBqAll - totalPoAll

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      <Link
        href="/projects"
        className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Digital Projects
      </Link>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-xs font-bold uppercase tracking-wider mb-2">
          <DollarSign className="h-3.5 w-3.5" /> Project Procurement &amp; Budget Control
        </div>
        <h1 className="text-2xl font-black text-slate-900">Costing Ceiling vs Vendor Spend</h1>
        <p className="text-xs text-slate-500 mt-1">
          Consolidated tracking of Vendor POs, Delivery/Handover Notes, and Vendor Invoices across all projects.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-slate-500">Total Costing Ceiling</span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900">
            {formatCurrencyMYR(totalBqAll)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-slate-500">Vendor PO Committed</span>
            <ShoppingCart className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black font-mono text-purple-700">
            {formatCurrencyMYR(totalPoAll)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-slate-500">Total Vendor Invoiced</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-700">
            {formatCurrencyMYR(totalInvoicedAll)}
          </div>
        </div>

        <div
          className={`border rounded-2xl p-5 shadow-xs ${
            variance < 0 ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase text-slate-600">Budget Variance</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div
            className={`text-2xl font-black font-mono ${
              variance < 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {variance < 0 ? "- " : "+ "}
            {formatCurrencyMYR(Math.abs(variance))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Project</th>
                <th className="px-5 py-3">Pillar</th>
                <th className="px-5 py-3">Costing Ceiling</th>
                <th className="px-5 py-3">Vendor POs</th>
                <th className="px-5 py-3">Invoiced</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projects.map((p) => {
                const pillar = getPillarMeta(p.pillar)
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{p.title}</p>
                      <p className="text-xs font-mono text-slate-500">{p.projectCode}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillar.badgeClass}`}
                      >
                        {pillar.shortLabel}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {formatCurrencyMYR(p.totalBqAmount)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-purple-700">
                      {formatCurrencyMYR(p.totalPoAmount)} ({p.purchaseOrders.length})
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-700">
                      {formatCurrencyMYR(p.totalInvoicedAmount)} ({p.invoices.length})
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/projects/${p.id}?tab=financial`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline"
                      >
                        Manage <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {projects.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">No project financial records yet.</div>
          )}
        </div>
      </div>
    </div>
  )
}
