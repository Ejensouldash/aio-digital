"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { X, Save, Loader2, PackagePlus } from "lucide-react"
import { createProductAction, updateProductDetailsAction } from "@/app/actions/pricing"
import { DIGITAL_UOMS, SERVICE_PILLARS } from "@/lib/pillars"
import type { ServicePillar } from "@prisma/client"

export function NewProductModal({
  isOpen,
  onClose,
  productToEdit,
}: {
  isOpen: boolean
  onClose: () => void
  productToEdit?: {
    sku: string
    name: string
    pillar: ServicePillar
    defaultPrice: number
    uom: string
    category?: string | null
    description?: string | null
    isActive?: boolean
  } | null
}) {
  const router = useRouter()
  const isEditing = Boolean(productToEdit)

  const [sku, setSku] = useState(productToEdit?.sku || "")
  const [name, setName] = useState(productToEdit?.name || "")
  const [pillar, setPillar] = useState<ServicePillar>(productToEdit?.pillar || "LED")
  const [defaultPrice, setDefaultPrice] = useState(
    productToEdit?.defaultPrice ? String(productToEdit.defaultPrice) : "0.00"
  )
  const [uom, setUom] = useState(productToEdit?.uom || "PACKAGE")
  const [category, setCategory] = useState(productToEdit?.category || "Digital Service")
  const [description, setDescription] = useState(productToEdit?.description || "")

  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg("")
    setSaving(true)

    const priceNum = parseFloat(defaultPrice) || 0

    const res = isEditing
      ? await updateProductDetailsAction(productToEdit!.sku, {
          name,
          pillar,
          defaultPrice: priceNum,
          uom,
          category,
          description,
        })
      : await createProductAction({
          sku,
          name,
          pillar,
          defaultPrice: priceNum,
          uom,
          category,
          description,
        })

    setSaving(false)
    if (!res.success) {
      setErrorMsg(res.error || "Failed to save SKU.")
      return
    }

    router.refresh()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="h-5 w-5 text-cyan-400" />
            <h3 className="text-base font-black">
              {isEditing ? `Edit SKU: ${productToEdit?.sku}` : "Create Digital Service SKU"}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SKU Code</label>
              <input
                required
                disabled={isEditing}
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. LED-4K-RENT"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-100"
              />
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
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Service / Package Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Outdoor LED Billboard Airtime (30s Loop)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Base Price (RM)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={defaultPrice}
                onChange={(e) => setDefaultPrice(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit (UOM)</label>
              <select
                value={uom}
                onChange={(e) => setUom(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              >
                {DIGITAL_UOMS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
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
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save SKU
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
