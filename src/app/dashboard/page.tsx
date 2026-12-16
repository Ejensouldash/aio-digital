import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule, hasModule } from "@/lib/access"
import {
  DigitalControlTower,
  type DashboardIntakeRow,
  type DashboardOrderRow,
  type DashboardProjectRow,
} from "@/components/dashboard/DigitalControlTower"
import type { ServicePillarKey } from "@/lib/pillars"
import { getServerNowMs } from "@/lib/dateTime"
import { loadCustomerHealthDataset } from "@/lib/client-health-loader"

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")

  if (!hasAnyModule(access, ["DASHBOARD_VIEW", "DASHBOARD_FOLLOWUPS", "DASHBOARD"])) {
    return (
      <div className="max-w-2xl mx-auto mt-16 bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <h2 className="text-xl font-black text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-500 mt-2">
          Your account does not currently have access to the Digital Dashboard. Please contact your administrator.
        </p>
      </div>
    )
  }

  const serverNowMs = getServerNowMs()

  const [rawOrders, rawProjects, customers, rawIntakes] = await Promise.all([
    prisma.salesOrder
      .findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          internalSoNo: true,
          customerId: true,
          pillar: true,
          grandTotal: true,
          paidAmount: true,
          paymentStatus: true,
          status: true,
          orderDate: true,
          createdAt: true,
          dueDate: true,
          customer: { select: { legalName: true } },
        },
      })
      .catch(() => []),
    prisma.digitalProject
      .findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          projectCode: true,
          title: true,
          pillar: true,
          status: true,
          clientName: true,
          totalBqAmount: true,
          tasks: { select: { status: true } },
          qaSessions: { orderBy: { createdAt: "desc" }, take: 1, select: { overallResult: true } },
        },
      })
      .catch(() => []),
    loadCustomerHealthDataset(serverNowMs),
    prisma.salesDocumentIntake
      .findMany({
        where: { status: { in: ["UPLOADED", "PROCESSING", "NEEDS_REVIEW"] } },
        orderBy: { createdAt: "desc" },
        take: 25,
        select: {
          id: true,
          fileName: true,
          pillar: true,
          status: true,
          createdAt: true,
        },
      })
      .catch(() => []),
  ])

  const orders: DashboardOrderRow[] = rawOrders.map((o) => ({
    id: o.id,
    internalSoNo: o.internalSoNo,
    customerId: o.customerId,
    customerName: o.customer?.legalName || "Unknown Client",
    pillar: o.pillar as ServicePillarKey,
    grandTotal: Number(o.grandTotal || 0),
    paidAmount: Number(o.paidAmount || 0),
    paymentStatus: o.paymentStatus,
    status: o.status,
    orderDate: (o.orderDate || o.createdAt).toISOString(),
    dueDate: o.dueDate ? o.dueDate.toISOString() : null,
  }))

  const projects: DashboardProjectRow[] = rawProjects.map((p) => {
    const totalTasks = p.tasks.length
    const completed = p.tasks.filter((t) => t.status === "COMPLETED").length
    const delayed = p.tasks.filter((t) => t.status === "DELAYED").length
    return {
      id: p.id,
      projectCode: p.projectCode,
      title: p.title,
      pillar: p.pillar as ServicePillarKey,
      status: p.status,
      clientName: p.clientName,
      totalBqAmount: p.totalBqAmount,
      progressPercent: totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0,
      delayedTaskCount: delayed,
      qaStatus: p.qaSessions[0]?.overallResult || "PENDING",
    }
  })

  const pendingIntakes: DashboardIntakeRow[] = rawIntakes.map((i) => ({
    id: i.id,
    fileName: i.fileName,
    pillar: (i.pillar as ServicePillarKey | null) || null,
    status: i.status,
    createdAt: i.createdAt.toISOString(),
  }))

  return (
    <DigitalControlTower
      orders={orders}
      projects={projects}
      customers={customers}
      pendingIntakes={pendingIntakes}
      serverNowMs={serverNowMs}
      canLogFollowUps={hasModule(access, "DASHBOARD_FOLLOWUPS")}
    />
  )
}
