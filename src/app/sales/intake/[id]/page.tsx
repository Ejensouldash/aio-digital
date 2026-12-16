import { notFound, redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getAllActiveSkus } from "@/lib/pricing/skuPricing"
import { IntakeDetailClient } from "@/components/sales/IntakeDetailClient"
import type { ServicePillar } from "@prisma/client"

export const dynamic = "force-dynamic"

export default async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES", "SALES_INTAKE"])) redirect("/sales")

  const { id } = await params
  const [intake, customers, skus] = await Promise.all([
    prisma.salesDocumentIntake.findUnique({ where: { id } }),
    prisma.customer.findMany({
      select: { id: true, customerCode: true, legalName: true },
      orderBy: { legalName: "asc" },
    }),
    getAllActiveSkus(),
  ])

  if (!intake) notFound()

  const extracted = (intake.extractedData as Record<string, unknown> | null) || {}
  const rawItems = Array.isArray(extracted.items) ? extracted.items : []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = rawItems.map((it: any) => ({
    sku: "",
    description: String(it.description || ""),
    uom: String(it.uom || "PACKAGE"),
    qtyOrdered: Number(it.qty || 1),
    unitPrice: Number(it.unitPrice || 0),
  }))

  return (
    <IntakeDetailClient
      intake={{
        id: intake.id,
        fileName: intake.fileName,
        pillar: (intake.pillar as ServicePillar) || "LED",
        matchedCustomerId: intake.matchedCustomerId,
        poNumber: String(extracted.poNumber || ""),
        errorMessage: intake.errorMessage,
        items,
      }}
      customers={customers}
      skus={skus}
    />
  )
}
