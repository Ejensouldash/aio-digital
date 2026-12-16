import { NextRequest, NextResponse } from "next/server"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const access = await getAccessInfo()
  if (!access) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await context.params
  const order = await prisma.salesOrder.findUnique({
    where: { id },
    include: {
      customer: { include: { addresses: { take: 1 } } },
      items: true,
      createdBy: { select: { name: true } },
    },
  })

  if (!order) return NextResponse.json({ error: "Sales Order not found" }, { status: 404 })

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })

  doc.setFontSize(18)
  doc.setFont("helvetica", "bold")
  doc.text("BUBBLESO2 DIGITAL SDN. BHD.", 14, 20)

  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.text("LED · Content Creation · Advertisement · System AIO · Rental", 14, 26)

  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text("SALES ORDER", 196, 20, { align: "right" })
  doc.setFontSize(10)
  doc.text(order.internalSoNo, 196, 26, { align: "right" })

  doc.setDrawColor(200)
  doc.line(14, 31, 196, 31)

  doc.setFontSize(9)
  doc.setFont("helvetica", "bold")
  doc.text("BILL TO:", 14, 39)
  doc.setFont("helvetica", "normal")
  doc.text(order.customer.legalName, 14, 44)
  doc.text(`Client Code: ${order.customer.customerCode}`, 14, 49)
  if (order.customer.addresses[0]?.fullAddress) {
    const addrLines = doc.splitTextToSize(order.customer.addresses[0].fullAddress, 85)
    doc.text(addrLines, 14, 54)
  }

  doc.setFont("helvetica", "bold")
  doc.text("ORDER DETAILS:", 120, 39)
  doc.setFont("helvetica", "normal")
  doc.text(`Pillar: ${order.pillar}`, 120, 44)
  doc.text(`PO Ref: ${order.poNumber || "-"}`, 120, 49)
  doc.text(`Terms: ${order.paymentTermsSnapshot || "30 DAYS"}`, 120, 54)
  doc.text(`Order Date: ${(order.orderDate || order.createdAt).toISOString().slice(0, 10)}`, 120, 59)

  autoTable(doc, {
    startY: 70,
    head: [["#", "SKU", "Description", "UOM", "Qty", "Unit Price (RM)", "Total (RM)"]],
    body: order.items.map((it, idx) => [
      String(idx + 1),
      it.sku || "-",
      it.descriptionSnapshot,
      it.uom,
      Number(it.qtyOrdered).toFixed(2),
      Number(it.unitPrice).toFixed(2),
      Number(it.lineTotal).toFixed(2),
    ]),
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
    columnStyles: {
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
  })

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 130
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text(
    `GRAND TOTAL: RM ${Number(order.grandTotal).toLocaleString("en-MY", { minimumFractionDigits: 2 })}`,
    196,
    finalY + 12,
    { align: "right" }
  )

  const pdfBuffer = Buffer.from(doc.output("arraybuffer"))
  const download = request.nextUrl.searchParams.get("download") === "true"

  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${order.internalSoNo}.pdf"`,
    },
  })
}
