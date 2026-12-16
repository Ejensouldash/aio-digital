export const DIGITAL_MODULES = [
  "DASHBOARD",
  "PROJECTS",
  "PROJECTS_APPROVALS",
  "SALES",
  "SALES_CUSTOMERS",
  "SALES_INTAKE",
  "SALES_ORDERS",
  "SALES_COLLECTIONS",
  "USERS",
  "SETTINGS",
] as const

export type DigitalModuleKey = (typeof DIGITAL_MODULES)[number]

export type ServicePillarKey =
  | "LED"
  | "CONTENT_CREATION"
  | "ADVERTISEMENT"
  | "SYSTEM_AIO"
  | "RENTAL"

export const SERVICE_PILLARS: Array<{
  key: ServicePillarKey
  label: string
  shortLabel: string
  description: string
  badgeClass: string
  accentHex: string
}> = [
  {
    key: "LED",
    label: "LED Solutions",
    shortLabel: "LED",
    description: "DOOH LED screens, installations, rentals & airtime slots",
    badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
    accentHex: "#0891b2",
  },
  {
    key: "CONTENT_CREATION",
    label: "Content Creation",
    shortLabel: "Content",
    description: "Video production, reels, photography & social creative retainers",
    badgeClass: "bg-violet-50 text-violet-800 border-violet-200",
    accentHex: "#7c3aed",
  },
  {
    key: "ADVERTISEMENT",
    label: "Advertisement",
    shortLabel: "Ads",
    description: "Meta/TikTok/Google media buying & OOH campaign management",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    accentHex: "#d97706",
  },
  {
    key: "SYSTEM_AIO",
    label: "System AIO",
    shortLabel: "System AIO",
    description: "All-in-One software deployments, custom modules & integrations",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    accentHex: "#059669",
  },
  {
    key: "RENTAL",
    label: "Rental Solutions",
    shortLabel: "Rental",
    description: "LED screen rentals, event AV equipment, staging & short-term leasing",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
    accentHex: "#e11d48",
  },
]

export const PILLAR_MAP: Record<ServicePillarKey, (typeof SERVICE_PILLARS)[number]> = {
  LED: SERVICE_PILLARS[0],
  CONTENT_CREATION: SERVICE_PILLARS[1],
  ADVERTISEMENT: SERVICE_PILLARS[2],
  SYSTEM_AIO: SERVICE_PILLARS[3],
  RENTAL: SERVICE_PILLARS[4],
}

export function getPillarMeta(pillar: string | null | undefined) {
  if (pillar && pillar in PILLAR_MAP) {
    return PILLAR_MAP[pillar as ServicePillarKey]
  }
  return SERVICE_PILLARS[0]
}

export const DIGITAL_UOMS = [
  "PACKAGE",
  "SCREEN",
  "MONTH",
  "DAY",
  "VIDEO",
  "CAMPAIGN",
  "SYSTEM",
  "MODULE",
  "LOT",
  "UNIT",
] as const

export const DIGITAL_BQ_CATEGORIES = [
  "LED HARDWARE & RIGGING",
  "EQUIPMENT & LED RENTAL",
  "DOOH AIRTIME & SCREEN SLOT",
  "CONTENT PRODUCTION & SHOOT",
  "DESIGN & MOTION GRAPHICS",
  "AD MEDIA BUY & PLACEMENT",
  "SYSTEM DEVELOPMENT & API",
  "CLOUD HOSTING & SUPPORT",
  "INSTALLATION & LOGISTICS",
  "CONTINGENCIES & MANAGEMENT",
] as const

export const DIGITAL_DELAY_PRESETS = [
  "Pending Client Content / Brand Asset Approval",
  "LED Hardware / Panel Delivery Lead Time",
  "Client Revision Request / Scope Adjustment",
  "Ad Platform Compliance & Review Hold",
  "Third-Party API / Integration Dependency",
  "Site Access / Mall Management Permit Clearance",
] as const

export const HEALTH_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; dotClass: string }
> = {
  HEALTHY: {
    label: "Healthy",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  AT_RISK: {
    label: "Needs Attention",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
  },
  CRITICAL: {
    label: "Critical Follow-Up",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
  DORMANT: {
    label: "Dormant",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    dotClass: "bg-slate-400",
  },
}
