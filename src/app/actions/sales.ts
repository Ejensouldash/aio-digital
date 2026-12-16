"use server"

import { revalidatePath } from "next/cache"
import * as xlsx from "xlsx"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { putObjectWithFallback } from "@/lib/r2"
import { generateGeminiText, parseAiJsonResponse } from "@/lib/ai/gemini"
import { geocodeMalaysiaAddress } from "@/lib/geocoding"
import type { PaymentStatus, ServicePillar } from "@prisma/client"

async function nextCustomerCode(): Promise<string> {
  const prefix = "CUST-"
  const last = await prisma.customer.findFirst({
    where: { customerCode: { startsWith: prefix } },
    orderBy: { customerCode: "desc" },
    select: { customerCode: true },
  })
  const seq = last ? parseInt(last.customerCode.replace(prefix, ""), 10) || 0 : 0
  return `${prefix}${String(seq + 1).padStart(4, "0")}`
}

async function nextSalesOrderNo(): Promise<string> {
  const ym = new Date().toISOString().slice(0, 7).replace("-", "")
  const prefix = `SO-${ym}-`
  const last = await prisma.salesOrder.findFirst({
    where: { internalSoNo: { startsWith: prefix } },
    orderBy: { internalSoNo: "desc" },
    select: { internalSoNo: true },
  })
  const seq = last ? parseInt(last.internalSoNo.replace(prefix, ""), 10) || 0 : 0
  return `${prefix}${String(seq + 1).padStart(4, "0")}`
}

export async function createCustomerAction(input: {
  legalName: string
  tradingName?: string
  pic?: string
  email?: string
  phonePrimary?: string
  industry?: string
  primaryPillar: ServicePillar
  zone?: string
  creditTermsRaw?: string
  creditTermDays?: number
  salesRep?: string
  fullAddress?: string
  city?: string
  state?: string
  postcode?: string
  latitude?: number | null
  longitude?: number | null
  geocodeSource?: string | null
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.legalName.trim()) {
      return { success: false, error: "Company / Client name is required." }
    }

    const hasAddressInput = Boolean(
      input.fullAddress?.trim() ||
        input.city?.trim() ||
        input.state?.trim() ||
        input.postcode?.trim() ||
        (typeof input.latitude === "number" && typeof input.longitude === "number")
    )

    let latitude = typeof input.latitude === "number" && Number.isFinite(input.latitude) ? input.latitude : null
    let longitude = typeof input.longitude === "number" && Number.isFinite(input.longitude) ? input.longitude : null
    let geocodeSource = input.geocodeSource || (latitude !== null && longitude !== null ? "MANUAL_PIN" : null)
    let geocodedAt = latitude !== null && longitude !== null ? new Date() : null

    if (hasAddressInput && (latitude === null || longitude === null)) {
      const geo = await geocodeMalaysiaAddress({
        fullAddress: input.fullAddress,
        city: input.city,
        state: input.state,
        postcode: input.postcode,
      })
      if (geo) {
        latitude = geo.latitude
        longitude = geo.longitude
        geocodeSource = geo.source
        geocodedAt = new Date()
      }
    }

    const composedFullAddress =
      input.fullAddress?.trim() ||
      [input.postcode?.trim(), input.city?.trim(), input.state?.trim(), "Malaysia"]
        .filter(Boolean)
        .join(", ") ||
      null

    const customerCode = await nextCustomerCode()
    const created = await prisma.customer.create({
      data: {
        customerCode,
        legalName: input.legalName.trim(),
        tradingName: input.tradingName?.trim() || null,
        pic: input.pic?.trim() || null,
        email: input.email?.trim() || null,
        phonePrimary: input.phonePrimary?.trim() || null,
        industry: input.industry?.trim() || null,
        primaryPillar: input.primaryPillar,
        zone: input.zone?.trim() || null,
        creditTermsRaw: input.creditTermsRaw?.trim() || "30 DAYS",
        creditTermDays: input.creditTermDays ?? 30,
        salesRep: input.salesRep?.trim() || access.name || null,
        ...(hasAddressInput
          ? {
              addresses: {
                create: {
                  label: "Primary Address",
                  fullAddress: composedFullAddress,
                  city: input.city?.trim() || null,
                  state: input.state?.trim() || null,
                  postcode: input.postcode?.trim() || null,
                  country: "MALAYSIA",
                  latitude,
                  longitude,
                  geocodeSource,
                  geocodedAt,
                  attentionTo: input.pic?.trim() || null,
                  phone: input.phonePrimary?.trim() || null,
                  isDefaultBilling: true,
                  isDefaultDelivery: true,
                },
              },
            }
          : {}),
      },
    })

    revalidatePath("/sales/customers")
    revalidatePath("/dashboard")
    revalidatePath("/dashboard/heatmap")
    return { success: true, customer: created }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create customer.",
    }
  }
}

