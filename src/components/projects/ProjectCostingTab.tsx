"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, Trash2, Save, Loader2, FileSpreadsheet, Printer, FileText } from "lucide-react"
import { saveProjectBqItems } from "@/app/actions/projects"
import { DIGITAL_BQ_CATEGORIES, DIGITAL_UOMS } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"

interface CostRow {
  category: string
  description: string
  quantity: number
  unit: string
  unitRate: number
  amount: number
}

export function ProjectCostingTab({
  projectId,
  initialItems = [],
}: {
  projectId: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialItems: any[]
}) {
  const router = useRouter()
  const [items, setItems] = useState<CostRow[]>(
    initialItems.length > 0
      ? initialItems.map((it) => ({
          category: it.category || DIGITAL_BQ_CATEGORIES[0],
          description: it.description || "",
          quantity: it.quantity || 1,
          unit: it.unit || "PACKAGE",
          unitRate: it.unitRate || 0,
          amount: it.amount || 0,
        }))
      : [
          {
            category: DIGITAL_BQ_CATEGORIES[0],
            description: "",
            quantity: 1,
            unit: "PACKAGE",
            unitRate: 0,
            amount: 0,
          },
        ]
  )

  const [isSaving, setIsSaving] = useState(false)
  const [hidePricing, setHidePricing] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  const totalAmount = items.reduce((s, it) => s + (it.amount || 0), 0)

  const handleChange = (index: number, field: keyof CostRow, value: string | number) => {
    const updated = [...items]
    const current = { ...updated[index], [field]: value }
    if (field === "quantity" || field === "unitRate") {
      const q = Number(field === "quantity" ? value : current.quantity) || 0
      const r = Number(field === "unitRate" ? value : current.unitRate) || 0
      current.amount = Math.round(q * r * 100) / 100
    }
    updated[index] = current
    setItems(updated)
  }

  const handleAdd = () => {
    setItems([
      ...items,
      {
        category: DIGITAL_BQ_CATEGORIES[0],
        description: "",
        quantity: 1,
        unit: "PACKAGE",
        unitRate: 0,
        amount: 0,
      },
    ])
  }

  const handleRemove = (idx: number) => {
    if (items.length <= 1) return
    setItems(items.filter((_, i) => i !== idx))
  }

  const handleSave = async () => {
    setIsSaving(true)
    setStatusMsg(null)
    const res = await saveProjectBqItems(projectId, items)
    setIsSaving(false)
    if (res.success) {
      setStatusMsg({ type: "success", text: "Costing & quotation items saved." })
      router.refresh()
    } else {
      setStatusMsg({ type: "error", text: res.error || "Failed to save costing." })
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs print:hidden">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            Project Costing &amp; Quotation Breakdown (BQ)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Define scope items, quantities, and unit rates across LED, Content, Ads, and System AIO. Export official corporate Quotations or BQ PDFs anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`/api/projects/${projectId}/pdf?type=quotation`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition shadow-xs"
            title="Generate formal corporate Quotation PDF"
          >
            <FileText className="h-3.5 w-3.5" /> Generate Quotation PDF
          </a>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hidePricing}
                onChange={(e) => setHidePricing(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Unpriced (Tender)</span>
            </label>

            <a
              href={`/api/projects/${projectId}/pdf?type=bq${hidePricing ? "&hidePricing=true" : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
              title="Generate formal Bill of Quantities PDF"
            >
              <Printer className="h-3.5 w-3.5" /> Generate BQ PDF
            </a>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 active:scale-95 transition"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Costing
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border print:hidden ${
            statusMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-3 py-3 w-10 text-center">#</th>
                <th className="px-4 py-3 w-52">Category</th>
                <th className="px-4 py-3 min-w-[260px]">Deliverable Description</th>
                <th className="px-4 py-3 w-24 text-right">Qty</th>
                <th className="px-4 py-3 w-32 text-center">Unit</th>
                {!hidePricing && <th className="px-4 py-3 w-32 text-right">Unit Rate (RM)</th>}
                {!hidePricing && <th className="px-4 py-3 w-36 text-right">Amount (RM)</th>}
                <th className="px-3 py-3 w-12 print:hidden"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((row, idx) => (
                <tr key={idx} className="align-top even:bg-slate-50/50">
                  <td className="px-3 py-3.5 text-center font-mono font-bold text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={row.category}
                      onChange={(e) => handleChange(idx, "category", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-medium bg-white"
                    >
                      {DIGITAL_BQ_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      {!DIGITAL_BQ_CATEGORIES.includes(
                        row.category as (typeof DIGITAL_BQ_CATEGORIES)[number]
                      ) && <option value={row.category}>{row.category}</option>}
                    </select>
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="text"
                      value={row.description}
                      onChange={(e) => handleChange(idx, "description", e.target.value)}
                      placeholder="e.g. 30-sec LED motion ad production + adaptation"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={row.quantity}
                      onChange={(e) => handleChange(idx, "quantity", parseFloat(e.target.value) || 0)}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono text-right bg-white"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <select
                      value={row.unit}
                      onChange={(e) => handleChange(idx, "unit", e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold bg-white"
                    >
                      {DIGITAL_UOMS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </td>
                  {!hidePricing && (
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.unitRate}
                        onChange={(e) => handleChange(idx, "unitRate", parseFloat(e.target.value) || 0)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono text-right bg-white"
                      />
                    </td>
                  )}
                  {!hidePricing && (
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {formatCurrencyMYR(row.amount)}
                    </td>
                  )}
                  <td className="px-3 py-2.5 text-center print:hidden">
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer print:hidden"
          >
            <Plus className="h-3.5 w-3.5" /> Add Line Item
          </button>

          {!hidePricing && (
            <div className="text-right">
              <span className="text-xs uppercase font-bold text-slate-500 mr-3">
                Total Quotation Ceiling:
              </span>
              <span className="text-lg font-black font-mono text-emerald-700 tabular-nums">
                {formatCurrencyMYR(totalAmount)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
