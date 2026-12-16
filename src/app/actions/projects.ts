"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { putObjectWithFallback, deleteObjectSafe } from "@/lib/r2"
import type {
  ProjectAssetCategory,
  ProjectStatus,
  ProjectTaskStatus,
  ServicePillar,
} from "@prisma/client"

export async function getDigitalProjects() {
  try {
    const projects = await prisma.digitalProject.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true } },
        approvedBy: { select: { id: true, name: true } },
        customer: { select: { id: true, legalName: true, customerCode: true } },
        _count: {
          select: {
            tasks: true,
            bqItems: true,
            assets: true,
            purchaseOrders: true,
            deliveryOrders: true,
            invoices: true,
          },
        },
        tasks: { select: { status: true } },
        qaSessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { overallResult: true },
        },
      },
    })

    const formatted = projects.map((p) => {
      const totalTasks = p.tasks.length
      const completedTasks = p.tasks.filter((t) => t.status === "COMPLETED").length
      const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

      return {
        id: p.id,
        projectCode: p.projectCode,
        pillar: p.pillar,
        title: p.title,
        description: p.description,
        siteOrPlatform: p.siteOrPlatform,
        projectManager: p.projectManager,
        clientName: p.clientName || p.customer?.legalName || null,
        status: p.status,
        startDate: p.startDate ? p.startDate.toISOString() : null,
        targetCompletionDate: p.targetCompletionDate ? p.targetCompletionDate.toISOString() : null,
        totalBqAmount: p.totalBqAmount,
        totalPoAmount: p.totalPoAmount,
        totalInvoicedAmount: p.totalInvoicedAmount,
        counts: p._count,
        progressPercent,
        qaStatus: p.qaSessions[0]?.overallResult || "PENDING",
        createdAt: p.createdAt.toISOString(),
      }
    })

    return { success: true, data: formatted }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch projects."
    return { success: false, error: msg }
  }
}

export async function getDigitalProjectById(id: string) {
  try {
    const project = await prisma.digitalProject.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        customer: { select: { id: true, legalName: true, customerCode: true } },
        salesOrder: { select: { id: true, internalSoNo: true, grandTotal: true } },
        bqItems: { orderBy: { orderIndex: "asc" } },
        tasks: {
          orderBy: [{ currentWeek: "asc" }, { createdAt: "asc" }],
          include: { rescheduleLogs: { orderBy: { createdAt: "desc" } } },
        },
        assets: { orderBy: { createdAt: "desc" } },
        purchaseOrders: { orderBy: { issueDate: "desc" } },
        deliveryOrders: { orderBy: { receivedDate: "desc" } },
        invoices: { orderBy: { invoiceDate: "desc" } },
        auditLogs: { orderBy: { createdAt: "desc" } },
        qaSessions: {
          orderBy: { createdAt: "desc" },
          include: { items: { orderBy: { orderIndex: "asc" } } },
        },
      },
    })

    if (!project) return { success: false, error: "Project not found." }
    return { success: true, data: project }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to load project."
    return { success: false, error: msg }
  }
}

async function nextProjectCode(): Promise<string> {
  const year = new Date().getFullYear()
  const prefix = `BO2D-${year}-`
  const last = await prisma.digitalProject.findFirst({
    where: { projectCode: { startsWith: prefix } },
    orderBy: { projectCode: "desc" },
    select: { projectCode: true },
  })
  const lastSeq = last ? parseInt(last.projectCode.replace(prefix, ""), 10) || 0 : 0
  return `${prefix}${String(lastSeq + 1).padStart(3, "0")}`
}

