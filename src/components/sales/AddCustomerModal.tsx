"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { X, UserPlus, Loader2 } from "lucide-react"
import { createCustomerAction } from "@/app/actions/sales"
import { SERVICE_PILLARS } from "@/lib/pillars"
import { MALAYSIA_STATES } from "@/lib/geocoding"
import { LocationPinPicker } from "@/components/maps/LocationPinPicker"
import type { ServicePillar } from "@prisma/client"

export function AddCustomerModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [legalName, setLegalName] = useState("")
  const [tradingName, setTradingName] = useState("")
  const [primaryPillar, setPrimaryPillar] = useState<ServicePillar>("LED")
  const [pic, setPic] = useState("")
  const [email, setEmail] = useState("")
  const [phonePrimary, setPhonePrimary] = useState("")
  const [industry, setIndustry] = useState("")
  const [creditTermsRaw, setCreditTermsRaw] = useState("30 DAYS")
  const [salesRep, setSalesRep] = useState("")
  const [fullAddress, setFullAddress] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [postcode, setPostcode] = useState("")
  const [latitude, setLatitude] = useState<number | null>(null)
  const [longitude, setLongitude] = useState<number | null>(null)
  const [geocodeSource, setGeocodeSource] = useState<string | null>(null)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    const daysMatch = creditTermsRaw.match(/\d+/)
    const creditTermDays = daysMatch ? parseInt(daysMatch[0], 10) : 30

    const res = await createCustomerAction({
      legalName,
      tradingName,
      primaryPillar,
      pic,
      email,
      phonePrimary,
      industry,
      creditTermsRaw,
      creditTermDays,
      salesRep,
      fullAddress,
      city,
      state,
      postcode,
      latitude,
      longitude,
      geocodeSource,
    })

    setLoading(false)
    if (!res.success) {
      setError(res.error || "Failed to add customer.")
      return
    }

    setLegalName("")
    setTradingName("")
    setPic("")
    setEmail("")
    setPhonePrimary("")
    setFullAddress("")
    setCity("")
    setState("")
    setPostcode("")
    setLatitude(null)
    setLongitude(null)
    setGeocodeSource(null)
    onClose()
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-cyan-400" />
            <div>
              <h3 className="text-base font-black">Add New Digital Customer</h3>
              <p className="text-xs text-slate-400">
                Customer code auto-generated · Address auto-geocodes for Heatmap
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Company / Client Name <span className="text-rose-500">*</span>
              </label>
              <input
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="e.g. Apex Retail Sdn Bhd"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Primary Service Pillar
              </label>
              <select
                value={primaryPillar}
                onChange={(e) => setPrimaryPillar(e.target.value as ServicePillar)}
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
              <label className="block text-xs font-bold text-slate-700 mb-1">PIC Name</label>
              <input
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                placeholder="Contact person"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone / WhatsApp
              </label>
              <input
                value={phonePrimary}
                onChange={(e) => setPhonePrimary(e.target.value)}
                placeholder="012-3456789"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="billing@client.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Credit Terms</label>
              <select
                value={creditTermsRaw}
                onChange={(e) => setCreditTermsRaw(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
              >
                <option value="COD">COD / Prepayment</option>
                <option value="7 DAYS">7 DAYS</option>
                <option value="14 DAYS">14 DAYS</option>
                <option value="30 DAYS">30 DAYS</option>
                <option value="60 DAYS">60 DAYS</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Industry</label>
              <input
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="F&B / Property / Retail / Corporate"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sales PIC</label>
              <input
                value={salesRep}
                onChange={(e) => setSalesRep(e.target.value)}
                placeholder="Account manager"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Billing / Site Address
              </label>
              <textarea
                rows={2}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g. No. 28, Jalan SS 15/4D, Subang Jaya, 47500 Selangor"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Subang Jaya"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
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
                  value={postcode}
                  onChange={(e) => setPostcode(e.target.value)}
                  placeholder="47500"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <LocationPinPicker
              fullAddress={fullAddress}
              city={city}
              state={state}
              postcode={postcode}
              latitude={latitude}
              longitude={longitude}
              onChange={({ latitude: lat, longitude: lng, source }) => {
                setLatitude(lat)
                setLongitude(lng)
                setGeocodeSource(source)
              }}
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
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create Customer
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
