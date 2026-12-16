export interface GeocodeResult {
  latitude: number
  longitude: number
  displayName: string
  source: "NOMINATIM" | "FALLBACK_CITY"
}

export const MALAYSIA_STATES = [
  "W.P. Kuala Lumpur",
  "Selangor",
  "Johor",
  "Pulau Pinang",
  "Perak",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Kedah",
  "Kelantan",
  "Terengganu",
  "Perlis",
  "Sabah",
  "Sarawak",
  "W.P. Putrajaya",
  "W.P. Labuan",
] as const

const MALAYSIA_CITY_CENTROIDS: Array<{ keywords: string[]; lat: number; lng: number; label: string }> = [
  { keywords: ["bukit bintang", "pavilion"], lat: 3.149, lng: 101.7133, label: "Bukit Bintang, Kuala Lumpur" },
  { keywords: ["sri hartamas", "hartamas", "plaza damas"], lat: 3.1628, lng: 101.6562, label: "Sri Hartamas, Kuala Lumpur" },
  { keywords: ["bangsar"], lat: 3.1292, lng: 101.6784, label: "Bangsar, Kuala Lumpur" },
  { keywords: ["mont kiara"], lat: 3.1714, lng: 101.6528, label: "Mont Kiara, Kuala Lumpur" },
  { keywords: ["cheras"], lat: 3.0972, lng: 101.7378, label: "Cheras, Kuala Lumpur" },
  { keywords: ["kepong"], lat: 3.214, lng: 101.6356, label: "Kepong, Kuala Lumpur" },
  { keywords: ["kuala lumpur", "klcc"], lat: 3.139, lng: 101.6869, label: "Kuala Lumpur" },
  { keywords: ["subang jaya", "ss15", "ss 15", "usj"], lat: 3.0761, lng: 101.5882, label: "Subang Jaya, Selangor" },
  { keywords: ["petaling jaya", "damansara", "bandar utama"], lat: 3.1279, lng: 101.5945, label: "Petaling Jaya, Selangor" },
  { keywords: ["shah alam"], lat: 3.0733, lng: 101.5185, label: "Shah Alam, Selangor" },
  { keywords: ["puchong"], lat: 3.022, lng: 101.6168, label: "Puchong, Selangor" },
  { keywords: ["klang"], lat: 3.0449, lng: 101.4456, label: "Klang, Selangor" },
  { keywords: ["cyberjaya"], lat: 2.9213, lng: 101.6559, label: "Cyberjaya, Selangor" },
  { keywords: ["putrajaya"], lat: 2.9264, lng: 101.6964, label: "Putrajaya" },
  { keywords: ["kajang", "bangi"], lat: 2.9935, lng: 101.7874, label: "Kajang, Selangor" },
  { keywords: ["selangor"], lat: 3.0738, lng: 101.5183, label: "Selangor" },
  { keywords: ["iskandar puteri", "medini", "nusajaya"], lat: 1.4226, lng: 103.6352, label: "Iskandar Puteri, Johor" },
  { keywords: ["johor bahru", "skudai", "tebrau"], lat: 1.4927, lng: 103.7414, label: "Johor Bahru, Johor" },
  { keywords: ["johor"], lat: 1.4927, lng: 103.7414, label: "Johor" },
  { keywords: ["george town", "georgetown", "bayan lepas", "penang", "pulau pinang"], lat: 5.4141, lng: 100.3288, label: "Pulau Pinang" },
  { keywords: ["butterworth", "seberang perai"], lat: 5.3991, lng: 100.3638, label: "Butterworth, Pulau Pinang" },
  { keywords: ["ipoh", "perak"], lat: 4.5975, lng: 101.0901, label: "Ipoh, Perak" },
  { keywords: ["melaka", "malacca"], lat: 2.1896, lng: 102.2501, label: "Melaka" },
  { keywords: ["seremban", "nilai", "negeri sembilan"], lat: 2.7258, lng: 101.9424, label: "Seremban, Negeri Sembilan" },
  { keywords: ["kuantan", "pahang"], lat: 3.8077, lng: 103.326, label: "Kuantan, Pahang" },
  { keywords: ["alor setar", "sungai petani", "kedah"], lat: 6.1248, lng: 100.3678, label: "Alor Setar, Kedah" },
  { keywords: ["kota bharu", "kelantan"], lat: 6.1254, lng: 102.2381, label: "Kota Bharu, Kelantan" },
  { keywords: ["kuala terengganu", "terengganu"], lat: 5.3117, lng: 103.1324, label: "Kuala Terengganu, Terengganu" },
  { keywords: ["kangar", "perlis"], lat: 6.4414, lng: 100.1986, label: "Kangar, Perlis" },
  { keywords: ["kota kinabalu", "sabah"], lat: 5.9804, lng: 116.0735, label: "Kota Kinabalu, Sabah" },
  { keywords: ["kuching", "sarawak"], lat: 1.5533, lng: 110.3592, label: "Kuching, Sarawak" },
  { keywords: ["miri"], lat: 4.3995, lng: 113.9914, label: "Miri, Sarawak" },
  { keywords: ["labuan"], lat: 5.2831, lng: 115.2308, label: "Labuan" },
]