export async function updateCustomerAction(input: {
  customerId: string
  legalName: string
  tradingName?: string
  pic?: string
  email?: string
  phonePrimary?: string
  industry?: string
  primaryPillar: ServicePillar
  creditTermsRaw?: string
  creditTermDays?: number
  salesRep?: string
  fullAddress?: string
  city?: string
  state?: string
  postcode?: string
  latitude?: number | null
  longitude?: number | null
  geocodeSource?: string | null
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.customerId || !input.legalName.trim()) {
      return { success: false, error: "Customer ID and Company Name are required." }
    }

    const existingAddr = await prisma.customerAddress.findFirst({
      where: { customerId: input.customerId },
      orderBy: [{ isDefaultBilling: "desc" }, { createdAt: "asc" }],
    })

    const hasAddressInput = Boolean(
      input.fullAddress?.trim() ||
        input.city?.trim() ||
        input.state?.trim() ||
        input.postcode?.trim() ||
        (typeof input.latitude === "number" && typeof input.longitude === "number")
    )

    let latitude = typeof input.latitude === "number" && Number.isFinite(input.latitude) ? input.latitude : null
    let longitude = typeof input.longitude === "number" && Number.isFinite(input.longitude) ? input.longitude : null
    let geocodeSource = input.geocodeSource || (latitude !== null && longitude !== null ? "MANUAL_PIN" : null)
    let geocodedAt = latitude !== null && longitude !== null ? new Date() : null

    const addressTextChanged =
      (input.fullAddress?.trim() || "") !== (existingAddr?.fullAddress || "") ||
      (input.city?.trim() || "") !== (existingAddr?.city || "") ||
      (input.state?.trim() || "") !== (existingAddr?.state || "") ||
      (input.postcode?.trim() || "") !== (existingAddr?.postcode || "")

    // Auto-geocode when coordinates are missing OR address text changed and user didn't explicitly pin
    if (
      hasAddressInput &&
      (latitude === null || longitude === null || (addressTextChanged && geocodeSource !== "MANUAL_PIN"))
    ) {
      const geo = await geocodeMalaysiaAddress({
        fullAddress: input.fullAddress,
        city: input.city,
        state: input.state,
        postcode: input.postcode,
      })
      if (geo) {
        latitude = geo.latitude
        longitude = geo.longitude
        geocodeSource = geo.source
        geocodedAt = new Date()
      }
    }

    const composedFullAddress =
      input.fullAddress?.trim() ||
      [input.postcode?.trim(), input.city?.trim(), input.state?.trim(), "Malaysia"]
        .filter(Boolean)
        .join(", ") ||
      null

    await prisma.customer.update({
      where: { id: input.customerId },
      data: {
        legalName: input.legalName.trim(),
        tradingName: input.tradingName?.trim() || null,
        pic: input.pic?.trim() || null,
        email: input.email?.trim() || null,
        phonePrimary: input.phonePrimary?.trim() || null,
        industry: input.industry?.trim() || null,
        primaryPillar: input.primaryPillar,
        creditTermsRaw: input.creditTermsRaw?.trim() || "30 DAYS",
        creditTermDays: input.creditTermDays ?? 30,
        salesRep: input.salesRep?.trim() || null,
      },
    })

    if (hasAddressInput) {
      if (existingAddr) {
        await prisma.customerAddress.update({
          where: { id: existingAddr.id },
          data: {
            fullAddress: composedFullAddress,
            city: input.city?.trim() || null,
            state: input.state?.trim() || null,
            postcode: input.postcode?.trim() || null,
            latitude,
            longitude,
            geocodeSource,
            geocodedAt,
            attentionTo: input.pic?.trim() || existingAddr.attentionTo,
            phone: input.phonePrimary?.trim() || existingAddr.phone,
          },
        })
      } else {
        await prisma.customerAddress.create({
          data: {
            customerId: input.customerId,
            label: "Primary Address",
            fullAddress: composedFullAddress,
            city: input.city?.trim() || null,
            state: input.state?.trim() || null,
            postcode: input.postcode?.trim() || null,
            country: "MALAYSIA",
            latitude,
            longitude,
            geocodeSource,
            geocodedAt,
            attentionTo: input.pic?.trim() || null,
            phone: input.phonePrimary?.trim() || null,
            isDefaultBilling: true,
            isDefaultDelivery: true,
          },
        })
      }
    }

    revalidatePath("/sales/customers")
    revalidatePath("/dashboard")
    revalidatePath("/dashboard/heatmap")
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update customer.",
    }
  }
}

