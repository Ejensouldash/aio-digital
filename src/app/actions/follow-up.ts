"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { loadSingleCustomerHealth } from "@/lib/client-health-loader"
import type { ClientHealthStatus, FollowUpChannel, ServicePillar } from "@prisma/client"

function revalidateHealthRoutes() {
  revalidatePath("/dashboard")
  revalidatePath("/dashboard/heatmap")
  revalidatePath("/sales")
  revalidatePath("/sales/customers")
}

export async function logCustomerFollowUpAction(input: {
  customerId: string
  pillar: ServicePillar
  channel: FollowUpChannel
  summary: string
  outcome?: string
  healthStatus?: ClientHealthStatus
  applyManualOverride?: boolean
  overrideReason?: string
  nextFollowUpDate?: string
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.customerId || !input.summary.trim()) {
      return { success: false, error: "Customer and follow-up summary are required." }
    }

    if (input.applyManualOverride && !input.overrideReason?.trim()) {
      return { success: false, error: "Please provide a written reason for manual health override." }
    }

    const now = new Date()
    const nextDate = input.nextFollowUpDate ? new Date(input.nextFollowUpDate) : null

    const overrideUpdate =
      input.applyManualOverride && input.healthStatus
        ? {
            healthStatus: input.healthStatus,
            healthOverrideStatus: input.healthStatus,
            healthOverrideReason: input.overrideReason!.trim(),
            healthOverrideBy: access.name || access.email || "Team Member",
            healthOverrideAt: now,
          }
        : {}

    await prisma.$transaction([
      prisma.customerFollowUp.create({
        data: {
          customerId: input.customerId,
          pillar: input.pillar,
          channel: input.channel,
          summary: input.summary.trim(),
          outcome: input.outcome?.trim() || null,
          status: "DONE",
          nextFollowUpAt: nextDate,
          loggedById: access.userId,
        },
      }),
      prisma.customer.update({
        where: { id: input.customerId },
        data: {
          ...overrideUpdate,
          lastFollowUpAt: now,
          ...(nextDate ? { nextFollowUpAt: nextDate } : {}),
          followUpNotes: input.summary.trim(),
        },
      }),
    ])

    // Keep persisted Customer.healthStatus aligned with auto-calculated status when not overridden
    const refreshed = await loadSingleCustomerHealth(input.customerId)
    if (refreshed && !refreshed.diagnostic.isOverridden) {
      await prisma.customer.update({
        where: { id: input.customerId },
        data: { healthStatus: refreshed.diagnostic.effectiveStatus },
      })
    }

    revalidateHealthRoutes()
    return { success: true, customer: refreshed }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to log follow-up."
    return { success: false, error: msg }
  }
}

export async function setCustomerHealthOverrideAction(input: {
  customerId: string
  healthStatus: ClientHealthStatus
  reason: string
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.customerId) return { success: false, error: "Customer is required." }
    if (!input.reason.trim()) {
      return { success: false, error: "Written reason is required when manually overriding client health." }
    }

    await prisma.customer.update({
      where: { id: input.customerId },
      data: {
        healthStatus: input.healthStatus,
        healthOverrideStatus: input.healthStatus,
        healthOverrideReason: input.reason.trim(),
        healthOverrideBy: access.name || access.email || "Team Member",
        healthOverrideAt: new Date(),
      },
    })

    const refreshed = await loadSingleCustomerHealth(input.customerId)
    revalidateHealthRoutes()
    return { success: true, customer: refreshed }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to set manual health override."
    return { success: false, error: msg }
  }
}

export async function clearCustomerHealthOverrideAction(customerId: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.customer.update({
      where: { id: customerId },
      data: {
        healthOverrideStatus: null,
        healthOverrideReason: null,
        healthOverrideBy: null,
        healthOverrideAt: null,
      },
    })

    const refreshed = await loadSingleCustomerHealth(customerId)
    if (refreshed) {
      await prisma.customer.update({
        where: { id: customerId },
        data: { healthStatus: refreshed.diagnostic.autoStatus },
      })
    }

    revalidateHealthRoutes()
    return { success: true, customer: refreshed }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to revert to auto-calculated health."
    return { success: false, error: msg }
  }
}

export async function getCustomerHealthDetailAction(customerId: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const customer = await loadSingleCustomerHealth(customerId)
    if (!customer) return { success: false, error: "Customer not found." }
    return { success: true, customer }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load customer diagnostic."
    return { success: false, error: msg }
  }
}

export async function updateCustomerHealthAction(
  customerId: string,
  healthStatus: ClientHealthStatus
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.customer.update({
      where: { id: customerId },
      data: { healthStatus },
    })

    revalidateHealthRoutes()
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update client health."
    return { success: false, error: msg }
  }
}
