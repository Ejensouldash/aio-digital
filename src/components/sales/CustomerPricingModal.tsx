"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { X, Save, RotateCcw, Loader2, Tag } from "lucide-react"
import {
  getCustomerPricingAction,
  saveCustomerSkuPricesAction,
  deleteCustomerSkuPriceOverrideAction,
} from "@/app/actions/pricing"
import { getPillarMeta } from "@/lib/pillars"

export function CustomerPricingModal({
  customerId,
  onClose,
}: {
  customerId: string | null
  onClose: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [customer, setCustomer] = useState<any>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [prices, setPrices] = useState<any[]>([])
  const [inputValues, setInputValues] = useState<Record<string, string>>({})
  const [statusMsg, setStatusMsg] = useState("")
  const [errorMsg, setErrorMsg] = useState("")

  useEffect(() => {
    if (!customerId) return
    let active = true

    getCustomerPricingAction(customerId).then((res) => {
      if (!active) return
      if (res.success && res.customer && res.prices) {
        setCustomer(res.customer)
        setPrices(res.prices)
        const map: Record<string, string> = {}
        for (const p of res.prices) {
          map[p.sku] = Number(p.customerPrice).toFixed(2)
        }
        setInputValues(map)
        setErrorMsg("")
      } else {
        setErrorMsg(res.error || "Failed to load customer SKU pricing.")
      }
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [customerId])

  if (!customerId) return null

  const handleReset = async (sku: string, defaultPrice: number) => {
    setInputValues((prev) => ({ ...prev, [sku]: defaultPrice.toFixed(2) }))
    await deleteCustomerSkuPriceOverrideAction(customerId, sku)
    setPrices((prev) =>
      prev.map((p) => (p.sku === sku ? { ...p, customerPrice: defaultPrice, isCustom: false } : p))
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setErrorMsg("")
    setStatusMsg("")

    const payload: Record<string, number> = {}
    for (const [sku, val] of Object.entries(inputValues)) {
      const num = parseFloat(val)
      if (!isNaN(num) && num >= 0) payload[sku] = num
    }

    const res = await saveCustomerSkuPricesAction(customerId, payload)
    setSaving(false)

    if (res.success) {
      setStatusMsg("Customer SKU pricing updated!")
      router.refresh()
      setTimeout(() => onClose(), 800)
    } else {
      setErrorMsg(res.error || "Failed to save pricing.")
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-100 text-cyan-800">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Customer SKU Pricing Setup</h3>
              <p className="text-xs text-slate-500">
                {customer?.legalName || "Loading..."} ({customer?.customerCode})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-800 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
              {statusMsg}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-cyan-600" />
              Loading service SKUs...
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {prices.map((p) => {
                const pillar = getPillarMeta(p.pillar)
                return (
                  <div
                    key={p.sku}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800">{p.sku}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillar.badgeClass}`}
                        >
                          {pillar.shortLabel}
                        </span>
                        {p.isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Custom Rate
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{p.name}</p>
                      <p className="text-[11px] text-slate-400">
                        Default: RM {Number(p.defaultPrice).toFixed(2)} / {p.uom}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-slate-300 rounded-xl overflow-hidden bg-white">
                        <span className="px-2.5 py-1.5 bg-slate-100 text-[11px] font-bold text-slate-500 border-r border-slate-200">
                          RM
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={inputValues[p.sku] ?? ""}
                          onChange={(e) =>
                            setInputValues((prev) => ({ ...prev, [p.sku]: e.target.value }))
                          }
                          className="w-28 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 outline-none"
                        />
                      </div>
                      {p.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleReset(p.sku, p.defaultPrice)}
                          title="Reset to default master rate"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Customer Pricing
          </button>
        </div>
      </div>
    </div>
  )
}