export async function updateCustomerLocationAction(input: {
  customerId: string
  fullAddress?: string
  city?: string
  state?: string
  postcode?: string
  latitude?: number | null
  longitude?: number | null
  geocodeSource?: string | null
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.customerId) return { success: false, error: "Customer is required." }

    let latitude = typeof input.latitude === "number" && Number.isFinite(input.latitude) ? input.latitude : null
    let longitude = typeof input.longitude === "number" && Number.isFinite(input.longitude) ? input.longitude : null
    let geocodeSource = input.geocodeSource || (latitude !== null && longitude !== null ? "MANUAL_PIN" : null)

    if (latitude === null || longitude === null) {
      const geo = await geocodeMalaysiaAddress({
        fullAddress: input.fullAddress,
        city: input.city,
        state: input.state,
        postcode: input.postcode,
      })
      if (!geo) {
        return {
          success: false,
          error: "Could not locate that address automatically. Please click directly on the mini-map to drop a pin.",
        }
      }
      latitude = geo.latitude
      longitude = geo.longitude
      geocodeSource = geo.source
    }

    const composedFullAddress =
      input.fullAddress?.trim() ||
      [input.postcode?.trim(), input.city?.trim(), input.state?.trim(), "Malaysia"]
        .filter(Boolean)
        .join(", ") ||
      `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`

    const existingAddr = await prisma.customerAddress.findFirst({
      where: { customerId: input.customerId },
      orderBy: [{ isDefaultBilling: "desc" }, { createdAt: "asc" }],
    })

    if (existingAddr) {
      await prisma.customerAddress.update({
        where: { id: existingAddr.id },
        data: {
          fullAddress: composedFullAddress,
          city: input.city?.trim() || existingAddr.city,
          state: input.state?.trim() || existingAddr.state,
          postcode: input.postcode?.trim() || existingAddr.postcode,
          latitude,
          longitude,
          geocodeSource,
          geocodedAt: new Date(),
        },
      })
    } else {
      await prisma.customerAddress.create({
        data: {
          customerId: input.customerId,
          label: "Primary Address",
          fullAddress: composedFullAddress,
          city: input.city?.trim() || null,
          state: input.state?.trim() || null,
          postcode: input.postcode?.trim() || null,
          country: "MALAYSIA",
          latitude,
          longitude,
          geocodeSource,
          geocodedAt: new Date(),
          isDefaultBilling: true,
          isDefaultDelivery: true,
        },
      })
    }

    revalidatePath("/dashboard/heatmap")
    revalidatePath("/sales/customers")
    revalidatePath("/dashboard")
    return { success: true, latitude, longitude, geocodeSource }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save customer location.",
    }
  }
}

export async function geocodeAddressPreviewAction(input: {
  fullAddress?: string
  city?: string
  state?: string
  postcode?: string
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const result = await geocodeMalaysiaAddress(input)
    if (!result) {
      return {
        success: false,
        error: "Address not found. Try adding city/postcode or click directly on the map to set the pin.",
      }
    }
    return { success: true, ...result }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Geocoding lookup failed.",
    }
  }
}