export async function createDigitalProject(formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const title = String(formData.get("title") || "").trim()
    if (!title) return { success: false, error: "Project title is required." }

    const pillar = (String(formData.get("pillar") || "LED") as ServicePillar) || "LED"
    const description = String(formData.get("description") || "").trim() || null
    const siteOrPlatform = String(formData.get("siteOrPlatform") || "").trim() || null
    const projectManager = String(formData.get("projectManager") || "").trim() || access.name || null
    const customerId = String(formData.get("customerId") || "").trim() || null
    let clientName = String(formData.get("clientName") || "").trim() || null
    const startRaw = String(formData.get("startDate") || "").trim()
    const targetRaw = String(formData.get("targetCompletionDate") || "").trim()

    if (customerId && !clientName) {
      const cust = await prisma.customer.findUnique({
        where: { id: customerId },
        select: { legalName: true },
      })
      clientName = cust?.legalName || null
    }

    const projectCode = await nextProjectCode()

    const created = await prisma.digitalProject.create({
      data: {
        projectCode,
        pillar,
        title,
        description,
        siteOrPlatform,
        projectManager,
        customerId,
        clientName,
        startDate: startRaw ? new Date(startRaw) : null,
        targetCompletionDate: targetRaw ? new Date(targetRaw) : null,
        createdById: access.userId,
        auditLogs: {
          create: {
            action: "PROJECT_CREATED",
            details: `Registered ${pillar} project ${projectCode}`,
            actorName: access.name || "Team Member",
          },
        },
      },
    })

    revalidatePath("/projects")
    revalidatePath("/dashboard")
    return { success: true, projectId: created.id }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create project."
    return { success: false, error: msg }
  }
}

export async function createProjectFromSalesOrder(salesOrderId: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const existing = await prisma.digitalProject.findUnique({
      where: { salesOrderId },
      select: { id: true },
    })
    if (existing) {
      return { success: true, projectId: existing.id, alreadyExisted: true }
    }

    const so = await prisma.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: { customer: true, items: true },
    })
    if (!so) return { success: false, error: "Sales order not found." }

    const projectCode = await nextProjectCode()
    const totalBq = so.items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0)

    const project = await prisma.digitalProject.create({
      data: {
        projectCode,
        pillar: so.pillar,
        title: `${so.customer.legalName} — ${so.internalSoNo}`,
        description: so.orderRemarks || `Auto-created from Sales Order ${so.internalSoNo}`,
        clientName: so.customer.legalName,
        customerId: so.customerId,
        salesOrderId: so.id,
        projectManager: access.name || so.customer.salesRep || null,
        status: "APPROVED",
        approvedAt: new Date(),
        approvedById: access.userId,
        totalBqAmount: totalBq,
        createdById: access.userId,
        bqItems: {
          create: so.items.map((it, idx) => ({
            category: "DIGITAL DELIVERABLES",
            itemCode: it.sku || null,
            description: it.descriptionSnapshot,
            quantity: Number(it.qtyOrdered || 1),
            unit: it.uom || "PACKAGE",
            unitRate: Number(it.unitPrice || 0),
            amount: Number(it.lineTotal || 0),
            orderIndex: idx,
          })),
        },
        auditLogs: {
          create: {
            action: "CONVERTED_FROM_SO",
            details: `Converted from Sales Order ${so.internalSoNo}`,
            actorName: access.name || "Team Member",
          },
        },
      },
    })

    revalidatePath("/projects")
    revalidatePath(`/sales/orders/${salesOrderId}`)
    revalidatePath("/dashboard")
    return { success: true, projectId: project.id }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create project from order."
    return { success: false, error: msg }
  }
}

export async function updateProjectStatusAction(
  projectId: string,
  status: ProjectStatus,
  remarks?: string
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const data: Record<string, unknown> = { status }
    if (status === "PENDING_APPROVAL") {
      data.submittedForApprovalAt = new Date()
    } else if (status === "APPROVED") {
      data.approvedById = access.userId
      data.approvedAt = new Date()
      if (remarks) data.approvalRemarks = remarks
    } else if (status === "COMPLETED") {
      data.actualCompletionDate = new Date()
    } else if (remarks) {
      data.approvalRemarks = remarks
    }

    await prisma.$transaction([
      prisma.digitalProject.update({
        where: { id: projectId },
        data,
      }),
      prisma.digitalProjectAuditLog.create({
        data: {
          projectId,
          action: `STATUS_${status}`,
          details: remarks || `Project status changed to ${status}`,
          actorName: access.name || "Team Member",
        },
      }),
    ])

    revalidatePath("/projects")
    revalidatePath("/projects/approvals")
    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update project status."
    return { success: false, error: msg }
  }
}

