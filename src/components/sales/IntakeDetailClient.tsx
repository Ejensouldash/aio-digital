"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Plus, Trash2, CheckCircle2, Loader2 } from "lucide-react"
import { convertIntakeToOrderAction } from "@/app/actions/sales"
import { getCustomerPricingAction } from "@/app/actions/pricing"
import { DIGITAL_UOMS, SERVICE_PILLARS } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"
import type { ServicePillar } from "@prisma/client"

export function IntakeDetailClient({
  intake,
  customers,
  skus,
}: {
  intake: {
    id: string
    fileName: string
    pillar: ServicePillar
    matchedCustomerId: string | null
    poNumber: string
    errorMessage: string | null
    items: Array<{ sku?: string; description: string; uom: string; qtyOrdered: number; unitPrice: number }>
  }
  customers: Array<{ id: string; customerCode: string; legalName: string }>
  skus: Array<{ sku: string; name: string; defaultPrice: number; uom: string }>
}) {
  const router = useRouter()
  const [customerId, setCustomerId] = useState(intake.matchedCustomerId || customers[0]?.id || "")
  const [pillar, setPillar] = useState<ServicePillar>(intake.pillar || "LED")
  const [poNumber, setPoNumber] = useState(intake.poNumber || "")
  const [items, setItems] = useState(
    intake.items.length > 0
      ? intake.items
      : [{ sku: skus[0]?.sku || "", description: skus[0]?.name || "", uom: "PACKAGE", qtyOrdered: 1, unitPrice: skus[0]?.defaultPrice || 0 }]
  )
  const [customerPriceMap, setCustomerPriceMap] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const handleCustomerChange = async (nextId: string) => {
    setCustomerId(nextId)
    if (!nextId) return
    const res = await getCustomerPricingAction(nextId)
    if (res.success && res.prices) {
      const map: Record<string, number> = {}
      for (const p of res.prices) map[p.sku] = p.customerPrice
      setCustomerPriceMap(map)
    }
  }

  const handleSelectSku = (idx: number, skuCode: string) => {
    const found = skus.find((s) => s.sku === skuCode)
    const next = [...items]
    next[idx] = {
      ...next[idx],
      sku: skuCode,
      description: found ? found.name : next[idx].description,
      uom: found ? found.uom : next[idx].uom,
      unitPrice: customerPriceMap[skuCode] ?? found?.defaultPrice ?? next[idx].unitPrice,
    }
    setItems(next)
  }

  const total = items.reduce((s, it) => s + it.qtyOrdered * it.unitPrice, 0)

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    const res = await convertIntakeToOrderAction({
      intakeId: intake.id,
      customerId,
      pillar,
      poNumber,
      items,
    })
    setSaving(false)
    if (res.success && res.orderId) {
      router.push(`/sales/orders/${res.orderId}`)
      router.refresh()
    } else {
      setError(res.error || "Conversion failed.")
    }
  }

  return (
    <div className="space-y-5">
      <Link
        href="/sales/intake"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to PO Upload Queue
      </Link>

      <form
        onSubmit={handleConvert}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5"
      >
        <div>
          <h2 className="text-lg font-black text-slate-900">Review &amp; Convert: {intake.fileName}</h2>
          {intake.errorMessage && (
            <p className="text-xs text-amber-700 mt-1">{intake.errorMessage}</p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Customer</label>
            <select
              required
              value={customerId}
              onChange={(e) => handleCustomerChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              <option value="">-- Select Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.legalName} ({c.customerCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Service Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value as ServicePillar)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
            >
              {SERVICE_PILLARS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Customer PO No.</label>
            <input
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
            />
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 w-44">SKU (Optional)</th>
                <th className="px-3 py-2.5">Description</th>
                <th className="px-3 py-2.5 w-28">UOM</th>
                <th className="px-3 py-2.5 w-24">Qty</th>
                <th className="px-3 py-2.5 w-32">Unit Price</th>
                <th className="px-3 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2">
                    <select
                      value={it.sku || ""}
                      onChange={(e) => handleSelectSku(idx, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    >
                      <option value="">Custom Item</option>
                      {skus.map((s) => (
                        <option key={s.sku} value={s.sku}>
                          {s.sku}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      value={it.description}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].description = e.target.value
                        setItems(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={it.uom}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].uom = e.target.value
                        setItems(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs"
                    >
                      {DIGITAL_UOMS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={it.qtyOrdered}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].qtyOrdered = parseFloat(e.target.value) || 0
                        setItems(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={it.unitPrice}
                      onChange={(e) => {
                        const next = [...items]
                        next[idx].unitPrice = parseFloat(e.target.value) || 0
                        setItems(next)
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              setItems([...items, { sku: "", description: "", uom: "PACKAGE", qtyOrdered: 1, unitPrice: 0 }])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Line
          </button>

          <div className="flex items-center gap-4">
            <span className="text-sm font-black font-mono text-slate-900">
              Total: {formatCurrencyMYR(total)}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Create Sales Order
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
