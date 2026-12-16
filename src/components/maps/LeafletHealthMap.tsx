"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import type { ClientHealthKey, EnrichedCustomerHealthRow } from "@/lib/client-health"
import { getPillarMeta, HEALTH_STATUS_META } from "@/lib/pillars"
import { formatCurrencyMYR } from "@/lib/dateTime"

export type HeatmapMode = "RISK" | "AR" | "DENSITY"
export type BasemapStyle = "OSM" | "ENGLISH" | "SATELLITE"

const MALAYSIA_CENTER: [number, number] = [3.9, 102.2]
const MALAYSIA_ZOOM = 6

const PIN_COLORS: Record<ClientHealthKey, { fill: string; border: string; glow: string }> = {
  CRITICAL: { fill: "#e11d48", border: "#ffffff", glow: "rgba(225, 29, 72, 0.45)" },
  AT_RISK: { fill: "#d97706", border: "#ffffff", glow: "rgba(217, 119, 6, 0.4)" },
  HEALTHY: { fill: "#059669", border: "#ffffff", glow: "rgba(5, 150, 105, 0.35)" },
  DORMANT: { fill: "#64748b", border: "#ffffff", glow: "rgba(100, 116, 139, 0.35)" },
}

const HEAT_GRADIENTS: Record<HeatmapMode, Record<number, string>> = {
  RISK: {
    0.15: "#10b981",
    0.45: "#f59e0b",
    0.75: "#f97316",
    1.0: "#e11d48",
  },
  AR: {
    0.2: "#38bdf8",
    0.5: "#f59e0b",
    0.8: "#ea580c",
    1.0: "#be123c",
  },
  DENSITY: {
    0.2: "#22d3ee",
    0.5: "#0284c7",
    0.8: "#4f46e5",
    1.0: "#7c3aed",
  },
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function LeafletHealthMap({
  customers,
  selectedCustomerId,
  heatmapMode,
  showHeatmap,
  showPins,
  basemap,
  flyCommand,
  onSelectCustomer,
}: {
  customers: EnrichedCustomerHealthRow[]
  selectedCustomerId: string | null
  heatmapMode: HeatmapMode
  showHeatmap: boolean
  showPins: boolean
  basemap: BasemapStyle
  flyCommand: { lat: number; lng: number; zoom: number; seq: number } | null
  onSelectCustomer: (customer: EnrichedCustomerHealthRow) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const basemapGroupRef = useRef<L.LayerGroup | null>(null)
  const heatLayerRef = useRef<L.HeatLayer | null>(null)
  const markerGroupRef = useRef<L.LayerGroup | null>(null)
  const heatPluginReadyRef = useRef(false)
  const hasAutoFittedRef = useRef(false)
  const onSelectRef = useRef(onSelectCustomer)

  useEffect(() => {
    onSelectRef.current = onSelectCustomer
  }, [onSelectCustomer])

  // Initialize Leaflet map + load leaflet.heat plugin safely in browser
  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const map = L.map(el, {
      center: MALAYSIA_CENTER,
      zoom: MALAYSIA_ZOOM,
      minZoom: 2,
      worldCopyJump: true,
      zoomControl: false,
    })

    L.control.zoom({ position: "bottomright" }).addTo(map)
    basemapGroupRef.current = L.layerGroup().addTo(map)
    markerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    let cancelled = false
    const loadHeatPlugin = async () => {
      try {
        ;(window as unknown as { L?: typeof L }).L = L
        await import("leaflet.heat")
        if (!cancelled) {
          heatPluginReadyRef.current = true
          // Trigger resize/paint
          map.invalidateSize()
        }
      } catch {
        // Fallback gracefully if heat plugin cannot load
      }
    }
    loadHeatPlugin()

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize()
    })
    resizeObserver.observe(el)

    return () => {
      cancelled = true
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      basemapGroupRef.current = null
      heatLayerRef.current = null
      markerGroupRef.current = null
    }
  }, [])

  // Swap basemap tiles (100% keyless Detailed OSM / English Esri / Satellite)
  useEffect(() => {
    const map = mapRef.current
    const basemapGroup = basemapGroupRef.current
    if (!map || !basemapGroup) return

    basemapGroup.clearLayers()

    if (basemap === "OSM") {
      // Smart Auto-Zoom Hybrid: formal English country/region labels at zoom 2–10,
      // switching seamlessly to hyper-detailed OpenStreetMap building names at zoom 11–19
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri &amp; OpenStreetMap contributors",
          minZoom: 2,
          maxZoom: 10,
        }
      ).addTo(basemapGroup)

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        minZoom: 11,
        maxZoom: 19,
      }).addTo(basemapGroup)
    } else if (basemap === "ENGLISH") {
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri",
          maxZoom: 19,
        }
      ).addTo(basemapGroup)
    } else {
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles &copy; Esri &mdash; Imagery",
          maxZoom: 19,
        }
      ).addTo(basemapGroup)

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "",
          maxZoom: 19,
        }
      ).addTo(basemapGroup)
    }
  }, [basemap])

  // Sync pins + heatmap layer whenever customers, filters, or toggles change
  useEffect(() => {
    const map = mapRef.current
    const markerGroup = markerGroupRef.current
    if (!map || !markerGroup) return

    markerGroup.clearLayers()

    const mapped = customers.filter(
      (c) => c.location.latitude !== null && c.location.longitude !== null
    )

    // 1. Render Interactive Color-Coded Pins
    if (showPins) {
      for (const c of mapped) {
        const lat = c.location.latitude!
        const lng = c.location.longitude!
        const status = c.diagnostic.effectiveStatus
        const colors = PIN_COLORS[status] || PIN_COLORS.HEALTHY
        const isSelected = c.id === selectedCustomerId
        const isCritical = status === "CRITICAL"
        const size = isSelected ? 34 : isCritical ? 30 : 26

        const html = `
          <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
            ${
              isCritical
                ? `<span class="bo2-critical-pulse" style="position:absolute;inset:-4px;border-radius:9999px;background:${colors.fill};"></span>`
                : ""
            }
            <div style="
              position:relative;
              width:${size}px;
              height:${size}px;
              border-radius:9999px;
              background:${colors.fill};
              border:${isSelected ? "3px solid #0f172a" : `2.5px solid ${colors.border}`};
              box-shadow:0 4px 12px ${colors.glow};
              display:flex;
              align-items:center;
              justify-content:center;
              color:#ffffff;
              font-weight:900;
              font-size:${isSelected ? "11px" : "10px"};
              font-family:ui-monospace,SFMono-Regular,Menlo,monospace;
              transform:${isSelected ? "scale(1.12)" : "scale(1)"};
              transition:transform 0.18s ease;
            ">${c.diagnostic.score}</div>
          </div>
        `

        const icon = L.divIcon({
          className: "bo2-health-pin-container",
          html,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        })

        const pillar = getPillarMeta(c.primaryPillar)
        const healthMeta = HEALTH_STATUS_META[status] || HEALTH_STATUS_META.HEALTHY
        const arText =
          c.diagnostic.evidence.metrics.outstandingAr > 0
            ? formatCurrencyMYR(c.diagnostic.evidence.metrics.outstandingAr)
            : "Settled"

        const tooltipHtml = `
          <div style="min-width:190px;max-width:250px;font-family:Inter,Arial,sans-serif;padding:2px;">
            <div style="font-weight:800;font-size:12px;color:#0f172a;margin-bottom:2px;">${escapeHtml(c.legalName)}</div>
            <div style="font-size:10px;color:#475569;margin-bottom:4px;">
              <strong>${escapeHtml(healthMeta.label)}</strong> · Score ${c.diagnostic.score}/100 · ${escapeHtml(pillar.shortLabel)}
            </div>
            <div style="font-size:10px;color:#334155;">
              AR: <strong>${escapeHtml(arText)}</strong>
            </div>
            ${
              c.location.fullAddress
                ? `<div style="font-size:10px;color:#64748b;margin-top:3px;white-space:normal;line-height:1.3;">${escapeHtml(c.location.fullAddress)}</div>`
                : ""
            }
            <div style="font-size:9px;color:#0891b2;font-weight:700;margin-top:4px;">Click pin for full health proof →</div>
          </div>
        `

        const marker = L.marker([lat, lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : isCritical ? 500 : 100,
        })

        marker.bindTooltip(tooltipHtml, {
          direction: "top",
          offset: [0, -14],
          opacity: 0.98,
        })

        marker.on("click", () => {
          onSelectRef.current(c)
        })

        marker.addTo(markerGroup)
      }
    }

    // 2. Render Thermal Heatmap Layer (leaflet.heat)
    const renderHeat = () => {
      if (heatLayerRef.current) {
        heatLayerRef.current.remove()
        heatLayerRef.current = null
      }

      if (!showHeatmap || mapped.length === 0) return

      const heatFn = (L as unknown as { heatLayer?: typeof L.heatLayer }).heatLayer
      if (!heatFn) return

      const maxAr = Math.max(
        1000,
        ...mapped.map((c) => c.diagnostic.evidence.metrics.outstandingAr)
      )

      const points: Array<[number, number, number]> = mapped.map((c) => {
        const lat = c.location.latitude!
        const lng = c.location.longitude!
        const status = c.diagnostic.effectiveStatus

        let weight = 0.5
        if (heatmapMode === "RISK") {
          weight =
            status === "CRITICAL"
              ? 1.0
              : status === "AT_RISK"
                ? 0.72
                : status === "DORMANT"
                  ? 0.42
                  : 0.22
        } else if (heatmapMode === "AR") {
          const ar = c.diagnostic.evidence.metrics.outstandingAr
          weight = ar > 0 ? Math.max(0.35, Math.min(1.0, ar / maxAr)) : 0.12
        } else {
          weight = 0.75
        }

        return [lat, lng, weight]
      })

      heatLayerRef.current = heatFn(points, {
        radius: 46,
        blur: 32,
        maxZoom: 13,
        minOpacity: 0.35,
        gradient: HEAT_GRADIENTS[heatmapMode],
      }).addTo(map)
    }

    if (heatPluginReadyRef.current) {
      renderHeat()
    } else {
      const retry = setTimeout(renderHeat, 250)
      return () => clearTimeout(retry)
    }

    // Fit map bounds once on initial load if there are mapped pins and no explicit flyCommand yet
    if (!hasAutoFittedRef.current && mapped.length > 0 && !flyCommand) {
      hasAutoFittedRef.current = true
      if (mapped.length === 1) {
        map.setView([mapped[0].location.latitude!, mapped[0].location.longitude!], 12)
      } else {
        const bounds = L.latLngBounds(
          mapped.map((c) => [c.location.latitude!, c.location.longitude!] as [number, number])
        )
        map.fitBounds(bounds, { padding: [70, 70], maxZoom: 12 })
      }
    }
  }, [customers, selectedCustomerId, heatmapMode, showHeatmap, showPins, flyCommand])

  // Handle explicit flyTo commands (side panel click, ?customer=..., reset view)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !flyCommand) return
    hasAutoFittedRef.current = true
    map.flyTo([flyCommand.lat, flyCommand.lng], flyCommand.zoom, {
      duration: 0.85,
    })
  }, [flyCommand])

  return <div ref={containerRef} className="w-full h-full bg-slate-100" />
}