export async function saveProjectBqItems(
  projectId: string,
  items: Array<{
    category: string
    itemCode?: string
    description: string
    quantity: number
    unit: string
    unitRate: number
    amount: number
  }>
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const cleanItems = items
      .filter((it) => it.description.trim().length > 0)
      .map((it, idx) => {
        const qty = Number(it.quantity) || 0
        const rate = Number(it.unitRate) || 0
        const amt = Math.round(qty * rate * 100) / 100
        return {
          projectId,
          category: it.category || "GENERAL",
          itemCode: it.itemCode?.trim() || null,
          description: it.description.trim(),
          quantity: qty,
          unit: it.unit || "PACKAGE",
          unitRate: rate,
          amount: amt,
          orderIndex: idx,
        }
      })

    const totalBqAmount = Math.round(cleanItems.reduce((s, it) => s + it.amount, 0) * 100) / 100

    await prisma.$transaction([
      prisma.digitalProjectBqItem.deleteMany({ where: { projectId } }),
      ...(cleanItems.length > 0
        ? [prisma.digitalProjectBqItem.createMany({ data: cleanItems })]
        : []),
      prisma.digitalProject.update({
        where: { id: projectId },
        data: { totalBqAmount },
      }),
      prisma.digitalProjectAuditLog.create({
        data: {
          projectId,
          action: "COSTING_UPDATED",
          details: `Updated ${cleanItems.length} costing items (Total: RM ${totalBqAmount.toFixed(2)})`,
          actorName: access.name || "Team Member",
        },
      }),
    ])

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects")
    revalidatePath("/projects/financial")
    return { success: true, totalBqAmount }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save costing items."
    return { success: false, error: msg }
  }
}

export async function createProjectTask(
  projectId: string,
  plannedWeek: number,
  taskName: string,
  description: string,
  assignedTo: string
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.$transaction([
      prisma.digitalProjectTask.create({
        data: {
          projectId,
          taskName: taskName.trim(),
          description: description.trim() || null,
          assignedTo: assignedTo.trim() || null,
          plannedWeek: Math.max(1, plannedWeek),
          currentWeek: Math.max(1, plannedWeek),
          status: "PENDING",
        },
      }),
      prisma.digitalProjectAuditLog.create({
        data: {
          projectId,
          action: "TASK_ADDED",
          details: `Added Week ${plannedWeek} task: ${taskName.trim()}`,
          actorName: access.name || "Team Member",
        },
      }),
    ])

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/timeline")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create task."
    return { success: false, error: msg }
  }
}

export async function updateProjectTaskStatus(
  taskId: string,
  projectId: string,
  status: ProjectTaskStatus
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.digitalProjectTask.update({
      where: { id: taskId },
      data: {
        status,
        progressPercent: status === "COMPLETED" ? 100 : status === "IN_PROGRESS" ? 50 : 0,
      },
    })

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/timeline")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update task status."
    return { success: false, error: msg }
  }
}

export async function rescheduleProjectTask(
  taskId: string,
  projectId: string,
  targetWeek: number,
  reason: string
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }
    if (!reason.trim()) return { success: false, error: "Delay justification reason is required." }

    const existing = await prisma.digitalProjectTask.findUnique({ where: { id: taskId } })
    if (!existing) return { success: false, error: "Task not found." }

    await prisma.$transaction([
      prisma.digitalProjectTask.update({
        where: { id: taskId },
        data: {
          currentWeek: Math.max(1, targetWeek),
          status: "DELAYED",
        },
      }),
      prisma.digitalProjectTaskRescheduleLog.create({
        data: {
          taskId,
          fromWeek: existing.currentWeek,
          toWeek: Math.max(1, targetWeek),
          reason: reason.trim(),
          recordedBy: access.name || "Team Member",
        },
      }),
      prisma.digitalProjectAuditLog.create({
        data: {
          projectId,
          action: "TASK_RESCHEDULED",
          details: `Moved "${existing.taskName}" from Week ${existing.currentWeek} to Week ${targetWeek}: ${reason.trim()}`,
          actorName: access.name || "Team Member",
        },
      }),
    ])

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/timeline")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to reschedule task."
    return { success: false, error: msg }
  }
}

