import { prisma } from "@/lib/prisma"
import type { ServicePillarKey } from "@/lib/pillars"

export interface DigitalSkuDefinition {
  sku: string
  name: string
  pillar: ServicePillarKey
  category: string
  defaultPrice: number
  uom: string
  description: string
}

export const DEFAULT_DIGITAL_SKUS: DigitalSkuDefinition[] = [
  {
    sku: "LED-RENT-DAY",
    name: "LED Screen Rental (Event / Day)",
    pillar: "LED",
    category: "LED Rental",
    defaultPrice: 3500,
    uom: "DAY",
    description: "Outdoor/Indoor modular LED screen rental with technician",
  },
  {
    sku: "LED-AD-SLOT-MTH",
    name: "DOOH LED Billboard Slot (Monthly)",
    pillar: "LED",
    category: "DOOH Airtime",
    defaultPrice: 4800,
    uom: "MONTH",
    description: "15-second loop rotation on prime digital LED billboard",
  },
  {
    sku: "LED-INSTALL-PKG",
    name: "Turnkey LED Display Installation",
    pillar: "LED",
    category: "LED Hardware",
    defaultPrice: 28000,
    uom: "PACKAGE",
    description: "Supply, structural rigging, controller setup & commissioning",
  },
  {
    sku: "CNT-REEL-PKG",
    name: "Short-Form Video Pack (4 Reels)",
    pillar: "CONTENT_CREATION",
    category: "Video Production",
    defaultPrice: 3200,
    uom: "PACKAGE",
    description: "Concept, shoot, editing & color grading for 4 vertical reels",
  },
  {
    sku: "CNT-CORP-VID",
    name: "Corporate / Brand Hero Video",
    pillar: "CONTENT_CREATION",
    category: "Video Production",
    defaultPrice: 8500,
    uom: "VIDEO",
    description: "Full-day production crew, script, voiceover & motion graphics",
  },
  {
    sku: "CNT-DESIGN-MTH",
    name: "Monthly Social Content Retainer",
    pillar: "CONTENT_CREATION",
    category: "Creative Retainer",
    defaultPrice: 2800,
    uom: "MONTH",
    description: "12 branded posts + copywriting + monthly content calendar",
  },
  {
    sku: "ADS-META-MGT",
    name: "Meta & TikTok Ads Management",
    pillar: "ADVERTISEMENT",
    category: "Performance Ads",
    defaultPrice: 2500,
    uom: "MONTH",
    description: "Campaign setup, audience testing, pixel tracking & reporting",
  },
  {
    sku: "ADS-GOOGLE-MGT",
    name: "Google Search & Display Retainer",
    pillar: "ADVERTISEMENT",
    category: "Performance Ads",
    defaultPrice: 2200,
    uom: "MONTH",
    description: "Keyword strategy, landing optimization & conversion tracking",
  },
  {
    sku: "ADS-OOH-CAMP",
    name: "Multi-Site DOOH Campaign Blast",
    pillar: "ADVERTISEMENT",
    category: "OOH Media Buy",
    defaultPrice: 12000,
    uom: "CAMPAIGN",
    description: "Synchronized 4-week digital billboard blitz across key zones",
  },
  {
    sku: "SYS-AIO-SETUP",
    name: "System AIO Core Deployment",
    pillar: "SYSTEM_AIO",
    category: "System Deployment",
    defaultPrice: 15000,
    uom: "SYSTEM",
    description: "Core AIO platform setup, database provisioning & team training",
  },
  {
    sku: "SYS-CUSTOM-MOD",
    name: "Custom AIO Module & Integration",
    pillar: "SYSTEM_AIO",
    category: "Custom Engineering",
    defaultPrice: 6500,
    uom: "MODULE",
    description: "Bespoke workflow module, dashboard or third-party API sync",
  },
  {
    sku: "SYS-MAINT-MTH",
    name: "System AIO Hosting & Support",
    pillar: "SYSTEM_AIO",
    category: "Managed Support",
    defaultPrice: 1200,
    uom: "MONTH",
    description: "Cloud hosting, backups, security updates & SLA support",
  },
  {
    sku: "RNT-LED-EVENT",
    name: "Modular LED Screen Event Rental",
    pillar: "RENTAL",
    category: "Event Rental",
    defaultPrice: 3800,
    uom: "DAY",
    description: "Indoor/outdoor P2.6/P3.9 LED wall rental with rigging & onsite crew",
  },
  {
    sku: "RNT-AV-PKG",
    name: "Event AV & Digital Signage Rental Package",
    pillar: "RENTAL",
    category: "Equipment Rental",
    defaultPrice: 2500,
    uom: "DAY",
    description: "Digital totems, audio switcher, lighting & short-term event leasing",
  },
]

