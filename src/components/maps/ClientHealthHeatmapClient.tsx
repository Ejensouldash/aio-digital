"use client"

import { useState, useMemo, useRef } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Flame,
  MapPin,
  Search,
  Layers,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X,
  Map as MapIcon,
  SlidersHorizontal,
} from "lucide-react"
import {
  SERVICE_PILLARS,
  getPillarMeta,
  HEALTH_STATUS_META,
  type ServicePillarKey,
} from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"
import type { EnrichedCustomerHealthRow } from "@/lib/client-health"
import { HealthDiagnosticDrawer } from "@/components/health/HealthDiagnosticDrawer"
import { LocationPinPicker } from "@/components/maps/LocationPinPicker"
import { MALAYSIA_STATES } from "@/lib/geocoding"
import { updateCustomerLocationAction } from "@/app/actions/sales"
import type { BasemapStyle, HeatmapMode } from "./LeafletHealthMap"

const LeafletHealthMap = dynamic(
  () => import("./LeafletHealthMap").then((m) => m.LeafletHealthMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500 gap-2">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-600" />
        <p className="text-xs font-bold">Loading Malaysia Interactive Health Heatmap...</p>
      </div>
    ),
  }
)

export function ClientHealthHeatmapClient({
  initialCustomers,
  initialFocusCustomerId = null,
  canLogFollowUps = true,
  canManageCustomers = true,
}: {
  initialCustomers: EnrichedCustomerHealthRow[]
  initialFocusCustomerId?: string | null
  canLogFollowUps?: boolean
  canManageCustomers?: boolean
}) {
  const router = useRouter()
  const flySeqRef = useRef(0)
  const [customerPatches, setCustomerPatches] = useState<
    Record<string, EnrichedCustomerHealthRow>
  >({})
  const [selectedPillar, setSelectedPillar] = useState<"ALL" | ServicePillarKey>("ALL")
  const [healthFilter, setHealthFilter] = useState<string>("ALL")
  const [search, setSearch] = useState("")
  const [panelTab, setPanelTab] = useState<"MAPPED" | "UNMAPPED">("MAPPED")
  const [isPanelOpen, setIsPanelOpen] = useState(true)

  // Map Layers & Mode State
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>("RISK")
  const [showHeatmap, setShowHeatmap] = useState(true)
  const [showPins, setShowPins] = useState(true)
  const [basemap, setBasemap] = useState<BasemapStyle>("OSM")
  const [flyCommand, setFlyCommand] = useState<{
    lat: number
    lng: number
    zoom: number
    seq: number
  } | null>(() => {
    if (!initialFocusCustomerId) return null
    const target = initialCustomers.find((c) => c.id === initialFocusCustomerId)
    if (target && target.location.latitude !== null && target.location.longitude !== null) {
      return {
        lat: target.location.latitude,
        lng: target.location.longitude,
        zoom: 14,
        seq: 0,
      }
    }
    return null
  })

  // Active Drawer Customer
  const [drawerCustomerId, setDrawerCustomerId] = useState<string | null>(initialFocusCustomerId)

  // Quick-Pin Modal for Unmapped Customers
  const [pinningCustomer, setPinningCustomer] = useState<EnrichedCustomerHealthRow | null>(null)
  const [pinAddress, setPinAddress] = useState("")
  const [pinCity, setPinCity] = useState("")
  const [pinState, setPinState] = useState("")
  const [pinPostcode, setPinPostcode] = useState("")
  const [pinLat, setPinLat] = useState<number | null>(null)
  const [pinLng, setPinLng] = useState<number | null>(null)
  const [pinSource, setPinSource] = useState<string | null>(null)
  const [pinSaving, setPinSaving] = useState(false)
  const [pinError, setPinError] = useState("")

  const customers = useMemo(
    () => initialCustomers.map((c) => customerPatches[c.id] ?? c),
    [initialCustomers, customerPatches]
  )

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers.filter((c) => {
      if (selectedPillar !== "ALL" && c.primaryPillar !== selectedPillar) return false
      if (healthFilter !== "ALL" && c.diagnostic.effectiveStatus !== healthFilter) return false
      if (q) {
        const hay = [
          c.legalName,
          c.customerCode,
          c.pic || "",
          c.location.fullAddress || "",
          c.location.city || "",
          c.location.state || "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [customers, selectedPillar, healthFilter, search])

  const mappedCustomers = useMemo(
    () =>
      filteredCustomers.filter(
        (c) => c.location.latitude !== null && c.location.longitude !== null
      ),
    [filteredCustomers]
  )

  const unmappedCustomers = useMemo(
    () =>
      filteredCustomers.filter(
        (c) => c.location.latitude === null || c.location.longitude === null
      ),
    [filteredCustomers]
  )

  const pillarScoped = useMemo(
    () =>
      selectedPillar === "ALL"
        ? customers
        : customers.filter((c) => c.primaryPillar === selectedPillar),
    [customers, selectedPillar]
  )

  const healthCounts = useMemo(
    () => ({
      ALL: pillarScoped.length,
      CRITICAL: pillarScoped.filter((c) => c.diagnostic.effectiveStatus === "CRITICAL").length,
      AT_RISK: pillarScoped.filter((c) => c.diagnostic.effectiveStatus === "AT_RISK").length,
      HEALTHY: pillarScoped.filter((c) => c.diagnostic.effectiveStatus === "HEALTHY").length,
      DORMANT: pillarScoped.filter((c) => c.diagnostic.effectiveStatus === "DORMANT").length,
    }),
    [pillarScoped]
  )

  const drawerCustomer = useMemo(
    () => customers.find((c) => c.id === drawerCustomerId) || null,
    [customers, drawerCustomerId]
  )

  const handleSelectCustomer = (c: EnrichedCustomerHealthRow) => {
    setDrawerCustomerId(c.id)
    if (c.location.latitude !== null && c.location.longitude !== null) {
      flySeqRef.current += 1
      setFlyCommand({
        lat: c.location.latitude,
        lng: c.location.longitude,
        zoom: 14,
        seq: flySeqRef.current,
      })
    }
  }

  const handleCustomerUpdated = (updated: EnrichedCustomerHealthRow) => {
    setCustomerPatches((prev) => ({ ...prev, [updated.id]: updated }))
  }

  const openQuickPinModal = (c: EnrichedCustomerHealthRow) => {
    setPinningCustomer(c)
    setPinAddress(c.location.fullAddress || "")
    setPinCity(c.location.city || "")
    setPinState(c.location.state || "")
    setPinPostcode(c.location.postcode || "")
    setPinLat(c.location.latitude)
    setPinLng(c.location.longitude)
    setPinSource(c.location.geocodeSource)
    setPinError("")
  }

  const handleSaveQuickPin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pinningCustomer) return
    setPinSaving(true)
    setPinError("")

    const res = await updateCustomerLocationAction({
      customerId: pinningCustomer.id,
      fullAddress: pinAddress,
      city: pinCity,
      state: pinState,
      postcode: pinPostcode,
      latitude: pinLat,
      longitude: pinLng,
      geocodeSource: pinSource,
    })

    setPinSaving(false)
    if (!res.success) {
      setPinError(res.error || "Failed to save customer location.")
      return
    }

    const lat = res.latitude ?? pinLat
    const lng = res.longitude ?? pinLng

    setCustomerPatches((prev) => ({
      ...prev,
      [pinningCustomer.id]: {
        ...pinningCustomer,
        location: {
          ...pinningCustomer.location,
          fullAddress: pinAddress || pinningCustomer.location.fullAddress,
          city: pinCity || pinningCustomer.location.city,
          state: pinState || pinningCustomer.location.state,
          postcode: pinPostcode || pinningCustomer.location.postcode,
          latitude: lat ?? null,
          longitude: lng ?? null,
          geocodeSource: res.geocodeSource ?? pinSource,
        },
      },
    }))

    setPinningCustomer(null)
    setPanelTab("MAPPED")
    if (lat !== null && lat !== undefined && lng !== null && lng !== undefined) {
      flySeqRef.current += 1
      setFlyCommand({ lat, lng, zoom: 14, seq: flySeqRef.current })
    }
    router.refresh()
  }

  return (
    <div className="-m-4 md:-m-6 h-[calc(100vh-4rem)] flex flex-col bg-slate-100 overflow-hidden">
      {/* Top Control Strip */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 z-20 shrink-0 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPanelOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
            title={isPanelOpen ? "Hide customer list" : "Show customer list"}
          >
            {isPanelOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-cyan-700" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-cyan-700" />
            )}
            <span className="hidden sm:inline">Clients ({filteredCustomers.length})</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          {/* Pillar Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedPillar("ALL")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                selectedPillar === "ALL"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All Pillars
            </button>
            {SERVICE_PILLARS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setSelectedPillar(p.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  selectedPillar === p.key
                    ? "bg-cyan-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p.shortLabel}
              </button>
            ))}
          </div>

          {/* Health Status Filter */}
          <div className="flex flex-wrap items-center gap-1">
            {(["ALL", "CRITICAL", "AT_RISK", "HEALTHY", "DORMANT"] as const).map((status) => {
              const count = healthCounts[status]
              const active = healthFilter === status
              const meta = status !== "ALL" ? HEALTH_STATUS_META[status] : null
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setHealthFilter(status)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {meta && (
                    <span
                      className={`w-2 h-2 rounded-full ${active ? "bg-white" : meta.dotClass}`}
                    />
                  )}
                  <span>{status === "ALL" ? "All" : meta?.label}</span>
                  <span className={active ? "text-slate-300" : "text-slate-400"}>({count})</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Controls: Heatmap Mode & Layer Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(
              [
                { key: "RISK", label: "Risk Glow" },
                { key: "AR", label: "AR Hotspots" },
                { key: "DENSITY", label: "Density" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.key}
                type="button"
                onClick={() => {
                  setHeatmapMode(mode.key)
                  if (!showHeatmap) setShowHeatmap(true)
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  heatmapMode === mode.key && showHeatmap
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowHeatmap((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              showHeatmap
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-white text-slate-500 border-slate-200"
            }`}
            title="Toggle Heatmap Glow Layer"
          >
            <Flame className="h-3.5 w-3.5" />
            Heat
          </button>

          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
              showPins
                ? "bg-cyan-50 text-cyan-800 border-cyan-200"
                : "bg-white text-slate-500 border-slate-200"
            }`}
            title="Toggle Interactive Pins"
          >
            <MapPin className="h-3.5 w-3.5" />
            Pins
          </button>

          <button
            type="button"
            onClick={() =>
              setBasemap((b) =>
                b === "OSM" ? "ENGLISH" : b === "ENGLISH" ? "SATELLITE" : "OSM"
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            title="Switch Basemap Style (Detailed / English / Satellite)"
          >
            <Layers className="h-3.5 w-3.5 text-slate-500" />
            {basemap === "OSM" ? "Detailed" : basemap === "ENGLISH" ? "English" : "Satellite"}
          </button>

          <button
            type="button"
            onClick={() => {
              flySeqRef.current += 1
              setFlyCommand({ lat: 3.9, lng: 102.2, zoom: 6, seq: flySeqRef.current })
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
            title="Reset Malaysia View"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Side Panel + Full Map */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Collapsible Customer List Rail */}
        <AnimatePresence initial={false}>
          {isPanelOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 340, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white border-r border-slate-200 flex flex-col shrink-0 z-20 overflow-hidden shadow-sm max-w-[85vw]"
            >
              <div className="p-3 border-b border-slate-200 space-y-2.5">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search client, city, state, PIC..."
                    className="w-full pl-8.5 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium outline-none focus:border-cyan-600 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPanelTab("MAPPED")}
                    className={`py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer ${
                      panelTab === "MAPPED"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Mapped ({mappedCustomers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelTab("UNMAPPED")}
                    className={`py-1.5 rounded-lg text-[11px] font-black transition cursor-pointer flex items-center justify-center gap-1 ${
                      panelTab === "UNMAPPED"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>Unmapped ({unmappedCustomers.length})</span>
                    {unmappedCustomers.length > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {panelTab === "MAPPED" ? (
                  mappedCustomers.length > 0 ? (
                    mappedCustomers.map((c) => {
                      const diag = c.diagnostic
                      const pillar = getPillarMeta(c.primaryPillar)
                      const healthMeta =
                        HEALTH_STATUS_META[diag.effectiveStatus] || HEALTH_STATUS_META.HEALTHY
                      const isSelected = c.id === drawerCustomerId

                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleSelectCustomer(c)}
                          className={`w-full text-left p-3.5 transition cursor-pointer hover:bg-cyan-50/40 ${
                            isSelected ? "bg-cyan-50/80 border-l-4 border-l-cyan-600" : ""
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 truncate">
                                {c.legalName}
                              </p>
                              <p className="text-[10px] font-mono text-slate-400">
                                {c.customerCode}
                                {c.pic ? ` · ${c.pic}` : ""}
                              </p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black border shrink-0 ${healthMeta.badgeClass}`}
                            >
                              {diag.score} · {healthMeta.label}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-600 mt-1.5 line-clamp-1">
                            {diag.headline}
                          </p>

                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${pillar.badgeClass}`}
                            >
                              {pillar.shortLabel}
                            </span>
                            <span
                              className={`text-[11px] font-mono font-bold ${
                                diag.evidence.metrics.outstandingAr > 0
                                  ? "text-rose-700"
                                  : "text-emerald-700"
                              }`}
                            >
                              {diag.evidence.metrics.outstandingAr > 0
                                ? `AR: ${formatCurrencyMYR(diag.evidence.metrics.outstandingAr)}`
                                : "AR Settled"}
                            </span>
                          </div>

                          {c.location.fullAddress && (
                            <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1 truncate">
                              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate">{c.location.fullAddress}</span>
                            </p>
                          )}
                        </button>
                      )
                    })
                  ) : (
                    <div className="p-8 text-center text-xs text-slate-500">
                      No mapped customers match the active filters.
                    </div>
                  )
                ) : unmappedCustomers.length > 0 ? (
                  unmappedCustomers.map((c) => {
                    const diag = c.diagnostic
                    const healthMeta =
                      HEALTH_STATUS_META[diag.effectiveStatus] || HEALTH_STATUS_META.HEALTHY
                    return (
                      <div key={c.id} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-slate-900 truncate">
                              {c.legalName}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {c.location.fullAddress || "No address recorded"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setDrawerCustomerId(c.id)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black border cursor-pointer shrink-0 ${healthMeta.badgeClass}`}
                          >
                            {healthMeta.label}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {canManageCustomers && (
                            <button
                              type="button"
                              onClick={() => openQuickPinModal(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              <MapPin className="h-3 w-3" />
                              Set Address &amp; Pin
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDrawerCustomerId(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer"
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            Inspect Proof
                          </button>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="p-8 text-center space-y-1.5">
                    <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">All Clients Mapped!</p>
                    <p className="text-[11px] text-slate-500">
                      Every customer in this filter has valid coordinates on the Malaysia heatmap.
                    </p>
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Map Canvas */}
        <div className="flex-1 relative min-w-0 h-full">
          <LeafletHealthMap
            customers={mappedCustomers}
            selectedCustomerId={drawerCustomerId}
            heatmapMode={heatmapMode}
            showHeatmap={showHeatmap}
            showPins={showPins}
            basemap={basemap}
            flyCommand={flyCommand}
            onSelectCustomer={handleSelectCustomer}
          />

          {/* Floating Legend Card */}
          <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl p-3 shadow-lg max-w-xs pointer-events-auto">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1">
                <MapIcon className="h-3 w-3 text-cyan-600" />
                Health Pin Legend
              </span>
              <span className="text-[10px] font-semibold text-slate-400">Click any pin</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-bold text-slate-700">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600 ring-2 ring-rose-200" />
                Critical
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                Needs Attention
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                Healthy
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                Dormant
              </div>
            </div>

            {showHeatmap && (
              <div className="mt-2.5 pt-2 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-500 mb-1">
                  Heatmap:{" "}
                  {heatmapMode === "RISK"
                    ? "Risk & Unhealthy Intensity"
                    : heatmapMode === "AR"
                      ? "Outstanding AR Concentration"
                      : "Client Location Density"}
                </p>
                <div
                  className="h-2 w-full rounded-full"
                  style={{
                    background:
                      heatmapMode === "RISK"
                        ? "linear-gradient(90deg, #10b981, #f59e0b, #f97316, #e11d48)"
                        : heatmapMode === "AR"
                          ? "linear-gradient(90deg, #38bdf8, #f59e0b, #ea580c, #be123c)"
                          : "linear-gradient(90deg, #22d3ee, #0284c7, #4f46e5, #7c3aed)",
                  }}
                />
              </div>
            )}
          </div>

          {/* Unmapped Banner Shortcut if any exist */}
          {unmappedCustomers.length > 0 && !isPanelOpen && (
            <button
              type="button"
              onClick={() => {
                setPanelTab("UNMAPPED")
                setIsPanelOpen(true)
              }}
              className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold shadow-md cursor-pointer hover:bg-amber-100"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              {unmappedCustomers.length} Unmapped Client{unmappedCustomers.length > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>

      {/* Health Diagnostic & Proof Slide-Over Drawer */}
      <HealthDiagnosticDrawer
        customer={drawerCustomer}
        onClose={() => setDrawerCustomerId(null)}
        onCustomerUpdated={handleCustomerUpdated}
        canLogFollowUps={canLogFollowUps}
        hideMapLink={true}
      />

      {/* Quick Set Address & Pin Modal for Unmapped Customers */}
      <AnimatePresence>
        {pinningCustomer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
                <div>
                  <h3 className="text-sm font-black">Pin Customer Location on Map</h3>
                  <p className="text-xs text-slate-300">{pinningCustomer.legalName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPinningCustomer(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveQuickPin} className="p-5 space-y-3.5">
                {pinError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                    {pinError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Address
                  </label>
                  <textarea
                    rows={2}
                    value={pinAddress}
                    onChange={(e) => setPinAddress(e.target.value)}
                    placeholder="e.g. No. 15, Jalan Ampang, 50450 Kuala Lumpur"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                    <input
                      value={pinCity}
                      onChange={(e) => setPinCity(e.target.value)}
                      placeholder="Subang Jaya"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                    <select
                      value={pinState}
                      onChange={(e) => setPinState(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                    >
                      <option value="">Select state</option>
                      {MALAYSIA_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Postcode</label>
                    <input
                      value={pinPostcode}
                      onChange={(e) => setPinPostcode(e.target.value)}
                      placeholder="47500"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <LocationPinPicker
                  fullAddress={pinAddress}
                  city={pinCity}
                  state={pinState}
                  postcode={pinPostcode}
                  latitude={pinLat}
                  longitude={pinLng}
                  onChange={({ latitude, longitude, source }) => {
                    setPinLat(latitude)
                    setPinLng(longitude)
                    setPinSource(source)
                  }}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPinningCustomer(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={pinSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-xs font-bold text-white cursor-pointer"
                  >
                    {pinSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Location
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