export async function uploadProjectAsset(projectId: string, formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const title = String(formData.get("title") || "").trim()
    const assetCategory = (String(formData.get("assetCategory") || "BRIEF") as ProjectAssetCategory) || "BRIEF"
    const notes = String(formData.get("notes") || "").trim() || null
    const externalUrl = String(formData.get("externalUrl") || "").trim()
    const file = formData.get("file") as File | null

    let fileUrl = externalUrl
    let fileType = "LINK"
    let fileSize: number | null = null

    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer())
      const ext = file.name.split(".").pop()?.toLowerCase() || "bin"
      fileType = file.type.startsWith("image/")
        ? "IMAGE"
        : file.type === "application/pdf" || ext === "pdf"
          ? "PDF"
          : file.type.startsWith("video/")
            ? "VIDEO"
            : "DOCUMENT"
      fileSize = file.size
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_")
      const stored = await putObjectWithFallback(
        `projects/${projectId}/assets/${Date.now()}-${safeName}`,
        buffer,
        file.type || "application/octet-stream"
      )
      fileUrl = stored.url || stored.key
    }

    if (!fileUrl) {
      return { success: false, error: "Please upload a file or provide an asset link." }
    }

    const asset = await prisma.digitalProjectAsset.create({
      data: {
        projectId,
        title: title || file?.name || "Project Asset",
        assetCategory,
        fileUrl,
        fileType,
        fileSize,
        notes,
        uploadedBy: access.name || "Team Member",
      },
    })

    revalidatePath(`/projects/${projectId}`)
    return { success: true, asset }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to upload asset."
    return { success: false, error: msg }
  }
}

export async function deleteProjectAsset(assetId: string, projectId: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const existing = await prisma.digitalProjectAsset.findUnique({ where: { id: assetId } })
    if (existing?.fileUrl && !existing.fileUrl.startsWith("data:") && !existing.fileUrl.startsWith("http")) {
      await deleteObjectSafe(existing.fileUrl).catch(() => null)
    }

    await prisma.digitalProjectAsset.delete({ where: { id: assetId } })
    revalidatePath(`/projects/${projectId}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to delete asset."
    return { success: false, error: msg }
  }
}

export async function saveProjectQaSession(
  projectId: string,
  payload: {
    qaId?: string
    reviewerName?: string
    reviewerPhone?: string
    platformOrSite?: string
    clientEntity?: string
    startDate?: string
    endDate?: string
    overallResult: string
    notes?: string
    verifiedBySign?: string
    clientSign?: string
    items: Array<{
      deliverableTitle: string
      deliveryStatus: string
      qaResult: string
      remarks?: string
    }>
  }
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    let qaId = payload.qaId
    const cleanItems = payload.items
      .filter((it) => it.deliverableTitle.trim().length > 0)
      .map((it, idx) => ({
        deliverableTitle: it.deliverableTitle.trim(),
        deliveryStatus: it.deliveryStatus || "COMPLETED",
        qaResult: it.qaResult || "PASS",
        remarks: it.remarks?.trim() || null,
        orderIndex: idx,
      }))

    if (qaId) {
      await prisma.$transaction([
        prisma.digitalProjectQaItem.deleteMany({ where: { qaSessionId: qaId } }),
        prisma.digitalProjectQaSession.update({
          where: { id: qaId },
          data: {
            reviewerName: payload.reviewerName || null,
            reviewerPhone: payload.reviewerPhone || null,
            platformOrSite: payload.platformOrSite || null,
            clientEntity: payload.clientEntity || null,
            startDate: payload.startDate ? new Date(payload.startDate) : null,
            endDate: payload.endDate ? new Date(payload.endDate) : null,
            overallResult: payload.overallResult || "PENDING",
            notes: payload.notes || null,
            verifiedBySign: payload.verifiedBySign || null,
            verifiedByDate: payload.verifiedBySign ? new Date() : null,
            clientSign: payload.clientSign || null,
            clientSignDate: payload.clientSign ? new Date() : null,
            items: { create: cleanItems },
          },
        }),
      ])
    } else {
      const created = await prisma.digitalProjectQaSession.create({
        data: {
          projectId,
          reviewerName: payload.reviewerName || null,
          reviewerPhone: payload.reviewerPhone || null,
          platformOrSite: payload.platformOrSite || null,
          clientEntity: payload.clientEntity || null,
          startDate: payload.startDate ? new Date(payload.startDate) : null,
          endDate: payload.endDate ? new Date(payload.endDate) : null,
          overallResult: payload.overallResult || "PENDING",
          notes: payload.notes || null,
          verifiedBySign: payload.verifiedBySign || null,
          verifiedByDate: payload.verifiedBySign ? new Date() : null,
          clientSign: payload.clientSign || null,
          clientSignDate: payload.clientSign ? new Date() : null,
          items: { create: cleanItems },
        },
      })
      qaId = created.id
    }

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/dashboard")
    return { success: true, qaId }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save QA sign-off."
    return { success: false, error: msg }
  }
}

export async function createProjectPO(projectId: string, formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const poNumber = String(formData.get("poNumber") || "").trim()
    const vendorName = String(formData.get("vendorName") || "").trim()
    const amount = parseFloat(String(formData.get("amount") || "0")) || 0
    const notes = String(formData.get("notes") || "").trim() || null

    if (!poNumber || !vendorName || amount <= 0) {
      return { success: false, error: "PO Number, vendor name, and positive amount are required." }
    }

    await prisma.digitalProjectPO.create({
      data: { projectId, poNumber, vendorName, amount, notes },
    })

    const agg = await prisma.digitalProjectPO.aggregate({
      where: { projectId },
      _sum: { amount: true },
    })

    await prisma.digitalProject.update({
      where: { id: projectId },
      data: { totalPoAmount: agg._sum.amount || 0 },
    })

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/financial")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to record PO."
    return { success: false, error: msg }
  }
}

export async function createProjectDO(projectId: string, formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const doNumber = String(formData.get("doNumber") || "").trim()
    const vendorName = String(formData.get("vendorName") || "").trim()
    const receivedBy = String(formData.get("receivedBy") || "").trim() || access.name || "Team"
    const itemsSummary = String(formData.get("itemsSummary") || "").trim() || null
    const notes = String(formData.get("notes") || "").trim() || null

    if (!doNumber || !vendorName) {
      return { success: false, error: "Handover / DO number and vendor are required." }
    }

    await prisma.digitalProjectDO.create({
      data: { projectId, doNumber, vendorName, receivedBy, itemsSummary, notes },
    })

    revalidatePath(`/projects/${projectId}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to record handover/DO."
    return { success: false, error: msg }
  }
}

