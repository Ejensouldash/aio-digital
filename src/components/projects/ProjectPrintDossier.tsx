"use client"

import { formatCurrencyMYR, formatMalaysiaDate, formatMalaysiaDateTime } from "@/lib/dateTime"
import { getPillarMeta } from "@/lib/pillars"
import { ProMarkdown } from "@/components/ui/ProMarkdown"

/**
 * Enterprise A4 print-grade project dossier template for browser Print & A4 Preview.
 * Binds Executive Summary, Work Plan & Milestones, Costing/BQ, Vendor POs, Assets, QA Sign-Off, and Signatures.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectPrintDossier({ project, summary }: { project: any; summary: string }) {
  const pillarMeta = getPillarMeta(project.pillar)
  const tasks = project.tasks || []
  const bqItems = project.bqItems || []
  const purchaseOrders = project.purchaseOrders || []
  const assets = project.assets || []
  const latestQa = project.qaSessions?.[0]

  const totalTasks = tasks.length
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const completedTasks = tasks.filter((t: any) => t.status === "COMPLETED").length
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const totalBq = project.totalBqAmount || 0
  const totalPo = project.totalPoAmount || 0
  const totalInvoiced = project.totalInvoicedAmount || 0
  const budgetVariance = totalBq - totalPo

  const qaItems = latestQa?.items || []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const qaPassed = qaItems.filter((it: any) => it.qaResult === "PASS").length

  return (
    <article className="bg-white text-slate-900 font-sans w-full max-w-[210mm] mx-auto print:max-w-none print:m-0">
      {/* Corporate / Government Letterhead */}
      <header className="border-b-2 border-slate-900 pb-3.5 mb-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/BubblesO2_Logo.png"
            alt="BubblesO2"
            className="h-9 w-auto object-contain shrink-0"
          />
          <div>
            <p className="text-sm font-black tracking-tight text-slate-950 uppercase">
              Bubbles O2 Sdn. Bhd.
            </p>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Reg. No: 1184139-H · Digital Solutions &amp; Operations Division
            </p>
            <p className="text-[8.5px] text-slate-500 mt-0.5">
              LED Solutions · Content Creation · Advertisement · System AIO
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="inline-block bg-slate-900 text-white text-[9px] font-bold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-xs">
            Confidential · Executive Dossier
          </span>
          <p className="text-xs font-mono font-black text-slate-900 mt-1">
            REF: {project.projectCode}
          </p>
          <p className="text-[9px] text-slate-500">
            Issued: {formatMalaysiaDateTime(project.aiGeneratedAt || new Date())}
          </p>
        </div>
      </header>

      {/* Project Profile */}
      <section className="border border-slate-300 rounded-lg p-3.5 mb-4 bg-slate-50/70 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-xs bg-slate-900 text-white text-[9px] font-bold uppercase tracking-wider">
              {pillarMeta.label}
            </span>
            <span className="px-2 py-0.5 rounded-xs border border-slate-300 bg-white text-slate-800 text-[9px] font-bold uppercase tracking-wider">
              Status: {String(project.status || "").replaceAll("_", " ")}
            </span>
            {project.salesOrder?.internalSoNo && (
              <span className="px-2 py-0.5 rounded-xs border border-cyan-300 bg-cyan-50 text-cyan-900 text-[9px] font-mono font-bold">
                SO: {project.salesOrder.internalSoNo}
              </span>
            )}
          </div>
          <span className="text-[9px] font-mono text-slate-500">
            PM: {project.projectManager || "Unassigned"}
          </span>
        </div>

        <h1 className="text-lg font-black text-slate-950 tracking-tight leading-snug">
          {project.title}
        </h1>
        {project.description && (
          <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{project.description}</p>
        )}

        <div className="grid grid-cols-4 gap-px bg-slate-300 border border-slate-300 rounded-md overflow-hidden mt-3">
          <div className="bg-white p-2">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Client / Account
            </p>
            <p className="text-[10px] font-bold text-slate-900 mt-0.5 truncate">
              {project.clientName || project.customer?.legalName || "Internal"}
            </p>
          </div>
          <div className="bg-white p-2">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Site / Platform
            </p>
            <p className="text-[10px] font-bold text-slate-900 mt-0.5 truncate">
              {project.siteOrPlatform || "Digital Channels"}
            </p>
          </div>
          <div className="bg-white p-2">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Project Manager
            </p>
            <p className="text-[10px] font-bold text-slate-900 mt-0.5 truncate">
              {project.projectManager || "Assigned PIC"}
            </p>
          </div>
          <div className="bg-white p-2">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Delivery Window
            </p>
            <p className="text-[10px] font-bold text-slate-900 mt-0.5 truncate">
              {project.startDate ? formatMalaysiaDate(project.startDate, "short") : "TBD"} —{" "}
              {project.targetCompletionDate
                ? formatMalaysiaDate(project.targetCompletionDate, "short")
                : "TBD"}
            </p>
          </div>
        </div>
      </section>

      {/* Executive KPI Scorecard */}
      <section className="grid grid-cols-4 gap-2.5 mb-5 print-avoid-break">
        <div className="border border-slate-300 rounded-md p-2.5 bg-white">
          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
            Delivery Progress
          </p>
          <p className="text-base font-black text-slate-950 font-mono mt-0.5">{progressPercent}%</p>
          <p className="text-[9px] text-slate-600">
            {completedTasks} of {totalTasks} milestones
          </p>
        </div>

        <div className="border border-slate-300 rounded-md p-2.5 bg-white">
          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
            Costing / BQ Ceiling
          </p>
          <p className="text-base font-black text-slate-950 font-mono mt-0.5">
            {formatCurrencyMYR(totalBq)}
          </p>
          <p className="text-[9px] text-slate-600">{bqItems.length} costing item(s)</p>
        </div>

        <div className="border border-slate-300 rounded-md p-2.5 bg-white">
          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
            PO Committed / Inv.
          </p>
          <p className="text-base font-black text-slate-950 font-mono mt-0.5">
            {formatCurrencyMYR(totalPo)}
          </p>
          <p className="text-[9px] text-slate-600">
            Bal: {formatCurrencyMYR(budgetVariance)} · Inv: {formatCurrencyMYR(totalInvoiced)}
          </p>
        </div>

        <div className="border border-slate-300 rounded-md p-2.5 bg-white">
          <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
            QA &amp; Client Sign-Off
          </p>
          <p
            className={`text-base font-black font-mono mt-0.5 ${
              latestQa?.overallResult === "PASSED" ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {latestQa?.overallResult || "PENDING"}
          </p>
          <p className="text-[9px] text-slate-600">
            {qaItems.length > 0 ? `${qaPassed}/${qaItems.length} verified` : "Awaiting QA"}
          </p>
        </div>
      </section>

      {/* Section I: Executive AI Report */}
      <section className="mb-5">
        <h2 className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-950 border-b border-slate-300 pb-1 mb-2.5 break-after-avoid">
          Section I · Executive Summary &amp; Governance Narrative
        </h2>
        {summary ? (
          <ProMarkdown variant="print">{summary}</ProMarkdown>
        ) : (
          <p className="text-[11px] text-slate-500 italic border border-dashed border-slate-300 rounded-md p-3">
            No executive narrative recorded for this project yet.
          </p>
        )}
      </section>

      {/* Section II: Work Plan & Deliverables Schedule */}
      <section className="mb-5">
        <h2 className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-950 border-b border-slate-300 pb-1 mb-2 break-after-avoid">
          Section II · Work Plan &amp; Milestone Register
        </h2>
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Week</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Deliverable / Task</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Assigned PIC</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-right">Progress</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {tasks.length > 0 ? (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                tasks.map((t: any) => (
                  <tr key={t.id} className="even:bg-slate-50/70">
                    <td className="px-2.5 py-1.5 text-[10px] font-mono font-bold text-slate-800 whitespace-nowrap">
                      W{t.currentWeek}
                      {t.plannedWeek !== t.currentWeek ? ` (Orig W${t.plannedWeek})` : ""}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] font-medium text-slate-900">
                      {t.taskName}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] text-slate-700">
                      {t.assignedTo || "Unassigned"}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] font-mono text-right text-slate-800">
                      {t.progressPercent ?? (t.status === "COMPLETED" ? 100 : 0)}%
                    </td>
                    <td className="px-2.5 py-1.5 text-[9px] font-bold uppercase text-slate-800 whitespace-nowrap">
                      {String(t.status || "").replaceAll("_", " ")}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-3 py-3 text-center text-[10px] text-slate-500">
                    No deliverables registered yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section III: Costing / BQ Register */}
      <section className="mb-5">
        <h2 className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-950 border-b border-slate-300 pb-1 mb-2 break-after-avoid">
          Section III · Costing &amp; Quotation Breakdown (BQ)
        </h2>
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-slate-200 text-left">
            <thead className="bg-slate-900 text-white">
              <tr>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Category</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider">Item Description</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-right">Qty / Unit</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-right">Rate (RM)</th>
                <th className="px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wider text-right">Amount (RM)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {bqItems.length > 0 ? (
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                bqItems.map((b: any) => (
                  <tr key={b.id} className="even:bg-slate-50/70">
                    <td className="px-2.5 py-1.5 text-[10px] font-semibold text-slate-800 whitespace-nowrap">
                      {b.category}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] text-slate-800">{b.description}</td>
                    <td className="px-2.5 py-1.5 text-[10px] font-mono text-right text-slate-700 whitespace-nowrap">
                      {Number(b.quantity || 0)} {b.unit}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] font-mono text-right text-slate-700 whitespace-nowrap">
                      {Number(b.unitRate || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-2.5 py-1.5 text-[10px] font-mono font-bold text-right text-slate-900 whitespace-nowrap">
                      {Number(b.amount || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-3 py-3 text-center text-[10px] text-slate-500">
                    No costing / BQ items recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-slate-100 border-t border-slate-300">
              <tr>
                <td colSpan={4} className="px-2.5 py-1.5 text-[10px] font-black uppercase text-right text-slate-800">
                  Approved Costing / BQ Ceiling
                </td>
                <td className="px-2.5 py-1.5 text-[10px] font-mono font-black text-right text-slate-950 whitespace-nowrap">
                  {formatCurrencyMYR(totalBq)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Section IV: Procurement, Specs & QA Summary */}
      <section className="mb-5 grid grid-cols-2 gap-3 print-avoid-break">
        <div className="border border-slate-300 rounded-lg p-3">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
            Section IV · Procurement &amp; Assets
          </h3>
          <p className="text-[10px] text-slate-700">
            <strong>Vendor POs:</strong> {purchaseOrders.length} issued ({formatCurrencyMYR(totalPo)})
          </p>
          <p className="text-[10px] text-slate-700 mt-0.5">
            <strong>Vendor Invoiced:</strong> {formatCurrencyMYR(totalInvoiced)} ·{" "}
            <strong>Remaining Ceiling:</strong> {formatCurrencyMYR(budgetVariance)}
          </p>
          <p className="text-[10px] text-slate-700 mt-0.5">
            <strong>Briefs, Mockups &amp; Specs:</strong> {assets.length} file/link(s) attached
          </p>
        </div>

        <div className="border border-slate-300 rounded-lg p-3">
          <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1 mb-2">
            Section V · QA &amp; Client Sign-Off
          </h3>
          <p className="text-[10px] text-slate-700">
            <strong>Overall Result:</strong> {latestQa?.overallResult || "PENDING"}
          </p>
          <p className="text-[10px] text-slate-700 mt-0.5">
            <strong>Verified Deliverables:</strong> {qaPassed}/{qaItems.length || 0} passed
          </p>
          <p className="text-[10px] text-slate-700 mt-0.5">
            <strong>QA Lead:</strong> {latestQa?.reviewerName || project.projectManager || "-"}
          </p>
        </div>
      </section>

      {/* Executive Endorsement & Document Sign-Off Footer */}
      <footer className="mt-6 pt-3 border-t-2 border-slate-900 print-avoid-break">
        <div className="grid grid-cols-3 gap-5 mb-4">
          <div className="border border-slate-300 rounded-md p-2.5">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Prepared By · Project Manager
            </p>
            <div className="h-9 border-b border-dashed border-slate-300 mt-1" />
            <p className="text-[9px] font-semibold text-slate-800 mt-1.5">
              Name: {project.projectManager || "_______________________"}
            </p>
            <p className="text-[8px] text-slate-500">Date: ______________________</p>
          </div>

          <div className="border border-slate-300 rounded-md p-2.5">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Reviewed By · Operations / QA Lead
            </p>
            <div className="h-9 border-b border-dashed border-slate-300 mt-1" />
            <p className="text-[9px] font-semibold text-slate-800 mt-1.5">
              Name: {latestQa?.reviewerName || "_______________________"}
            </p>
            <p className="text-[8px] text-slate-500">Date: ______________________</p>
          </div>

          <div className="border border-slate-300 rounded-md p-2.5">
            <p className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Executive / Client Acceptance
            </p>
            <div className="h-9 border-b border-dashed border-slate-300 mt-1" />
            <p className="text-[9px] font-semibold text-slate-800 mt-1.5">
              Name: {latestQa?.clientSign || "_______________________"}
            </p>
            <p className="text-[8px] text-slate-500">Date: ______________________</p>
          </div>
        </div>

        <div className="flex items-center justify-between text-[8px] text-slate-500 border-t border-slate-200 pt-2">
          <span>
            CONFIDENTIAL · BUBBLES O2 SDN. BHD. ({project.projectCode}) · GOVERNANCE DOSSIER
          </span>
          <span className="font-mono">
            PRINTED {formatMalaysiaDate(new Date(), "short")}
          </span>
        </div>
      </footer>
    </article>
  )
}