function stripUnitPrefix(addr: string): string {
  // Malaysian addresses often start with "Lot 3.08,", "No. 28,", "Level 12,", "Suite 8-02,", "Tingkat 3,"
  return addr
    .replace(
      /^(?:no\.?\s*[\w/-]+|lot\s*[\w./-]+|suite\s*[\w./-]+|level\s*[\w./-]+|tingkat\s*[\w./-]+|unit\s*[\w./-]+)\s*,?\s*/i,
      ""
    )
    .trim()
}

async function queryNominatim(query: string): Promise<GeocodeResult | null> {
  const trimmed = query.trim()
  if (!trimmed) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search")
    url.searchParams.set("format", "json")
    url.searchParams.set("limit", "1")
    url.searchParams.set("countrycodes", "my")
    url.searchParams.set("q", trimmed)

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "BubblesO2DigitalAIO/1.0 (client-health-heatmap)",
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    })

    if (!res.ok) return null
    const data = (await res.json()) as Array<{
      lat?: string
      lon?: string
      display_name?: string
    }>

    const first = data?.[0]
    if (!first?.lat || !first?.lon) return null

    const lat = parseFloat(first.lat)
    const lng = parseFloat(first.lon)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null

    return {
      latitude: Math.round(lat * 1_000_000) / 1_000_000,
      longitude: Math.round(lng * 1_000_000) / 1_000_000,
      displayName: first.display_name || trimmed,
      source: "NOMINATIM",
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

function matchCentroidFallback(text: string): GeocodeResult | null {
  const lower = text.toLowerCase()
  for (const entry of MALAYSIA_CITY_CENTROIDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return {
        latitude: entry.lat,
        longitude: entry.lng,
        displayName: entry.label,
        source: "FALLBACK_CITY",
      }
    }
  }
  return null
}

export async function geocodeMalaysiaAddress(input: {
  fullAddress?: string | null
  city?: string | null
  state?: string | null
  postcode?: string | null
  country?: string | null
}): Promise<GeocodeResult | null> {
  const full = (input.fullAddress || "").trim()
  const city = (input.city || "").trim()
  const state = (input.state || "").trim()
  const postcode = (input.postcode || "").trim()

  const candidates: string[] = []

  if (full) {
    const withCountry = /malaysia/i.test(full) ? full : `${full}, Malaysia`
    candidates.push(withCountry)

    const stripped = stripUnitPrefix(full)
    if (stripped && stripped !== full) {
      candidates.push(/malaysia/i.test(stripped) ? stripped : `${stripped}, Malaysia`)
    }
  }

  const structuredParts = [postcode, city, state, "Malaysia"].filter(Boolean)
  if (structuredParts.length >= 2) {
    candidates.push(structuredParts.join(", "))
  }

  // Extract 5-digit Malaysian postcode from fullAddress if structured fields are blank
  if (!postcode && full) {
    const pm = full.match(/\b(\d{5})\b/)
    if (pm) {
      candidates.push(`${pm[1]}, Malaysia`)
    }
  }

  const seen = new Set<string>()
  for (const candidate of candidates) {
    const key = candidate.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const hit = await queryNominatim(candidate)
    if (hit) return hit
  }

  const combinedText = [full, city, state].filter(Boolean).join(" ")
  if (combinedText) {
    return matchCentroidFallback(combinedText)
  }

  return null
}