export async function createProjectInvoice(projectId: string, formData: FormData) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    const invoiceNumber = String(formData.get("invoiceNumber") || "").trim()
    const vendorName = String(formData.get("vendorName") || "").trim()
    const amount = parseFloat(String(formData.get("amount") || "0")) || 0
    const dueDateRaw = String(formData.get("dueDate") || "").trim()
    const notes = String(formData.get("notes") || "").trim() || null

    if (!invoiceNumber || !vendorName || amount <= 0) {
      return { success: false, error: "Invoice number, vendor, and positive amount are required." }
    }

    await prisma.digitalProjectInvoice.create({
      data: {
        projectId,
        invoiceNumber,
        vendorName,
        amount,
        dueDate: dueDateRaw ? new Date(dueDateRaw) : null,
        notes,
      },
    })

    const agg = await prisma.digitalProjectInvoice.aggregate({
      where: { projectId },
      _sum: { amount: true },
    })

    await prisma.digitalProject.update({
      where: { id: projectId },
      data: { totalInvoicedAmount: agg._sum.amount || 0 },
    })

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/financial")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create invoice."
    return { success: false, error: msg }
  }
}

export async function updateProjectInvoiceStatus(
  invoiceId: string,
  projectId: string,
  status: "PAID" | "UNPAID"
) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.digitalProjectInvoice.update({
      where: { id: invoiceId },
      data: { status },
    })

    revalidatePath(`/projects/${projectId}`)
    revalidatePath("/projects/financial")
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update invoice status."
    return { success: false, error: msg }
  }
}

export async function getAllProjectsApprovalsOverview() {
  try {
    const projects = await prisma.digitalProject.findMany({
      orderBy: [{ submittedForApprovalAt: "desc" }, { createdAt: "desc" }],
      include: {
        approvedBy: { select: { name: true } },
        _count: { select: { bqItems: true, tasks: true } },
      },
    })
    return { success: true, data: projects }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch approvals."
    return { success: false, error: msg }
  }
}

export async function getAllProjectsTimelineOverview() {
  try {
    const projects = await prisma.digitalProject.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        tasks: {
          orderBy: [{ currentWeek: "asc" }, { createdAt: "asc" }],
          include: { rescheduleLogs: { orderBy: { createdAt: "desc" } } },
        },
      },
    })
    return { success: true, data: projects }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch timeline overview."
    return { success: false, error: msg }
  }
}

export async function getAllProjectsFinancialOverview() {
  try {
    const projects = await prisma.digitalProject.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        purchaseOrders: { orderBy: { issueDate: "desc" } },
        deliveryOrders: { orderBy: { receivedDate: "desc" } },
        invoices: { orderBy: { invoiceDate: "desc" } },
      },
    })
    return { success: true, data: projects }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch financial overview."
    return { success: false, error: msg }
  }
}
