import { NextRequest, NextResponse } from "next/server"
import { renderToBuffer } from "@react-pdf/renderer"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { getBubblesO2LogoBase64 } from "@/lib/pdf/projects/pdf-utils"
import { DigitalQuotationDocument } from "@/lib/pdf/projects/DigitalQuotationDocument"
import { DigitalBqDocument } from "@/lib/pdf/projects/DigitalBqDocument"
import { DigitalTimelineDocument } from "@/lib/pdf/projects/DigitalTimelineDocument"
import { DigitalQaDocument } from "@/lib/pdf/projects/DigitalQaDocument"
import { DigitalFullReportDocument } from "@/lib/pdf/projects/DigitalFullReportDocument"

export const runtime = "nodejs"

function safeFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "") || "DOCUMENT"
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const access = await getAccessInfo()
    if (!access) return new NextResponse("Unauthorized", { status: 401 })

    const { id } = await params
    const searchParams = request.nextUrl.searchParams
    const type = (searchParams.get("type") || "full-report").toLowerCase()
    const hidePricing = searchParams.get("hidePricing") === "true"

    const project = await prisma.digitalProject.findUnique({
      where: { id },
      include: {
        customer: { select: { legalName: true } },
        salesOrder: { select: { internalSoNo: true } },
        bqItems: { orderBy: { orderIndex: "asc" } },
        tasks: {
          orderBy: [{ currentWeek: "asc" }, { createdAt: "asc" }],
          include: { rescheduleLogs: { orderBy: { createdAt: "desc" } } },
        },
        assets: { orderBy: { createdAt: "desc" } },
        purchaseOrders: { orderBy: { issueDate: "desc" } },
        deliveryOrders: { orderBy: { receivedDate: "desc" } },
        invoices: { orderBy: { invoiceDate: "desc" } },
        qaSessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { items: { orderBy: { orderIndex: "asc" } } },
        },
      },
    })

    if (!project) return new NextResponse("Project not found", { status: 404 })

    const logoSource = await getBubblesO2LogoBase64()
    const code = safeFilename(project.projectCode)
    const resolvedClient = project.clientName || project.customer?.legalName || null

    let buffer: Buffer
    let filename: string

    switch (type) {
      case "quotation": {
        filename = `Quotation_${code}.pdf`
        buffer = await renderToBuffer(
          DigitalQuotationDocument({
            logoSource,
            project: {
              projectCode: project.projectCode,
              pillar: project.pillar,
              title: project.title,
              clientName: resolvedClient,
              siteOrPlatform: project.siteOrPlatform,
              projectManager: project.projectManager,
              startDate: project.startDate,
              targetCompletionDate: project.targetCompletionDate,
              salesOrderNo: project.salesOrder?.internalSoNo || null,
              bqItems: project.bqItems,
            },
          })
        )
        break
      }

      case "bq": {
        filename = `BQ_${code}${hidePricing ? "_Unpriced" : ""}.pdf`
        buffer = await renderToBuffer(
          DigitalBqDocument({
            logoSource,
            hidePricing,
            project: {
              projectCode: project.projectCode,
              pillar: project.pillar,
              title: project.title,
              clientName: resolvedClient,
              siteOrPlatform: project.siteOrPlatform,
              projectManager: project.projectManager,
              bqItems: project.bqItems,
            },
          })
        )
        break
      }

      case "timeline": {
        filename = `Timeline_${code}.pdf`
        buffer = await renderToBuffer(
          DigitalTimelineDocument({
            logoSource,
            project: {
              projectCode: project.projectCode,
              pillar: project.pillar,
              title: project.title,
              description: project.description,
              siteOrPlatform: project.siteOrPlatform,
              projectManager: project.projectManager,
              clientName: resolvedClient,
              startDate: project.startDate,
              targetCompletionDate: project.targetCompletionDate,
              status: project.status,
              tasks: project.tasks,
            },
          })
        )
        break
      }

      case "qa":
      case "uat": {
        filename = `QA_SignOff_${code}.pdf`
        const qa = project.qaSessions[0] || {
          reviewerName: project.projectManager,
          reviewerPhone: "",
          platformOrSite: project.siteOrPlatform,
          clientEntity: resolvedClient,
          overallResult: "PENDING",
          notes: "",
          verifiedBySign: project.projectManager,
          clientSign: "",
          items: project.bqItems.map((b) => ({
            deliverableTitle: b.description,
            deliveryStatus: "COMPLETED",
            qaResult: "PASS",
            remarks: "",
          })),
        }

        buffer = await renderToBuffer(
          DigitalQaDocument({
            logoSource,
            project: {
              projectCode: project.projectCode,
              pillar: project.pillar,
              title: project.title,
              clientName: resolvedClient,
              siteOrPlatform: project.siteOrPlatform,
              projectManager: project.projectManager,
            },
            qa,
          })
        )
        break
      }

      case "full-report":
      case "full":
      case "report":
      default: {
        filename = `Executive_Dossier_${code}.pdf`
        buffer = await renderToBuffer(
          DigitalFullReportDocument({
            logoSource,
            project: {
              projectCode: project.projectCode,
              pillar: project.pillar,
              title: project.title,
              description: project.description,
              siteOrPlatform: project.siteOrPlatform,
              projectManager: project.projectManager,
              clientName: resolvedClient,
              startDate: project.startDate,
              targetCompletionDate: project.targetCompletionDate,
              status: project.status,
              totalBqAmount: project.totalBqAmount,
              totalPoAmount: project.totalPoAmount,
              totalInvoicedAmount: project.totalInvoicedAmount,
              aiSummary: project.aiSummary,
              salesOrderNo: project.salesOrder?.internalSoNo || null,
              tasks: project.tasks,
              bqItems: project.bqItems,
              purchaseOrders: project.purchaseOrders,
              deliveryOrders: project.deliveryOrders,
              invoices: project.invoices,
              assets: project.assets,
              qaSessions: project.qaSessions,
            },
          })
        )
        break
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    })
  } catch (error) {
    console.error("Digital Project PDF generation error:", error)
    return new NextResponse("Failed to generate PDF document", { status: 500 })
  }
}
