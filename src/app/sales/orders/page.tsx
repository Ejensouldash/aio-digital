import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getAllActiveSkus } from "@/lib/pricing/skuPricing"
import { OrdersListClient } from "@/components/sales/OrdersListClient"
import type { ServicePillarKey } from "@/lib/pillars"

export const dynamic = "force-dynamic"

export default async function SalesOrdersPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES_ORDERS", "SALES_ORDERS_CREATE", "SALES"])) redirect("/sales")

  const [rawOrders, customers, skus] = await Promise.all([
    prisma.salesOrder.findMany({
      orderBy: { createdAt: "desc" },
      take: 150,
      include: {
        customer: { select: { legalName: true, customerCode: true } },
        items: { select: { id: true } },
        linkedProject: { select: { id: true } },
      },
    }),
    prisma.customer.findMany({
      select: { id: true, customerCode: true, legalName: true, primaryPillar: true },
      orderBy: { legalName: "asc" },
    }),
    getAllActiveSkus(),
  ])

  const orders = rawOrders.map((o) => ({
    id: o.id,
    internalSoNo: o.internalSoNo,
    pillar: o.pillar as ServicePillarKey,
    customerName: o.customer.legalName,
    customerCode: o.customer.customerCode,
    poNumber: o.poNumber,
    itemCount: o.items.length,
    grandTotal: Number(o.grandTotal),
    paidAmount: Number(o.paidAmount),
    paymentStatus: o.paymentStatus,
    status: o.status,
    createdAt: o.createdAt.toISOString(),
    linkedProjectId: o.linkedProject?.id || null,
  }))

  return <OrdersListClient orders={orders} customers={customers} skus={skus} />
}
