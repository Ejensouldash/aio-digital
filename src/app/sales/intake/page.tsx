import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { IntakeClient } from "@/components/sales/IntakeClient"

export const dynamic = "force-dynamic"

export default async function SalesIntakePage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES", "SALES_INTAKE"])) redirect("/sales")

  const raw = await prisma.salesDocumentIntake.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      matchedCustomer: { select: { legalName: true } },
      salesOrder: { select: { id: true } },
    },
  })

  const intakes = raw.map((i) => ({
    id: i.id,
    fileName: i.fileName,
    pillar: i.pillar,
    status: i.status,
    customerName: i.matchedCustomer?.legalName || null,
    errorMessage: i.errorMessage,
    createdAt: i.createdAt.toISOString(),
    salesOrderId: i.salesOrder?.id || null,
  }))

  return <IntakeClient intakes={intakes} />
}
