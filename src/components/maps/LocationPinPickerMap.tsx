"use client"

import { useEffect, useRef } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

const DEFAULT_MY_CENTER: [number, number] = [3.139, 101.6869]

export function LocationPinPickerMap({
  latitude,
  longitude,
  onPick,
}: {
  latitude: number | null
  longitude: number | null
  onPick: (lat: number, lng: number) => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    const el = containerRef.current
    if (!el || mapRef.current) return

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null ? [latitude, longitude] : DEFAULT_MY_CENTER
    const initialZoom = latitude !== null && longitude !== null ? 14 : 6

    const map = L.map(el, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 2,
      worldCopyJump: true,
      zoomControl: true,
    })

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &amp; OpenStreetMap contributors",
        minZoom: 2,
        maxZoom: 10,
      }
    ).addTo(map)

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      minZoom: 11,
      maxZoom: 19,
    }).addTo(map)

    map.on("click", (e: L.LeafletMouseEvent) => {
      const lat = Math.round(e.latlng.lat * 1_000_000) / 1_000_000
      const lng = Math.round(e.latlng.lng * 1_000_000) / 1_000_000
      onPickRef.current(lat, lng)
    })

    mapRef.current = map

    // Fix tile layout when mounted inside animated modals
    const resizeTimer = setTimeout(() => {
      map.invalidateSize()
    }, 150)

    return () => {
      clearTimeout(resizeTimer)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (latitude === null || longitude === null) {
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      return
    }

    const pinIcon = L.divIcon({
      className: "bo2-picker-pin-wrapper",
      html: `<div style="width:22px;height:22px;border-radius:9999px;background:#0891b2;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(8,145,178,0.45);cursor:grab;"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    })

    if (!markerRef.current) {
      const marker = L.marker([latitude, longitude], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map)

      marker.on("dragend", () => {
        const pos = marker.getLatLng()
        onPickRef.current(
          Math.round(pos.lat * 1_000_000) / 1_000_000,
          Math.round(pos.lng * 1_000_000) / 1_000_000
        )
      })

      markerRef.current = marker
    } else {
      markerRef.current.setLatLng([latitude, longitude])
    }

    map.flyTo([latitude, longitude], Math.max(map.getZoom(), 14), { duration: 0.6 })
  }, [latitude, longitude])

  return (
    <div
      ref={containerRef}
      className="w-full h-52 rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
    />
  )
}