export async function importCustomersExcelAction(formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const file = formData.get("file") as File | null
    if (!file) return { success: false, error: "Please select an Excel or CSV file." }

    const buffer = Buffer.from(await file.arrayBuffer())
    const wb = xlsx.read(buffer, { type: "buffer" })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = xlsx.utils.sheet_to_json<Record<string, unknown>>(sheet)

    let createdCount = 0
    let updatedCount = 0
    let geocodedCount = 0

    for (const row of rows) {
      const legalName = String(
        row.legalName || row["Company Name"] || row.Customer || row.Name || ""
      ).trim()
      if (!legalName) continue

      const codeRaw = String(row.customerCode || row["Customer Code"] || "").trim()
      const pillarRaw = String(row.primaryPillar || row.Pillar || "LED").toUpperCase()
      const primaryPillar: ServicePillar = [
        "LED",
        "CONTENT_CREATION",
        "ADVERTISEMENT",
        "SYSTEM_AIO",
        "RENTAL",
      ].includes(
        pillarRaw
      )
        ? (pillarRaw as ServicePillar)
        : "LED"

      const fullAddress = String(row.fullAddress || row.Address || row["Billing Address"] || "").trim()
      const city = String(row.city || row.City || "").trim()
      const state = String(row.state || row.State || "").trim()
      const postcode = String(row.postcode || row.Postcode || "").trim()

      let targetCustomerId: string | null = null

      if (codeRaw) {
        const existing = await prisma.customer.findUnique({ where: { customerCode: codeRaw } })
        if (existing) {
          await prisma.customer.update({
            where: { id: existing.id },
            data: {
              legalName,
              pic: String(row.pic || row.PIC || existing.pic || "").trim() || null,
              email: String(row.email || row.Email || existing.email || "").trim() || null,
              phonePrimary:
                String(row.phone || row.Phone || existing.phonePrimary || "").trim() || null,
              primaryPillar,
            },
          })
          targetCustomerId = existing.id
          updatedCount += 1
        }
      }

      if (!targetCustomerId) {
        const customerCode = codeRaw || (await nextCustomerCode())
        const created = await prisma.customer.create({
          data: {
            customerCode,
            legalName,
            pic: String(row.pic || row.PIC || "").trim() || null,
            email: String(row.email || row.Email || "").trim() || null,
            phonePrimary: String(row.phone || row.Phone || "").trim() || null,
            primaryPillar,
            creditTermsRaw: String(row.terms || row.Terms || "30 DAYS").trim(),
            salesRep: String(row.salesRep || row["Sales Rep"] || "").trim() || access.name || null,
          },
        })
        targetCustomerId = created.id
        createdCount += 1
      }

      if (targetCustomerId && (fullAddress || city || state || postcode)) {
        const geo = await geocodeMalaysiaAddress({ fullAddress, city, state, postcode })
        if (geo) geocodedCount += 1
        const composed =
          fullAddress || [postcode, city, state, "Malaysia"].filter(Boolean).join(", ")
        await prisma.customerAddress.upsert({
          where: {
            customerId_label: { customerId: targetCustomerId, label: "Primary Address" },
          },
          create: {
            customerId: targetCustomerId,
            label: "Primary Address",
            fullAddress: composed,
            city: city || null,
            state: state || null,
            postcode: postcode || null,
            country: "MALAYSIA",
            latitude: geo?.latitude ?? null,
            longitude: geo?.longitude ?? null,
            geocodeSource: geo?.source ?? null,
            geocodedAt: geo ? new Date() : null,
            isDefaultBilling: true,
            isDefaultDelivery: true,
          },
          update: {
            fullAddress: composed,
            city: city || undefined,
            state: state || undefined,
            postcode: postcode || undefined,
            ...(geo
              ? {
                  latitude: geo.latitude,
                  longitude: geo.longitude,
                  geocodeSource: geo.source,
                  geocodedAt: new Date(),
                }
              : {}),
          },
        })
        // Polite delay between external Nominatim lookups
        if (rows.length > 1) {
          await new Promise((resolve) => setTimeout(resolve, 350))
        }
      }
    }

    revalidatePath("/sales/customers")
    revalidatePath("/dashboard")
    revalidatePath("/dashboard/heatmap")
    return {
      success: true,
      message: `Masterlist imported: ${createdCount} created, ${updatedCount} updated${geocodedCount > 0 ? `, ${geocodedCount} mapped` : ""}.`,
    }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to import customer masterlist.",
    }
  }
}

