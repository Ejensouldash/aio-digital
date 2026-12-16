import { NextResponse } from "next/server"
import ExcelJS from "exceljs"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"

export async function GET() {
  const access = await getAccessInfo()
  if (!access) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const orders = await prisma.salesOrder.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true, items: true },
  })

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet("Digital Sales Orders")

  sheet.columns = [
    { header: "SO Number", key: "so", width: 18 },
    { header: "Pillar", key: "pillar", width: 18 },
    { header: "Customer Code", key: "code", width: 14 },
    { header: "Customer Name", key: "customer", width: 32 },
    { header: "PO Number", key: "po", width: 18 },
    { header: "Order Date", key: "date", width: 14 },
    { header: "Grand Total (MYR)", key: "total", width: 18 },
    { header: "Paid (MYR)", key: "paid", width: 16 },
    { header: "Payment Status", key: "payStatus", width: 16 },
    { header: "Order Status", key: "status", width: 16 },
  ]

  for (const o of orders) {
    sheet.addRow({
      so: o.internalSoNo,
      pillar: o.pillar,
      code: o.customer.customerCode,
      customer: o.customer.legalName,
      po: o.poNumber || "-",
      date: (o.orderDate || o.createdAt).toISOString().slice(0, 10),
      total: Number(o.grandTotal),
      paid: Number(o.paidAmount),
      payStatus: o.paymentStatus,
      status: o.status,
    })
  }

  sheet.getRow(1).font = { bold: true }

  const buffer = await workbook.xlsx.writeBuffer()
  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="bubbleso2-digital-sales-orders.xlsx"',
    },
  })
}
