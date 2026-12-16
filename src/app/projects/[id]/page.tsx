import { notFound, redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule, hasModule } from "@/lib/access"
import { getDigitalProjectById } from "@/app/actions/projects"
import { resolveProjectFileUrl } from "@/lib/r2"
import { ProjectDetailsClient } from "@/components/projects/ProjectDetailsClient"

export const dynamic = "force-dynamic"

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (
    !hasAnyModule(access, [
      "PROJECTS_CATALOG",
      "PROJECTS_TIMELINE",
      "PROJECTS_COSTING",
      "PROJECTS_QA",
      "PROJECTS_ASSETS",
      "PROJECTS_FINANCIAL",
      "PROJECTS_AI_REPORT",
      "PROJECTS_APPROVALS",
      "PROJECTS",
    ])
  ) {
    redirect("/dashboard")
  }

  const { id } = await params
  const { tab } = (await searchParams) || {}

  const res = await getDigitalProjectById(id)
  if (!res.success || !res.data) notFound()

  const p = res.data
  const serialized = {
    ...p,
    submittedForApprovalAt: p.submittedForApprovalAt?.toISOString() || null,
    approvedAt: p.approvedAt?.toISOString() || null,
    startDate: p.startDate?.toISOString() || null,
    targetCompletionDate: p.targetCompletionDate?.toISOString() || null,
    actualCompletionDate: p.actualCompletionDate?.toISOString() || null,
    aiGeneratedAt: p.aiGeneratedAt?.toISOString() || null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    salesOrder: p.salesOrder
      ? {
          id: p.salesOrder.id,
          internalSoNo: p.salesOrder.internalSoNo,
          grandTotal: Number(p.salesOrder.grandTotal || 0),
        }
      : null,
    bqItems: p.bqItems.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() })),
    tasks: p.tasks.map((t) => ({
      ...t,
      startDate: t.startDate?.toISOString() || null,
      endDate: t.endDate?.toISOString() || null,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
      rescheduleLogs: t.rescheduleLogs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    })),
    assets: p.assets.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
    proposals: p.proposals.map((prop) => ({
      ...prop,
      fileUrl: resolveProjectFileUrl(prop.fileKey, prop.fileUrl) || prop.fileUrl,
      createdAt: prop.createdAt.toISOString(),
    })),
    purchaseOrders: p.purchaseOrders.map((po) => ({
      ...po,
      fileUrl: resolveProjectFileUrl(po.fileKey, po.fileUrl),
      issueDate: po.issueDate.toISOString(),
      createdAt: po.createdAt.toISOString(),
    })),
    deliveryOrders: p.deliveryOrders.map((d) => ({
      ...d,
      fileUrl: resolveProjectFileUrl(d.fileKey, d.fileUrl),
      receivedDate: d.receivedDate.toISOString(),
      createdAt: d.createdAt.toISOString(),
    })),
    invoices: p.invoices.map((inv) => ({
      ...inv,
      fileUrl: resolveProjectFileUrl(inv.fileKey, inv.fileUrl),
      invoiceDate: inv.invoiceDate.toISOString(),
      dueDate: inv.dueDate?.toISOString() || null,
      createdAt: inv.createdAt.toISOString(),
    })),
    receipts: p.receipts.map((r) => ({
      ...r,
      fileUrl: resolveProjectFileUrl(r.fileKey, r.fileUrl),
      receiptDate: r.receiptDate.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })),
    supportingDocs: p.supportingDocs.map((doc) => ({
      ...doc,
      fileUrl: resolveProjectFileUrl(doc.fileKey, doc.fileUrl) || doc.fileUrl,
      createdAt: doc.createdAt.toISOString(),
    })),
    auditLogs: p.auditLogs.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
    qaSessions: p.qaSessions.map((q) => ({
      ...q,
      startDate: q.startDate?.toISOString() || null,
      endDate: q.endDate?.toISOString() || null,
      verifiedByDate: q.verifiedByDate?.toISOString() || null,
      clientSignDate: q.clientSignDate?.toISOString() || null,
      createdAt: q.createdAt.toISOString(),
      updatedAt: q.updatedAt.toISOString(),
      items: q.items.map((it) => ({
        ...it,
        createdAt: it.createdAt.toISOString(),
        updatedAt: it.updatedAt.toISOString(),
      })),
    })),
  }

  const tabPermissions = {
    timeline: hasModule(access, "PROJECTS_TIMELINE"),
    costing: hasModule(access, "PROJECTS_COSTING"),
    qa: hasModule(access, "PROJECTS_QA"),
    assets: hasModule(access, "PROJECTS_ASSETS"),
    financial: hasModule(access, "PROJECTS_FINANCIAL"),
    report: hasModule(access, "PROJECTS_AI_REPORT"),
    approvals: hasModule(access, "PROJECTS_APPROVALS"),
  }

  return (
    <ProjectDetailsClient
      project={serialized}
      initialTab={tab}
      tabPermissions={tabPermissions}
    />
  )
}
