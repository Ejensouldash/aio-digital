"use server"

import { revalidatePath } from "next/cache"
import * as xlsx from "xlsx"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { ensureDefaultSkuMasterPrices, getResolvedCustomerPricing } from "@/lib/pricing/skuPricing"
import type { ServicePillar } from "@prisma/client"

export async function getMasterPricesAction() {
  await ensureDefaultSkuMasterPrices()
  const prices = await prisma.skuMasterPrice.findMany({
    orderBy: [{ pillar: "asc" }, { createdAt: "asc" }],
  })
  return prices.map((p) => ({
    ...p,
    category: p.category || "Digital Service",
    defaultPrice: Number(p.defaultPrice),
  }))
}

export async function createProductAction(data: {
  sku: string
  name: string
  pillar: ServicePillar
  defaultPrice: number
  uom?: string
  category?: string
  description?: string
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const skuClean = data.sku.trim().toUpperCase()
    const nameClean = data.name.trim()
    if (!skuClean) return { success: false, error: "SKU code is required." }
    if (!nameClean) return { success: false, error: "Service / package name is required." }

    const existing = await prisma.skuMasterPrice.findUnique({ where: { sku: skuClean } })
    if (existing) {
      if (!existing.isActive) {
        await prisma.skuMasterPrice.update({
          where: { sku: skuClean },
          data: {
            name: nameClean,
            pillar: data.pillar,
            defaultPrice: Math.max(0, Number(data.defaultPrice) || 0),
            uom: data.uom?.trim() || "PACKAGE",
            category: data.category?.trim() || "Digital Service",
            description: data.description?.trim() || null,
            isActive: true,
          },
        })
        revalidatePath("/sales/customers")
        return { success: true, message: "Existing archived SKU reactivated." }
      }
      return { success: false, error: `SKU "${skuClean}" already exists.` }
    }

    await prisma.skuMasterPrice.create({
      data: {
        sku: skuClean,
        name: nameClean,
        pillar: data.pillar,
        defaultPrice: Math.max(0, Number(data.defaultPrice) || 0),
        uom: data.uom?.trim() || "PACKAGE",
        category: data.category?.trim() || "Digital Service",
        description: data.description?.trim() || null,
        isActive: true,
      },
    })

    revalidatePath("/sales/customers")
    revalidatePath("/sales/orders")
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to create SKU." }
  }
}

export async function updateProductDetailsAction(
  sku: string,
  data: {
    name?: string
    pillar?: ServicePillar
    defaultPrice?: number
    uom?: string
    category?: string
    description?: string
    isActive?: boolean
  }
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.skuMasterPrice.update({
      where: { sku },
      data: {
        ...(data.name ? { name: data.name.trim() } : {}),
        ...(data.pillar ? { pillar: data.pillar } : {}),
        ...(data.defaultPrice !== undefined
          ? { defaultPrice: Math.max(0, Number(data.defaultPrice) || 0) }
          : {}),
        ...(data.uom ? { uom: data.uom.trim() } : {}),
        ...(data.category ? { category: data.category.trim() } : {}),
        ...(data.description !== undefined ? { description: data.description.trim() || null } : {}),
        ...(data.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
      },
    })

    revalidatePath("/sales/customers")
    revalidatePath("/sales/orders")
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to update SKU." }
  }
}

export async function updateMasterPriceAction(sku: string, defaultPrice: number) {
  return updateProductDetailsAction(sku, { defaultPrice })
}

export async function deleteProductAction(sku: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.skuMasterPrice.update({
      where: { sku },
      data: { isActive: false },
    })

    revalidatePath("/sales/customers")
    return { success: true, message: "SKU archived." }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to archive SKU." }
  }
}

export async function getCustomerPricingAction(customerId: string) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { id: true, customerCode: true, legalName: true, tradingName: true },
  })
  if (!customer) return { success: false, error: "Customer not found." }
  const prices = await getResolvedCustomerPricing(customerId)
  return { success: true, customer, prices }
}

export async function saveCustomerSkuPricesAction(
  customerId: string,
  pricesMap: Record<string, number>
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const masterSkus = await prisma.skuMasterPrice.findMany({
      where: { sku: { in: Object.keys(pricesMap) } },
      select: { sku: true, uom: true, defaultPrice: true },
    })
    const masterMap = new Map(masterSkus.map((m) => [m.sku, m]))

    for (const [sku, price] of Object.entries(pricesMap)) {
      const numPrice = Number(price)
      if (!Number.isFinite(numPrice) || numPrice < 0) continue
      const master = masterMap.get(sku)

      if (master && Math.abs(numPrice - Number(master.defaultPrice)) < 0.001) {
        await prisma.customerSkuPrice
          .delete({ where: { customerId_sku: { customerId, sku } } })
          .catch(() => null)
      } else {
        await prisma.customerSkuPrice.upsert({
          where: { customerId_sku: { customerId, sku } },
          create: {
            customerId,
            sku,
            unitPrice: numPrice,
            uom: master?.uom || "PACKAGE",
            currency: "MYR",
          },
          update: {
            unitPrice: numPrice,
          },
        })
      }
    }

    revalidatePath("/sales/customers")
    revalidatePath("/sales/orders")
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save customer SKU pricing.",
    }
  }
}

export async function deleteCustomerSkuPriceOverrideAction(customerId: string, sku: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.customerSkuPrice
      .delete({ where: { customerId_sku: { customerId, sku } } })
      .catch(() => null)
    revalidatePath("/sales/customers")
    return { success: true }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to reset price." }
  }
}

export async function getPricingCustomersAction() {
  const customers = await prisma.customer.findMany({
    select: {
      id: true,
      customerCode: true,
      legalName: true,
      tradingName: true,
      primaryPillar: true,
      skuPrices: true,
    },
    orderBy: { legalName: "asc" },
    take: 500,
  })

  return customers.map((c) => {
    const customPrices: Record<string, number> = {}
    for (const sp of c.skuPrices) {
      customPrices[sp.sku] = Number(sp.unitPrice)
    }
    return {
      id: c.id,
      customerCode: c.customerCode,
      legalName: c.legalName,
      tradingName: c.tradingName,
      primaryPillar: c.primaryPillar,
      customPrices,
    }
  })
}

export async function importCustomerPricesExcelAction(formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const file = formData.get("file") as File | null
    if (!file) return { success: false, error: "No file uploaded." }

    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = xlsx.read(buffer, { type: "buffer" })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet)

    let updated = 0
    for (const row of rows) {
      const code = String(row.customerCode || row["Customer Code"] || "").trim()
      const sku = String(row.sku || row.SKU || "").trim().toUpperCase()
      const priceRaw = Number(row.unitPrice ?? row.Price ?? row["Unit Price"])
      if (!code || !sku || !Number.isFinite(priceRaw) || priceRaw < 0) continue

      const customer = await prisma.customer.findUnique({
        where: { customerCode: code },
        select: { id: true },
      })
      if (!customer) continue

      const master = await prisma.skuMasterPrice.findUnique({
        where: { sku },
        select: { uom: true },
      })

      await prisma.customerSkuPrice.upsert({
        where: { customerId_sku: { customerId: customer.id, sku } },
        create: {
          customerId: customer.id,
          sku,
          unitPrice: priceRaw,
          uom: master?.uom || "PACKAGE",
          currency: "MYR",
        },
        update: { unitPrice: priceRaw },
      })
      updated += 1
    }

    revalidatePath("/sales/customers")
    return { success: true, message: `Imported ${updated} customer SKU prices.` }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Excel import failed." }
  }
}
