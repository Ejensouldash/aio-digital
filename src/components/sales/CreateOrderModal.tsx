"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { X, Plus, Trash2, Loader2, ShoppingCart } from "lucide-react"
import { createManualSalesOrderAction } from "@/app/actions/sales"
import { getCustomerPricingAction } from "@/app/actions/pricing"
import { DIGITAL_UOMS, SERVICE_PILLARS } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"
import type { ServicePillar } from "@prisma/client"

interface SkuOption {
  sku: string
  name: string
  pillar: string
  defaultPrice: number
  uom: string
}

interface OrderLine {
  sku: string
  description: string
  uom: string
  qtyOrdered: number
  unitPrice: number
  isCustomPrice?: boolean
}

export function CreateOrderModal({
  isOpen,
  onClose,
  customers,
  skus,
}: {
  isOpen: boolean
  onClose: () => void
  customers: Array<{ id: string; customerCode: string; legalName: string; primaryPillar: string }>
  skus: SkuOption[]
}) {
  const router = useRouter()
  const [customerId, setCustomerId] = useState(customers[0]?.id || "")
  const [pillar, setPillar] = useState<ServicePillar>("LED")
  const [poNumber, setPoNumber] = useState("")
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10))
  const [orderRemarks, setOrderRemarks] = useState("")
  const [customerPriceMap, setCustomerPriceMap] = useState<
    Record<string, { price: number; isCustom: boolean; uom: string; name: string }>
  >({})
  const [items, setItems] = useState<OrderLine[]>([
    {
      sku: skus[0]?.sku || "",
      description: skus[0]?.name || "",
      uom: skus[0]?.uom || "PACKAGE",
      qtyOrdered: 1,
      unitPrice: skus[0]?.defaultPrice || 0,
      isCustomPrice: false,
    },
  ])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isOpen || !customerId) return
    getCustomerPricingAction(customerId).then((res) => {
      if (res.success && res.prices) {
        const map: Record<string, { price: number; isCustom: boolean; uom: string; name: string }> =
          {}
        for (const p of res.prices) {
          map[p.sku] = {
            price: Number(p.customerPrice),
            isCustom: Boolean(p.isCustom),
            uom: p.uom,
            name: p.name,
          }
        }
        setCustomerPriceMap(map)
        setItems((prev) =>
          prev.map((row) =>
            row.sku && map[row.sku]
              ? {
                  ...row,
                  unitPrice: map[row.sku].price,
                  isCustomPrice: map[row.sku].isCustom,
                  uom: map[row.sku].uom,
                }
              : row
          )
        )
      }
    })
  }, [customerId, isOpen])

  if (!isOpen) return null

  const handleSelectSku = (idx: number, skuCode: string) => {
    const customInfo = customerPriceMap[skuCode]
    const fallback = skus.find((s) => s.sku === skuCode)
    const next = [...items]
    next[idx] = {
      ...next[idx],
      sku: skuCode,
      description: customInfo?.name || fallback?.name || next[idx].description,
      uom: customInfo?.uom || fallback?.uom || next[idx].uom,
      unitPrice: customInfo?.price ?? fallback?.defaultPrice ?? 0,
      isCustomPrice: customInfo?.isCustom ?? false,
    }
    setItems(next)
  }

  const grandTotal = items.reduce((s, it) => s + it.qtyOrdered * it.unitPrice, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    const res = await createManualSalesOrderAction({
      customerId,
      pillar,
      poNumber,
      orderDate,
      orderRemarks,
      items,
    })
    setSaving(false)
    if (!res.success) {
      setError(res.error || "Failed to create Sales Order.")
      return
    }
    onClose()
    if (res.orderId) router.push(`/sales/orders/${res.orderId}`)
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="h-5 w-5 text-cyan-400" />
            <div>
              <h3 className="text-base font-black">Create Digital Sales Order</h3>
              <p className="text-xs text-slate-400">
                Customer-specific SKU pricing is automatically applied when you pick a client &amp; SKU.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Customer</label>
              <select
                required
                value={customerId}
                onChange={(e) => {
                  const id = e.target.value
                  setCustomerId(id)
                  const c = customers.find((x) => x.id === id)
                  if (c?.primaryPillar) setPillar(c.primaryPillar as ServicePillar)
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              >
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
              <label className="block text-xs font-bold text-slate-700 mb-1">PO / Ref No.</label>
              <input
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                placeholder="Client PO ref"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 w-44">SKU</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-3 py-2.5 w-28">UOM</th>
                  <th className="px-3 py-2.5 w-20">Qty</th>
                  <th className="px-3 py-2.5 w-32">Unit Price</th>
                  <th className="px-3 py-2.5 w-28 text-right">Line Total</th>
                  <th className="px-2 py-2.5 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2">
                      <select
                        value={it.sku}
                        onChange={(e) => handleSelectSku(idx, e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono"
                      >
                        <option value="">Custom Item</option>
                        {skus.map((s) => (
                          <option key={s.sku} value={s.sku}>
                            {s.sku}
                          </option>
                        ))}
                      </select>
                      {it.isCustomPrice && (
                        <span className="text-[10px] font-bold text-amber-700 block mt-0.5">
                          Client Contract Rate
                        </span>
                      )}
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
                        min="0.01"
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
                        min="0"
                        value={it.unitPrice}
                        onChange={(e) => {
                          const next = [...items]
                          next[idx].unitPrice = parseFloat(e.target.value) || 0
                          setItems(next)
                        }}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-mono"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
                      {formatCurrencyMYR(it.qtyOrdered * it.unitPrice)}
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setItems([
                  ...items,
                  { sku: "", description: "", uom: "PACKAGE", qtyOrdered: 1, unitPrice: 0 },
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add Line
            </button>
            <div className="text-right">
              <span className="text-xs font-bold text-slate-500 mr-2">Order Total:</span>
              <span className="text-lg font-black font-mono text-slate-900">
                {formatCurrencyMYR(grandTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Order Date</label>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Remarks</label>
              <input
                value={orderRemarks}
                onChange={(e) => setOrderRemarks(e.target.value)}
                placeholder="Campaign duration, site notes, etc."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Sales Order
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
