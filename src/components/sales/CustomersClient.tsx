"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { Users, Tag, Plus, Upload, Loader2, Search, MapPin, Pencil } from "lucide-react"
import { PageEntrance, MorphPill } from "@/components/ui/MotionPrimitives"
import { importCustomersExcelAction } from "@/app/actions/sales"
import { getPillarMeta, HEALTH_STATUS_META } from "@/lib/pillars"
import type { EnrichedCustomerHealthRow } from "@/lib/client-health"
import { HealthDiagnosticDrawer } from "@/components/health/HealthDiagnosticDrawer"
import { AddCustomerModal } from "./AddCustomerModal"
import { EditCustomerModal } from "./EditCustomerModal"
import { CustomerPricingModal } from "./CustomerPricingModal"
import { SkuPricingSection } from "./SkuPricingSection"
import type { ServicePillar } from "@prisma/client"

export function CustomersClient({
  customers: initialCustomers,
  masterPrices,
  pricingCustomers,
  initialTab = "CUSTOMERS",
  canViewPricing = true,
  canManageCustomers = true,
  canLogFollowUps = true,
}: {
  customers: EnrichedCustomerHealthRow[]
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
  pricingCustomers: Array<{
    id: string
    customerCode: string
    legalName: string
    tradingName?: string | null
    primaryPillar: string
    customPrices: Record<string, number>
  }>
  initialTab?: "CUSTOMERS" | "PRICING"
  canViewPricing?: boolean
  canManageCustomers?: boolean
  canLogFollowUps?: boolean
}) {
  const router = useRouter()
  const [customerPatches, setCustomerPatches] = useState<
    Record<string, EnrichedCustomerHealthRow>
  >({})
  const [tab, setTab] = useState<"CUSTOMERS" | "PRICING">(initialTab)
  const [search, setSearch] = useState("")
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<EnrichedCustomerHealthRow | null>(null)
  const [drawerCustomerId, setDrawerCustomerId] = useState<string | null>(null)
  const [pricingCustomerId, setPricingCustomerId] = useState<string | null>(null)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState("")

  const customers = useMemo(
    () => initialCustomers.map((c) => customerPatches[c.id] ?? c),
    [initialCustomers, customerPatches]
  )

  const drawerCustomer = useMemo(
    () => customers.find((c) => c.id === drawerCustomerId) || null,
    [customers, drawerCustomerId]
  )

  const handleCustomerUpdated = (updated: EnrichedCustomerHealthRow) => {
    setCustomerPatches((prev) => ({ ...prev, [updated.id]: updated }))
  }

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      c.legalName.toLowerCase().includes(q) ||
      c.customerCode.toLowerCase().includes(q) ||
      (c.pic && c.pic.toLowerCase().includes(q)) ||
      (c.location.fullAddress && c.location.fullAddress.toLowerCase().includes(q))
    )
  })

  const handleImport = async () => {
    if (!importFile) return
    setImporting(true)
    setImportMsg("")
    const fd = new FormData()
    fd.append("file", importFile)
    const res = await importCustomersExcelAction(fd)
    setImporting(false)
    setImportMsg(res.message || res.error || "Done")
    setImportFile(null)
    router.refresh()
  }

  return (
    <PageEntrance className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab("CUSTOMERS")}
            className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition cursor-pointer active:scale-95 ${
              tab === "CUSTOMERS"
                ? "text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab === "CUSTOMERS" && (
              <MorphPill layoutId="customers-tab-pill" className="bg-slate-900" />
            )}
            <Users className="h-4 w-4 relative z-10" />
            <span className="relative z-10">Customer Master ({customers.length})</span>
          </button>

          {canViewPricing && (
            <button
              onClick={() => setTab("PRICING")}
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition cursor-pointer active:scale-95 ${
                tab === "PRICING"
                  ? "text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab === "PRICING" && (
                <MorphPill layoutId="customers-tab-pill" className="bg-amber-600" />
              )}
              <Tag className="h-4 w-4 relative z-10" />
              <span className="relative z-10">SKU Pricing Matrix</span>
            </button>
          )}
        </div>

        {tab === "CUSTOMERS" && canManageCustomers && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/heatmap"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition"
            >
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              Health Heatmap
            </Link>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="text-xs max-w-[180px]"
            />
            {importFile && (
              <button
                onClick={handleImport}
                disabled={importing}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {importing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Import Excel
              </button>
            )}
            <button
              onClick={() => setIsAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Customer
            </button>
          </div>
        )}
      </div>

      {importMsg && (
        <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-xs font-semibold text-cyan-800">
          {importMsg}
        </div>
      )}

      <AnimatePresence mode="wait">
        {tab === "CUSTOMERS" ? (
          <motion.div
            key="customers-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative max-w-md flex-1">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search customer code, company name, PIC, or address..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-cyan-600"
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Tip: Click any <strong>Health</strong> badge to inspect score &amp; verified proof.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-slate-50 uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3">Customer &amp; Location</th>
                      <th className="px-5 py-3">Primary Pillar</th>
                      <th className="px-5 py-3">PIC &amp; Contact</th>
                      <th className="px-5 py-3">Terms</th>
                      <th className="px-5 py-3">Health</th>
                      <th className="px-5 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((c) => {
                      const pillar = getPillarMeta(c.primaryPillar)
                      const effectiveStatus = c.diagnostic.effectiveStatus
                      const health =
                        HEALTH_STATUS_META[effectiveStatus] || HEALTH_STATUS_META.HEALTHY
                      const isMapped =
                        c.location.latitude !== null && c.location.longitude !== null
                      return (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5 max-w-xs">
                            <p className="font-bold text-slate-900">{c.legalName}</p>
                            <p className="text-[11px] font-mono text-slate-500">{c.customerCode}</p>
                            <p className="text-[10px] mt-1 flex items-center gap-1 truncate">
                              <MapPin
                                className={`h-3 w-3 shrink-0 ${
                                  isMapped ? "text-emerald-600" : "text-slate-300"
                                }`}
                              />
                              <span
                                className={`truncate ${
                                  isMapped ? "text-slate-500" : "text-amber-600 font-semibold"
                                }`}
                              >
                                {c.location.fullAddress || "Unmapped — add address"}
                              </span>
                            </p>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillar.badgeClass}`}
                            >
                              {pillar.shortLabel}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            <p className="font-semibold">{c.pic || "-"}</p>
                            <p className="text-[11px] text-slate-400">
                              {c.phonePrimary || ""} {c.email ? `· ${c.email}` : ""}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-slate-700">
                            {c.creditTermsRaw || "30 DAYS"}
                          </td>
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setDrawerCustomerId(c.id)}
                              title="Click to inspect why & verified proof"
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer hover:shadow-xs active:scale-95 ${health.badgeClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${health.dotClass}`} />
                              <span>{health.label}</span>
                              <span className="font-mono text-[10px] opacity-75">
                                ({c.diagnostic.score})
                              </span>
                              {c.diagnostic.isOverridden && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-indigo-500"
                                  title="Manual Override Applied"
                                />
                              )}
                            </button>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              {canManageCustomers && (
                                <button
                                  type="button"
                                  onClick={() => setEditingCustomer(c)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                                  title="Edit customer details & map location"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Edit
                                </button>
                              )}
                              <button
                                onClick={() => setPricingCustomerId(c.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-900 cursor-pointer"
                              >
                                <Tag className="h-3.5 w-3.5" />
                                {c.customSkuCount > 0
                                  ? `${c.customSkuCount} Custom Rate(s)`
                                  : "Setup SKUs"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {filtered.length === 0 && (
                  <div className="p-10 text-center text-xs text-slate-500">
                    No customers found.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="pricing-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <SkuPricingSection masterPrices={masterPrices} customers={pricingCustomers} />
          </motion.div>
        )}
      </AnimatePresence>

      <AddCustomerModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
      <EditCustomerModal
        key={editingCustomer?.id || "edit-none"}
        customer={editingCustomer}
        onClose={() => setEditingCustomer(null)}
      />
      <CustomerPricingModal
        key={pricingCustomerId || "none"}
        customerId={pricingCustomerId}
        onClose={() => setPricingCustomerId(null)}
      />
      <HealthDiagnosticDrawer
        customer={drawerCustomer}
        onClose={() => setDrawerCustomerId(null)}
        onCustomerUpdated={handleCustomerUpdated}
        canLogFollowUps={canLogFollowUps}
      />
    </PageEntrance>
  )
}
