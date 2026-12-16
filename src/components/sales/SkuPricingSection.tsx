"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Tag,
  Upload,
  Search,
  Loader2,
  Edit3,
  PackagePlus,
  Trash2,
  Save,
} from "lucide-react"
import {
  updateMasterPriceAction,
  importCustomerPricesExcelAction,
  deleteProductAction,
} from "@/app/actions/pricing"
import { getPillarMeta } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"
import { CustomerPricingModal } from "./CustomerPricingModal"
import { NewProductModal } from "./NewProductModal"
import type { ServicePillar } from "@prisma/client"

export function SkuPricingSection({
  masterPrices,
  customers,
}: {
  masterPrices: Array<{
    sku: string
    name: string
    pillar: ServicePillar
    defaultPrice: number
    uom: string
    category?: string | null
    description?: string | null
    isActive?: boolean
  }>
  customers: Array<{
    id: string
    customerCode: string
    legalName: string
    tradingName?: string | null
    primaryPillar: string
    customPrices: Record<string, number>
  }>
}) {
  const router = useRouter()
  const [editingCustomer, setEditingCustomer] = useState<string | null>(null)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedProductToEdit, setSelectedProductToEdit] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")

  const [basePrices, setBasePrices] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {}
    for (const mp of masterPrices) map[mp.sku] = mp.defaultPrice
    return map
  })
  const [savingBaseSku, setSavingBaseSku] = useState<string | null>(null)
  const [baseMsg, setBaseMsg] = useState("")
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState("")

  const activeSkus = masterPrices.filter((p) => p.isActive !== false)
  const filteredCustomers = customers.filter((c) => {
    const q = searchTerm.toLowerCase().trim()
    if (!q) return true
    return (
      c.customerCode.toLowerCase().includes(q) ||
      c.legalName.toLowerCase().includes(q) ||
      (c.tradingName && c.tradingName.toLowerCase().includes(q))
    )
  })

  const handleSaveBase = async (sku: string) => {
    setSavingBaseSku(sku)
    setBaseMsg("")
    const res = await updateMasterPriceAction(sku, basePrices[sku] ?? 0)
    setSavingBaseSku(null)
    if (res.success) {
      setBaseMsg(`Updated base price for ${sku}`)
      router.refresh()
    }
  }

  const handleImportExcel = async () => {
    if (!importFile) return
    setImporting(true)
    setImportMsg("")
    const fd = new FormData()
    fd.append("file", importFile)
    const res = await importCustomerPricesExcelAction(fd)
    setImporting(false)
    if (res.success) {
      setImportMsg(res.message || "Imported successfully.")
      setImportFile(null)
      router.refresh()
    } else {
      setImportMsg(res.error || "Import failed.")
    }
  }

  return (
    <div className="space-y-6">
      {/* Master Digital Service SKUs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Tag className="h-4 w-4 text-amber-600" />
              Master Digital Service SKUs
            </h3>
            <p className="text-xs text-slate-500">
              Standard catalog rates for LED, Content Creation, Advertisement &amp; System AIO.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedProductToEdit(null)
              setIsProductModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-cyan-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <PackagePlus className="h-4 w-4" /> Add New Service SKU
          </button>
        </div>

        {baseMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            {baseMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeSkus.map((mp) => {
            const pillar = getPillarMeta(mp.pillar)
            return (
              <div
                key={mp.sku}
                className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/70 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-900">{mp.sku}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pillar.badgeClass}`}
                      >
                        {pillar.shortLabel}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-700 mt-1">{mp.name}</p>
                    <p className="text-[11px] text-slate-400">Unit: {mp.uom}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProductToEdit(mp)
                        setIsProductModalOpen(true)
                      }}
                      className="p-1 text-slate-400 hover:text-cyan-700 cursor-pointer"
                      title="Edit SKU"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteProductAction(mp.sku)
                        router.refresh()
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title="Archive SKU"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={basePrices[mp.sku] ?? mp.defaultPrice}
                    onChange={(e) =>
                      setBasePrices((prev) => ({
                        ...prev,
                        [mp.sku]: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono font-bold"
                  />
                  <button
                    type="button"
                    disabled={savingBaseSku === mp.sku}
                    onClick={() => handleSaveBase(mp.sku)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {savingBaseSku === mp.sku ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Save className="h-3 w-3" />
                    )}
                    Save
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Customer Custom Pricing Matrix */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-slate-900">
              Customer-Specific SKU Pricing Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Click any customer to customize their contracted SKU rates (automatically applied on Sales Orders).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter customer..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="text-xs max-w-[180px]"
            />
            {importFile && (
              <button
                type="button"
                onClick={handleImportExcel}
                disabled={importing}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" /> Import Prices
              </button>
            )}
          </div>
        </div>

        {importMsg && (
          <div className="mx-5 mt-3 p-2.5 rounded-xl bg-cyan-50 border border-cyan-200 text-xs font-semibold text-cyan-800">
            {importMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Custom SKU Rates Configured</th>
                <th className="px-5 py-3 text-right">Setup Pricing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((c) => {
                const overrides = Object.entries(c.customPrices)
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{c.legalName}</p>
                      <p className="text-[11px] text-slate-500">{c.customerCode}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {overrides.length === 0 ? (
                        <span className="text-slate-400">Using master catalog rates</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {overrides.map(([sku, price]) => (
                            <span
                              key={sku}
                              className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px] font-bold"
                            >
                              {sku}: {formatCurrencyMYR(price)}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingCustomer(c.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Configure SKUs
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {filteredCustomers.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-500">No customers found.</div>
          )}
        </div>
      </div>

      <CustomerPricingModal
        key={editingCustomer || "none"}
        customerId={editingCustomer}
        onClose={() => setEditingCustomer(null)}
      />

      {isProductModalOpen && (
        <NewProductModal
          isOpen={isProductModalOpen}
          onClose={() => setIsProductModalOpen(false)}
          productToEdit={selectedProductToEdit}
        />
      )}
    </div>
  )
}
