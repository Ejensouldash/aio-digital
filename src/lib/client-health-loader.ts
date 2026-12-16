import { prisma } from "@/lib/prisma"
import { getServerNowMs } from "@/lib/dateTime"
import type { ServicePillarKey } from "@/lib/pillars"
import {
  evaluateCustomerHealth,
  type ClientHealthKey,
  type EnrichedCustomerHealthRow,
} from "@/lib/client-health"

const CUSTOMER_HEALTH_INCLUDE = {
  addresses: {
    orderBy: [{ isDefaultBilling: "desc" as const }, { createdAt: "asc" as const }],
    take: 1,
  },
  salesOrders: {
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      internalSoNo: true,
      poNumber: true,
      pillar: true,
      status: true,
      paymentStatus: true,
      orderDate: true,
      dueDate: true,
      createdAt: true,
      grandTotal: true,
      paidAmount: true,
    },
  },
  projects: {
    orderBy: { createdAt: "desc" as const },
    select: {
      id: true,
      projectCode: true,
      title: true,
      pillar: true,
      status: true,
      totalBqAmount: true,
      tasks: {
        select: {
          taskName: true,
          status: true,
          plannedWeek: true,
          currentWeek: true,
          rescheduleLogs: {
            orderBy: { createdAt: "desc" as const },
            take: 1,
            select: { reason: true },
          },
        },
      },
      qaSessions: {
        orderBy: { createdAt: "desc" as const },
        take: 1,
        select: { overallResult: true, notes: true },
      },
    },
  },
  followUps: {
    orderBy: { createdAt: "desc" as const },
    take: 10,
    select: {
      id: true,
      pillar: true,
      channel: true,
      summary: true,
      outcome: true,
      createdAt: true,
      nextFollowUpAt: true,
      loggedBy: { select: { name: true } },
    },
  },
  _count: {
    select: { skuPrices: true },
  },
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRawCustomerToEnriched(c: any, nowMs: number): EnrichedCustomerHealthRow {
  const primaryAddr = c.addresses?.[0] || null

  const diagnostic = evaluateCustomerHealth(
    {
      createdAt: c.createdAt,
      lastOrderAt: c.lastOrderAt,
      lastFollowUpAt: c.lastFollowUpAt,
      nextFollowUpAt: c.nextFollowUpAt,
      followUpNotes: c.followUpNotes,
      healthOverrideStatus: (c.healthOverrideStatus as ClientHealthKey | null) || null,
      healthOverrideReason: c.healthOverrideReason || null,
      healthOverrideBy: c.healthOverrideBy || null,
      healthOverrideAt: c.healthOverrideAt || null,
      orders: (c.salesOrders || []).map((o: {
        id: string
        internalSoNo: string
        poNumber: string | null
        pillar: string
        status: string
        paymentStatus: string
        orderDate: Date | null
        dueDate: Date | null
        createdAt: Date
        grandTotal: unknown
        paidAmount: unknown
      }) => ({
        id: o.id,
        internalSoNo: o.internalSoNo,
        poNumber: o.poNumber,
        pillar: o.pillar as ServicePillarKey,
        status: o.status,
        paymentStatus: o.paymentStatus,
        orderDate: o.orderDate,
        dueDate: o.dueDate,
        createdAt: o.createdAt,
        grandTotal: Number(o.grandTotal || 0),
        paidAmount: Number(o.paidAmount || 0),
      })),
      projects: (c.projects || []).map((p: {
        id: string
        projectCode: string
        title: string
        pillar: string
        status: string
        totalBqAmount: number
        tasks: Array<{
          taskName: string
          status: string
          plannedWeek: number
          currentWeek: number
          rescheduleLogs: Array<{ reason: string }>
        }>
        qaSessions: Array<{ overallResult: string; notes: string | null }>
      }) => ({
        id: p.id,
        projectCode: p.projectCode,
        title: p.title,
        pillar: p.pillar as ServicePillarKey,
        status: p.status,
        totalBqAmount: Number(p.totalBqAmount || 0),
        tasks: (p.tasks || []).map((t) => ({
          taskName: t.taskName,
          status: t.status,
          plannedWeek: t.plannedWeek,
          currentWeek: t.currentWeek,
          latestReason: t.rescheduleLogs?.[0]?.reason || null,
        })),
        qaResult: p.qaSessions?.[0]?.overallResult || "PENDING",
        qaNotes: p.qaSessions?.[0]?.notes || null,
      })),
      followUps: (c.followUps || []).map((f: {
        id: string
        pillar: string
        channel: string
        summary: string
        outcome: string | null
        createdAt: Date
        nextFollowUpAt: Date | null
        loggedBy: { name: string } | null
      }) => ({
        id: f.id,
        pillar: f.pillar as ServicePillarKey,
        channel: f.channel,
        summary: f.summary,
        outcome: f.outcome,
        createdAt: f.createdAt,
        nextFollowUpAt: f.nextFollowUpAt,
        loggedByName: f.loggedBy?.name || null,
      })),
    },
    nowMs
  )

  return {
    id: c.id,
    customerCode: c.customerCode,
    legalName: c.legalName,
    tradingName: c.tradingName || null,
    primaryPillar: c.primaryPillar as ServicePillarKey,
    pic: c.pic || null,
    email: c.email || null,
    phonePrimary: c.phonePrimary || null,
    industry: c.industry || null,
    creditTermsRaw: c.creditTermsRaw || null,
    creditTermDays: c.creditTermDays ?? 30,
    salesRep: c.salesRep || null,
    lastOrderAt: c.lastOrderAt ? c.lastOrderAt.toISOString() : null,
    lastFollowUpAt: c.lastFollowUpAt ? c.lastFollowUpAt.toISOString() : null,
    nextFollowUpAt: c.nextFollowUpAt ? c.nextFollowUpAt.toISOString() : null,
    followUpNotes: c.followUpNotes || null,
    customSkuCount: c._count?.skuPrices ?? 0,
    location: {
      addressId: primaryAddr?.id || null,
      fullAddress: primaryAddr?.fullAddress || null,
      addressLine1: primaryAddr?.addressLine1 || null,
      addressLine2: primaryAddr?.addressLine2 || null,
      city: primaryAddr?.city || null,
      state: primaryAddr?.state || null,
      postcode: primaryAddr?.postcode || null,
      country: primaryAddr?.country || "MALAYSIA",
      latitude: typeof primaryAddr?.latitude === "number" ? primaryAddr.latitude : null,
      longitude: typeof primaryAddr?.longitude === "number" ? primaryAddr.longitude : null,
      geocodeSource: primaryAddr?.geocodeSource || null,
      geocodedAt: primaryAddr?.geocodedAt ? primaryAddr.geocodedAt.toISOString() : null,
    },
    diagnostic,
  }
}

export async function loadCustomerHealthDataset(
  nowMs: number = getServerNowMs()
): Promise<EnrichedCustomerHealthRow[]> {
  const rawCustomers = await prisma.customer
    .findMany({
      orderBy: [{ nextFollowUpAt: "asc" }, { legalName: "asc" }],
      include: CUSTOMER_HEALTH_INCLUDE,
    })
    .catch(() => [])

  return rawCustomers.map((c) => mapRawCustomerToEnriched(c, nowMs))
}

export async function loadSingleCustomerHealth(
  customerId: string,
  nowMs: number = getServerNowMs()
): Promise<EnrichedCustomerHealthRow | null> {
  const raw = await prisma.customer
    .findUnique({
      where: { id: customerId },
      include: CUSTOMER_HEALTH_INCLUDE,
    })
    .catch(() => null)

  if (!raw) return null
  return mapRawCustomerToEnriched(raw, nowMs)
}