export async function createManualSalesOrderAction(input: {
  customerId: string
  pillar: ServicePillar
  poNumber?: string
  orderDate?: string
  dueDate?: string
  orderRemarks?: string
  items: Array<{
    sku?: string
    description: string
    uom: string
    qtyOrdered: number
    unitPrice: number
    discountAmount?: number
  }>
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    if (!input.customerId) return { success: false, error: "Customer is required." }
    const cleanItems = input.items.filter((it) => it.description.trim().length > 0)
    if (cleanItems.length === 0) {
      return { success: false, error: "Add at least one line item." }
    }

    const customer = await prisma.customer.findUnique({
      where: { id: input.customerId },
      include: { addresses: { take: 1, orderBy: { isDefaultBilling: "desc" } } },
    })
    if (!customer) return { success: false, error: "Customer not found." }

    const internalSoNo = await nextSalesOrderNo()

    let subtotal = 0
    let discountTotal = 0
    const mappedItems = cleanItems.map((it) => {
      const qty = Math.max(0.01, Number(it.qtyOrdered) || 1)
      const price = Math.max(0, Number(it.unitPrice) || 0)
      const disc = Math.max(0, Number(it.discountAmount) || 0)
      const lineTotal = Math.max(0, Math.round((qty * price - disc) * 100) / 100)
      subtotal += qty * price
      discountTotal += disc
      return {
        sku: it.sku?.trim() || null,
        descriptionSnapshot: it.description.trim(),
        uom: it.uom?.trim() || "PACKAGE",
        qtyOrdered: qty,
        unitPrice: price,
        discountAmount: disc,
        taxAmount: 0,
        lineTotal,
      }
    })

    const grandTotal = Math.max(0, Math.round((subtotal - discountTotal) * 100) / 100)
    const orderDateObj = input.orderDate ? new Date(input.orderDate) : new Date()
    const dueDateObj = input.dueDate
      ? new Date(input.dueDate)
      : new Date(orderDateObj.getTime() + (customer.creditTermDays || 30) * 86400_000)

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.salesOrder.create({
        data: {
          internalSoNo,
          customerId: customer.id,
          pillar: input.pillar,
          status: "CONFIRMED",
          poNumber: input.poNumber?.trim() || null,
          orderDate: orderDateObj,
          dueDate: dueDateObj,
          paymentTermsSnapshot: customer.creditTermsRaw || "30 DAYS",
          billingAddressSnapshot: customer.addresses[0]
            ? { text: customer.addresses[0].fullAddress || "" }
            : undefined,
          deliveryContactSnapshot: customer.pic || null,
          deliveryPhoneSnapshot: customer.phonePrimary || null,
          subtotal: Math.round(subtotal * 100) / 100,
          discountTotal: Math.round(discountTotal * 100) / 100,
          grandTotal,
          paidAmount: 0,
          paymentStatus: "UNPAID",
          orderRemarks: input.orderRemarks?.trim() || null,
          createdById: access.userId,
          items: { create: mappedItems },
        },
      })

      await tx.customer.update({
        where: { id: customer.id },
        data: { lastOrderAt: new Date() },
      })

      return created
    })

    revalidatePath("/sales")
    revalidatePath("/sales/orders")
    revalidatePath("/sales/collections")
    revalidatePath("/dashboard")
    return { success: true, orderId: order.id, internalSoNo: order.internalSoNo }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create Sales Order.",
    }
  }
}

