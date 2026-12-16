"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { MapPin, Search, Loader2, Trash2 } from "lucide-react"
import { geocodeAddressPreviewAction } from "@/app/actions/sales"

const LocationPinPickerMap = dynamic(
  () => import("./LocationPinPickerMap").then((m) => m.LocationPinPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-52 rounded-xl border border-slate-200 bg-slate-100 flex items-center justify-center text-xs text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin mr-2 text-cyan-600" />
        Loading interactive map...
      </div>
    ),
  }
)

export function LocationPinPicker({
  fullAddress,
  city,
  state,
  postcode,
  latitude,
  longitude,
  onChange,
}: {
  fullAddress?: string
  city?: string
  state?: string
  postcode?: string
  latitude: number | null
  longitude: number | null
  onChange: (coords: {
    latitude: number | null
    longitude: number | null
    source: string | null
  }) => void
}) {
  const [locating, setLocating] = useState(false)
  const [statusMsg, setStatusMsg] = useState("")
  const [isError, setIsError] = useState(false)

  const handleLocateAddress = async () => {
    setLocating(true)
    setStatusMsg("")
    setIsError(false)
    const res = await geocodeAddressPreviewAction({
      fullAddress,
      city,
      state,
      postcode,
    })
    setLocating(false)
    if (!res.success || !("latitude" in res)) {
      setIsError(true)
      setStatusMsg(res.error || "Could not locate address.")
      return
    }
    onChange({
      latitude: res.latitude,
      longitude: res.longitude,
      source: res.source,
    })
    setStatusMsg(
      res.source === "FALLBACK_CITY"
        ? `Matched area centroid (${res.displayName}) — drag pin to exact building.`
        : `Located: ${res.displayName}`
    )
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <MapPin className="h-3.5 w-3.5 text-cyan-600" />
          <span>Map Pin Location</span>
          {latitude !== null && longitude !== null ? (
            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
              {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </span>
          ) : (
            <span className="text-[10px] font-semibold text-slate-400">
              Auto-geocodes on save, or click map to pin
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleLocateAddress}
            disabled={locating}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold transition cursor-pointer disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Search className="h-3 w-3" />
            )}
            Locate Address
          </button>
          {latitude !== null && longitude !== null && (
            <button
              type="button"
              onClick={() => {
                onChange({ latitude: null, longitude: null, source: null })
                setStatusMsg("")
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-[11px] font-bold text-slate-600 transition cursor-pointer"
              title="Clear pin"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <p className={`text-[11px] font-semibold ${isError ? "text-rose-600" : "text-cyan-800"}`}>
          {statusMsg}
        </p>
      )}

      <LocationPinPickerMap
        latitude={latitude}
        longitude={longitude}
        onPick={(lat, lng) => {
          onChange({ latitude: lat, longitude: lng, source: "MANUAL_PIN" })
          setIsError(false)
          setStatusMsg("Manual pin placed — drag marker or click elsewhere to adjust.")
        }}
      />
    </div>
  )
}