export async function ensureDefaultSkuMasterPrices() {
  const count = await prisma.skuMasterPrice.count()
  if (count > 0) return

  for (const def of DEFAULT_DIGITAL_SKUS) {
    await prisma.skuMasterPrice.upsert({
      where: { sku: def.sku },
      create: {
        sku: def.sku,
        name: def.name,
        pillar: def.pillar,
        category: def.category,
        description: def.description,
        defaultPrice: def.defaultPrice,
        uom: def.uom,
        currency: "MYR",
        isActive: true,
      },
      update: {},
    })
  }
}

export async function getAllActiveSkus() {
  await ensureDefaultSkuMasterPrices()
  const skus = await prisma.skuMasterPrice.findMany({
    where: { isActive: true },
    orderBy: [{ pillar: "asc" }, { sku: "asc" }],
  })
  return skus.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    pillar: p.pillar as ServicePillarKey,
    category: p.category || "Digital Service",
    description: p.description || "",
    defaultPrice: Number(p.defaultPrice),
    uom: p.uom,
    currency: p.currency,
    isActive: p.isActive,
  }))
}

export async function getResolvedCustomerPricing(customerId: string) {
  await ensureDefaultSkuMasterPrices()

  const [masterPrices, customerPrices] = await Promise.all([
    prisma.skuMasterPrice.findMany({
      where: { isActive: true },
      orderBy: [{ pillar: "asc" }, { sku: "asc" }],
    }),
    prisma.customerSkuPrice.findMany({ where: { customerId } }),
  ])

  const customMap = new Map(customerPrices.map((cp) => [cp.sku, Number(cp.unitPrice)]))

  return masterPrices.map((mp) => {
    const custom = customMap.get(mp.sku)
    const isCustom = custom !== undefined
    return {
      sku: mp.sku,
      name: mp.name,
      pillar: mp.pillar as ServicePillarKey,
      uom: mp.uom,
      currency: mp.currency,
      category: mp.category || "Digital Service",
      defaultPrice: Number(mp.defaultPrice),
      customerPrice: isCustom ? custom : Number(mp.defaultPrice),
      isCustom,
    }
  })
}

export async function resolveSkuPrice(
  customerId: string | null | undefined,
  sku: string
): Promise<{
  unitPrice: number
  isCustom: boolean
  uom: string
  name: string
  pillar: ServicePillarKey
}> {
  const normalizedSku = sku.trim()

  const master = await prisma.skuMasterPrice.findUnique({
    where: { sku: normalizedSku },
  })

  if (customerId) {
    const custom = await prisma.customerSkuPrice.findUnique({
      where: { customerId_sku: { customerId, sku: normalizedSku } },
    })
    if (custom) {
      return {
        unitPrice: Number(custom.unitPrice),
        isCustom: true,
        uom: custom.uom || master?.uom || "PACKAGE",
        name: master?.name || normalizedSku,
        pillar: (master?.pillar as ServicePillarKey) || "LED",
      }
    }
  }

  if (master) {
    return {
      unitPrice: Number(master.defaultPrice),
      isCustom: false,
      uom: master.uom || "PACKAGE",
      name: master.name,
      pillar: master.pillar as ServicePillarKey,
    }
  }

  return {
    unitPrice: 0,
    isCustom: false,
    uom: "PACKAGE",
    name: normalizedSku,
    pillar: "LED",
  }
}