export async function uploadSalesIntakeAction(formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const file = formData.get("file") as File | null
    const pillarRaw = String(formData.get("pillar") || "LED") as ServicePillar
    if (!file || file.size === 0) {
      return { success: false, error: "Please attach a PO or client brief PDF/image." }
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_")
    const stored = await putObjectWithFallback(
      `sales/intake/${Date.now()}-${safeName}`,
      buffer,
      file.type || "application/pdf"
    )

    let extractedData: Record<string, unknown> | null = null
    let status = "NEEDS_REVIEW"
    let matchedCustomerId: string | null = null
    let aiModel: string | null = null
    let errorMessage: string | null = null

    const apiKey = process.env.GEMINI_API_KEY?.trim()
    if (apiKey && (file.type === "application/pdf" || file.type.startsWith("image/"))) {
      try {
        const prompt = `Extract commercial Purchase Order / Client Confirmation details from this document into strict JSON:
{
  "customerName": "string",
  "poNumber": "string",
  "documentDate": "YYYY-MM-DD or null",
  "currency": "MYR",
  "items": [{ "description": "string", "qty": number, "unitPrice": number, "uom": "PACKAGE" }],
  "grandTotal": number,
  "remarks": "string"
}`
        const { text, modelUsed } = await generateGeminiText(
          [
            prompt,
            {
              inlineData: {
                data: buffer.toString("base64"),
                mimeType: file.type,
              },
            },
          ],
          4000
        )
        extractedData = parseAiJsonResponse<Record<string, unknown>>(text)
        aiModel = modelUsed

        const custName = String(extractedData.customerName || "").trim()
        if (custName) {
          const matched = await prisma.customer.findFirst({
            where: {
              OR: [
                { legalName: { contains: custName.slice(0, 12), mode: "insensitive" } },
                { tradingName: { contains: custName.slice(0, 12), mode: "insensitive" } },
              ],
            },
            select: { id: true },
          })
          matchedCustomerId = matched?.id || null
        }
      } catch (aiErr) {
        errorMessage =
          aiErr instanceof Error ? aiErr.message : "AI extraction skipped; please review manually."
        status = "NEEDS_REVIEW"
      }
    }

    const intake = await prisma.salesDocumentIntake.create({
      data: {
        fileName: file.name,
        r2ObjectKey: stored.url || stored.key,
        mimeType: file.type || "application/pdf",
        fileSize: file.size,
        pillar: pillarRaw,
        status,
        extractedData: extractedData ? (extractedData as object) : undefined,
        aiModel,
        aiProcessedAt: aiModel ? new Date() : null,
        errorMessage,
        matchedCustomerId,
        uploadedById: access.userId,
      },
    })

    revalidatePath("/sales/intake")
    revalidatePath("/sales")
    revalidatePath("/dashboard")
    return { success: true, intakeId: intake.id }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to upload intake document.",
    }
  }
}

export async function convertIntakeToOrderAction(input: {
  intakeId: string
  customerId: string
  pillar: ServicePillar
  poNumber?: string
  items: Array<{ sku?: string; description: string; uom: string; qtyOrdered: number; unitPrice: number }>
}) {
  const created = await createManualSalesOrderAction({
    customerId: input.customerId,
    pillar: input.pillar,
    poNumber: input.poNumber,
    items: input.items,
  })
  if (!created.success || !created.orderId) return created

  await prisma.salesOrder.update({
    where: { id: created.orderId },
    data: { sourceDocumentId: input.intakeId },
  })
  await prisma.salesDocumentIntake.update({
    where: { id: input.intakeId },
    data: { status: "SO_CREATED", matchedCustomerId: input.customerId, reviewedAt: new Date() },
  })

  revalidatePath("/sales/intake")
  revalidatePath(`/sales/intake/${input.intakeId}`)
  return created
}

export async function recordSalesPaymentAction(input: {
  salesOrderId: string
  amount: number
  method: string
  referenceNo?: string
  remarks?: string
  paidAt?: string
}) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const amount = Math.round((Number(input.amount) || 0) * 100) / 100
    if (amount <= 0) return { success: false, error: "Payment amount must be greater than zero." }

    const so = await prisma.salesOrder.findUnique({
      where: { id: input.salesOrderId },
      select: { id: true, grandTotal: true, paidAmount: true, dueDate: true },
    })
    if (!so) return { success: false, error: "Sales Order not found." }

    const newPaid = Math.round((Number(so.paidAmount) + amount) * 100) / 100
    const grand = Number(so.grandTotal)
    let paymentStatus: PaymentStatus = "PARTIAL"
    if (newPaid >= grand - 0.01) {
      paymentStatus = "PAID"
    } else if (so.dueDate && so.dueDate.getTime() < Date.now()) {
      paymentStatus = "OVERDUE"
    }

    await prisma.$transaction([
      prisma.salesPaymentRecord.create({
        data: {
          salesOrderId: input.salesOrderId,
          amount,
          method: input.method || "BANK_TRANSFER",
          referenceNo: input.referenceNo?.trim() || null,
          remarks: input.remarks?.trim() || null,
          paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
          recordedById: access.userId,
        },
      }),
      prisma.salesOrder.update({
        where: { id: input.salesOrderId },
        data: { paidAmount: newPaid, paymentStatus },
      }),
    ])

    revalidatePath("/sales/collections")
    revalidatePath(`/sales/orders/${input.salesOrderId}`)
    revalidatePath("/sales/orders")
    revalidatePath("/sales")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to record payment.",
    }
  }
}
