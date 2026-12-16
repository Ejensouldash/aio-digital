"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { X, Pencil, Loader2 } from "lucide-react"
import { updateCustomerAction } from "@/app/actions/sales"
import { SERVICE_PILLARS } from "@/lib/pillars"
import { MALAYSIA_STATES } from "@/lib/geocoding"
import { LocationPinPicker } from "@/components/maps/LocationPinPicker"
import type { EnrichedCustomerHealthRow } from "@/lib/client-health"
import type { ServicePillar } from "@prisma/client"

export function EditCustomerModal({
  customer,
  onClose,
}: {
  customer: EnrichedCustomerHealthRow | null
  onClose: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [legalName, setLegalName] = useState(customer?.legalName || "")
  const tradingName = customer?.tradingName || ""
  const [primaryPillar, setPrimaryPillar] = useState<ServicePillar>(
    (customer?.primaryPillar as ServicePillar) || "LED"
  )
  const [pic, setPic] = useState(customer?.pic || "")
  const [email, setEmail] = useState(customer?.email || "")
  const [phonePrimary, setPhonePrimary] = useState(customer?.phonePrimary || "")
  const [industry, setIndustry] = useState(customer?.industry || "")
  const [creditTermsRaw, setCreditTermsRaw] = useState(customer?.creditTermsRaw || "30 DAYS")
  const [salesRep, setSalesRep] = useState(customer?.salesRep || "")
  const [fullAddress, setFullAddress] = useState(customer?.location.fullAddress || "")
  const [city, setCity] = useState(customer?.location.city || "")
  const [state, setState] = useState(customer?.location.state || "")
  const [postcode, setPostcode] = useState(customer?.location.postcode || "")
  const [latitude, setLatitude] = useState<number | null>(customer?.location.latitude ?? null)
  const [longitude, setLongitude] = useState<number | null>(customer?.location.longitude ?? null)
  const [geocodeSource, setGeocodeSource] = useState<string | null>(
    customer?.location.geocodeSource ?? null
  )

  if (!customer) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    const daysMatch = creditTermsRaw.match(/\d+/)
    const creditTermDays = daysMatch ? parseInt(daysMatch[0], 10) : 30

    const res = await updateCustomerAction({
      customerId: customer.id,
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
      setError(res.error || "Failed to update customer.")
      return
    }

    onClose()
    router.refresh()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Pencil className="h-4 w-4 text-cyan-400" />
            <div>
              <h3 className="text-base font-black">Edit Customer &amp; Map Location</h3>
              <p className="text-xs text-slate-400">
                {customer.customerCode} · {customer.legalName}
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sales PIC</label>
              <input
                value={salesRep}
                onChange={(e) => setSalesRep(e.target.value)}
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
                placeholder="e.g. Lot 3.08, Pavilion KL, 168 Jalan Bukit Bintang, 55100 Kuala Lumpur"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Kuala Lumpur"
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
                  placeholder="55100"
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
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
