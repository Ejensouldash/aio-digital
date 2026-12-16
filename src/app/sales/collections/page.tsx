import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { CollectionsClient, type CollectionOrderRow } from "@/components/sales/CollectionsClient"

export const dynamic = "force-dynamic"

export default async function CollectionsPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES_COLLECTIONS", "SALES"])) redirect("/sales")

  const rawOrders = await prisma.salesOrder.findMany({
    orderBy: [{ paymentStatus: "asc" }, { dueDate: "asc" }],
    include: { customer: { select: { legalName: true } } },
  })

  const orders: CollectionOrderRow[] = rawOrders.map((o) => ({
    id: o.id,
    internalSoNo: o.internalSoNo,
    customerName: o.customer.legalName,
    pillar: o.pillar,
    grandTotal: Number(o.grandTotal),
    paidAmount: Number(o.paidAmount),
    paymentStatus: o.paymentStatus,
    dueDate: o.dueDate ? o.dueDate.toISOString() : null,
  }))

  return <CollectionsClient orders={orders} />
}
