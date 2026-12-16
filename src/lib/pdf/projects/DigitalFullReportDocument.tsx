import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import {
  pdfPalette,
  formatDateStr,
  formatRM,
  getPillarDisplay,
  BUBBLESO2_COMPANY_PROFILE,
} from "./pdf-utils"
import { PdfMarkdown } from "./pdf-markdown"

const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingHorizontal: 32,
    paddingBottom: 40,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: pdfPalette.body,
    backgroundColor: pdfPalette.white,
  },
  topAccentBar: {
    height: 4,
    backgroundColor: pdfPalette.navyDark,
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: pdfPalette.navyDark,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    width: "60%",
  },
  logo: {
    width: 96,
    height: 32,
    marginRight: 10,
    objectFit: "contain",
  },
  companyName: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 1,
  },
  companyText: {
    fontSize: 6.3,
    color: pdfPalette.muted,
    lineHeight: 1.32,
  },
  headerRight: {
    width: "36%",
    alignItems: "flex-end",
  },
  classBadge: {
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    fontSize: 6.2,
    fontFamily: "Helvetica-Bold",
    paddingVertical: 2,
    paddingHorizontal: 6,
    letterSpacing: 0.8,
    marginBottom: 3,
    textTransform: "uppercase",
  },
  docTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textAlign: "right",
  },
  metaText: {
    fontSize: 6.8,
    color: pdfPalette.muted,
    textAlign: "right",
    marginTop: 1,
  },
  projectBanner: {
    backgroundColor: pdfPalette.bgSubtle,
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    padding: 10,
    marginBottom: 10,
  },
  projectTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 3,
  },
  projectDesc: {
    fontSize: 7.5,
    color: pdfPalette.body,
    marginBottom: 6,
  },
  metaGrid: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.border,
    paddingTop: 6,
    marginBottom: 8,
    gap: 8,
  },
  metaCell: {
    flex: 1,
  },
  metaCellLabel: {
    fontSize: 6,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.muted,
    textTransform: "uppercase",
  },
  metaCellVal: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginTop: 1.5,
  },
  kpiGrid: {
    flexDirection: "row",
    gap: 7,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: pdfPalette.white,
    borderWidth: 1,
    borderColor: pdfPalette.border,
    padding: 6,
  },
  kpiLabel: {
    fontSize: 6,
    color: pdfPalette.muted,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },
  kpiVal: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginTop: 2,
  },
  kpiSub: {
    fontSize: 6,
    color: pdfPalette.muted,
    marginTop: 1,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 5,
    marginTop: 9,
    borderBottomWidth: 1.2,
    borderBottomColor: pdfPalette.navyDark,
    paddingBottom: 2.5,
  },
  aiContainer: {
    backgroundColor: pdfPalette.bgSubtle,
    borderWidth: 1,
    borderColor: pdfPalette.border,
    padding: 9,
    marginBottom: 10,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    paddingVertical: 4.5,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 6.8,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 4,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: pdfPalette.bgSubtle,
  },
  activeCell: {
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    borderRadius: 2,
    textAlign: "center",
    paddingVertical: 1.5,
    paddingHorizontal: 2.5,
    fontSize: 5.8,
    fontFamily: "Helvetica-Bold",
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 12,
  },
  signBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    padding: 8,
  },
  signTitle: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textTransform: "uppercase",
    marginBottom: 24,
  },
  signMeta: {
    fontSize: 6.8,
    color: pdfPalette.body,
    marginTop: 2,
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.border,
    paddingTop: 5,
    fontSize: 6.2,
    color: pdfPalette.muted,
  },
})

export interface DigitalFullReportDocumentProps {
  logoSource?: string
  project: {
    projectCode: string
    pillar: string
    title: string
    description?: string | null
    siteOrPlatform?: string | null
    projectManager?: string | null
    clientName?: string | null
    startDate?: string | Date | null
    targetCompletionDate?: string | Date | null
    status: string
    totalBqAmount?: number | null
    totalPoAmount?: number | null
    totalInvoicedAmount?: number | null
    aiSummary?: string | null
    salesOrderNo?: string | null
    tasks: Array<{
      id: string
      taskName: string
      description?: string | null
      assignedTo?: string | null
      plannedWeek: number
      currentWeek: number
      status: string
      progressPercent: number
      rescheduleLogs?: Array<{
        fromWeek: number
        toWeek: number
        reason: string
      }>
    }>
    bqItems: Array<{
      id: string
      category: string
      description: string
      quantity: number
      unit: string
      unitRate: number
      amount: number
    }>
    purchaseOrders?: Array<{
      id: string
      poNumber: string
      vendorName: string
      amount: number
      issueDate: string | Date
    }>
    deliveryOrders?: Array<{
      id: string
      doNumber: string
      vendorName: string
      receivedBy: string
      receivedDate: string | Date
      itemsSummary?: string | null
    }>
    invoices?: Array<{
      id: string
      invoiceNumber: string
      vendorName: string
      amount: number
      status: string
      invoiceDate: string | Date
    }>
    assets?: Array<{
      id: string
      title: string
      assetCategory: string
      fileType?: string | null
      fileUrl?: string | null
      uploadedBy?: string | null
    }>
    qaSessions?: Array<{
      reviewerName?: string | null
      clientEntity?: string | null
      overallResult?: string | null
      verifiedBySign?: string | null
      clientSign?: string | null
      notes?: string | null
      items: Array<{
        deliverableTitle: string
        deliveryStatus: string
        qaResult: string
        remarks?: string | null
      }>
    }>
  }
}

export function DigitalFullReportDocument({
  logoSource,
  project,
}: DigitalFullReportDocumentProps) {
  const totalTasks = project.tasks?.length || 0
  const completedTasks = project.tasks?.filter((t) => t.status === "COMPLETED").length || 0
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const totalBq =
    project.totalBqAmount ||
    project.bqItems.reduce((acc, it) => acc + (it.amount || 0), 0)
  const totalPo = project.totalPoAmount || 0
  const totalInv = project.totalInvoicedAmount || 0
  const budgetRemaining = totalBq - totalPo
  const latestQa = project.qaSessions?.[0]
  const qaItems = latestQa?.items || []
  const qaPassed = qaItems.filter((it) => it.qaResult === "PASS").length

  const maxWeek = Math.max(
    4,
    ...(project.tasks || []).map((t) => Math.max(t.plannedWeek || 1, t.currentWeek || 1))
  )
  const weeks = Array.from({ length: Math.min(maxWeek, 12) }, (_, i) => i + 1)

  return (
    <Document>
      {/* PAGE 1: Corporate Masthead, Project Profile, KPIs & AI Executive Appraisal */}
      <Page size="A4" style={styles.page}>
        <View style={styles.topAccentBar} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {logoSource ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={logoSource} style={styles.logo} />
            ) : (
              <Text style={styles.companyName}>BUBBLES O2</Text>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.companyName}>{BUBBLESO2_COMPANY_PROFILE.legalName}</Text>
              <Text style={styles.companyText}>
                Co. Reg No: {BUBBLESO2_COMPANY_PROFILE.registrationNo} · TIN:{" "}
                {BUBBLESO2_COMPANY_PROFILE.tin}
              </Text>
              <Text style={styles.companyText}>{BUBBLESO2_COMPANY_PROFILE.addressInline}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.classBadge}>Confidential · Executive Dossier</Text>
            <Text style={styles.docTitle}>PROJECT DOSSIER REPORT</Text>
            <Text style={styles.metaText}>Document Ref: {project.projectCode}</Text>
            <Text style={styles.metaText}>Issued: {formatDateStr(new Date())}</Text>
          </View>
        </View>

        <View style={styles.projectBanner}>
          <Text style={styles.projectTitle}>{project.title}</Text>
          {project.description && <Text style={styles.projectDesc}>{project.description}</Text>}

          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <Text style={styles.metaCellLabel}>Client / Account</Text>
              <Text style={styles.metaCellVal}>{project.clientName || "Internal"}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaCellLabel}>Service Pillar</Text>
              <Text style={styles.metaCellVal}>{getPillarDisplay(project.pillar)}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaCellLabel}>Site / Platform</Text>
              <Text style={styles.metaCellVal}>
                {project.siteOrPlatform || "Digital Channels"}
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaCellLabel}>Project Manager</Text>
              <Text style={styles.metaCellVal}>{project.projectManager || "Unassigned"}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaCellLabel}>Status / SO Ref</Text>
              <Text style={styles.metaCellVal}>
                {project.status.replaceAll("_", " ")}
                {project.salesOrderNo ? ` · ${project.salesOrderNo}` : ""}
              </Text>
            </View>
          </View>

          <View style={styles.kpiGrid}>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>Delivery Progress</Text>
              <Text style={[styles.kpiVal, { color: pdfPalette.emerald }]}>{progressPercent}%</Text>
              <Text style={styles.kpiSub}>
                {completedTasks} of {totalTasks} milestones
              </Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>Costing / BQ Ceiling</Text>
              <Text style={styles.kpiVal}>{formatRM(totalBq)}</Text>
              <Text style={styles.kpiSub}>{project.bqItems.length} line item(s)</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>Vendor POs Committed</Text>
              <Text style={styles.kpiVal}>{formatRM(totalPo)}</Text>
              <Text style={styles.kpiSub}>Balance: {formatRM(budgetRemaining)}</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={styles.kpiLabel}>QA &amp; Sign-Off</Text>
              <Text
                style={[
                  styles.kpiVal,
                  {
                    color:
                      latestQa?.overallResult === "PASSED"
                        ? pdfPalette.emerald
                        : pdfPalette.amber,
                  },
                ]}
              >
                {latestQa?.overallResult || "PENDING"}
              </Text>
              <Text style={styles.kpiSub}>
                {qaItems.length > 0 ? `${qaPassed}/${qaItems.length} verified` : "Awaiting QA"}
              </Text>
            </View>
          </View>
        </View>

        {/* Section 1: AI Synthesis */}
        <Text style={styles.sectionTitle}>
          Section 1 · Executive Appraisal &amp; Governance Synthesis
        </Text>
        <View style={styles.aiContainer}>
          {project.aiSummary ? (
            <PdfMarkdown markdown={project.aiSummary} />
          ) : (
            <Text style={{ fontSize: 7.5, color: pdfPalette.muted }}>
              No AI executive summary generated yet. Trigger &quot;Generate with AI&quot; in the
              Executive Report tab to populate executive narrative.
            </Text>
          )}
        </View>

        <View style={styles.footer} fixed>
          <Text>
            CONFIDENTIAL · {BUBBLESO2_COMPANY_PROFILE.legalName} — Executive Project Dossier (
            {project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>

      {/* PAGE 2: Work Plan Gantt Matrix, Task Register & Costing / BQ Breakdown */}
      <Page size="A4" style={styles.page}>
        <View style={styles.topAccentBar} />

        <Text style={styles.sectionTitle}>
          Section 2 · Work Plan, Weekly Matrix &amp; Milestone Register
        </Text>

        {/* Gantt Matrix */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={{ width: "4%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "36%" }}>Deliverable / Milestone</Text>
            <Text style={{ width: "16%" }}>Assigned PIC</Text>
            {weeks.map((w) => (
              <Text key={w} style={{ width: `${44 / weeks.length}%`, textAlign: "center" }}>
                W{w}
              </Text>
            ))}
          </View>
          {project.tasks.length > 0 ? (
            project.tasks.map((task, idx) => {
              const activeWeek = task.currentWeek || task.plannedWeek || 1
              return (
                <View
                  key={task.id}
                  style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                  wrap={false}
                >
                  <Text style={{ width: "4%", textAlign: "center", color: pdfPalette.muted }}>
                    {idx + 1}
                  </Text>
                  <Text style={{ width: "36%", fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                    {task.taskName}
                  </Text>
                  <Text style={{ width: "16%", color: pdfPalette.muted }}>
                    {task.assignedTo || "-"}
                  </Text>
                  {weeks.map((w) => (
                    <View
                      key={w}
                      style={{
                        width: `${44 / weeks.length}%`,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {w === activeWeek ? (
                        <Text style={styles.activeCell}>
                          {task.status === "COMPLETED" ? "DONE" : `${task.progressPercent || 0}%`}
                        </Text>
                      ) : (
                        <Text style={{ color: pdfPalette.border }}>·</Text>
                      )}
                    </View>
                  ))}
                </View>
              )
            })
          ) : (
            <View style={styles.tableRow}>
              <Text style={{ width: "100%", textAlign: "center", color: pdfPalette.muted }}>
                No deliverable tasks recorded yet.
              </Text>
            </View>
          )}
        </View>

        {/* Detailed Task List */}
        {project.tasks.length > 0 && (
          <View style={styles.table}>
            <View style={[styles.tableHeader, { backgroundColor: pdfPalette.navySoft }]}>
              <Text style={{ width: "5%", textAlign: "center" }}>#</Text>
              <Text style={{ width: "41%" }}>Deliverable &amp; Audit Notes</Text>
              <Text style={{ width: "18%" }}>Assigned PIC</Text>
              <Text style={{ width: "14%" }}>Week</Text>
              <Text style={{ width: "12%", textAlign: "center" }}>Status</Text>
              <Text style={{ width: "10%", textAlign: "right" }}>Progress</Text>
            </View>
            {project.tasks.map((task, idx) => (
              <View
                key={task.id}
                style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: "5%", textAlign: "center", color: pdfPalette.muted }}>
                  {idx + 1}
                </Text>
                <View style={{ width: "41%", paddingRight: 4 }}>
                  <Text style={{ fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                    {task.taskName}
                  </Text>
                  {task.description && (
                    <Text style={{ fontSize: 6.3, color: pdfPalette.muted }}>
                      {task.description}
                    </Text>
                  )}
                  {task.rescheduleLogs && task.rescheduleLogs.length > 0 && (
                    <Text style={{ fontSize: 6.2, color: pdfPalette.amber }}>
                      Delay W{task.rescheduleLogs[0].fromWeek}→W{task.rescheduleLogs[0].toWeek}:{" "}
                      {task.rescheduleLogs[0].reason}
                    </Text>
                  )}
                </View>
                <Text style={{ width: "18%" }}>{task.assignedTo || "Unassigned"}</Text>
                <Text style={{ width: "14%" }}>
                  W{task.currentWeek || 1}
                  {task.plannedWeek !== task.currentWeek ? ` (Orig W${task.plannedWeek})` : ""}
                </Text>
                <Text
                  style={{
                    width: "12%",
                    textAlign: "center",
                    fontFamily: "Helvetica-Bold",
                    fontSize: 6.5,
                    color:
                      task.status === "COMPLETED" ? pdfPalette.emerald : pdfPalette.navyDark,
                  }}
                >
                  {task.status}
                </Text>
                <Text style={{ width: "10%", textAlign: "right", fontFamily: "Helvetica-Bold" }}>
                  {task.progressPercent ?? (task.status === "COMPLETED" ? 100 : 0)}%
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Section 3: Costing / BQ Financial Breakdown */}
        <Text style={styles.sectionTitle}>
          Section 3 · Bill of Quantities (BQ) &amp; Quotation Ceiling
        </Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={{ width: "5%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "47%" }}>Category &amp; Deliverable Specification</Text>
            <Text style={{ width: "10%", textAlign: "center" }}>Unit</Text>
            <Text style={{ width: "10%", textAlign: "right" }}>Qty</Text>
            <Text style={{ width: "14%", textAlign: "right" }}>Rate (RM)</Text>
            <Text style={{ width: "14%", textAlign: "right" }}>Amount (RM)</Text>
          </View>

          {project.bqItems.length > 0 ? (
            project.bqItems.map((item, idx) => (
              <View
                key={item.id}
                style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: "5%", textAlign: "center", color: pdfPalette.muted }}>
                  {idx + 1}
                </Text>
                <View style={{ width: "47%", paddingRight: 4 }}>
                  <Text style={{ fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                    {item.description}
                  </Text>
                  <Text style={{ fontSize: 6.2, color: pdfPalette.muted }}>{item.category}</Text>
                </View>
                <Text style={{ width: "10%", textAlign: "center" }}>{item.unit}</Text>
                <Text style={{ width: "10%", textAlign: "right" }}>{Number(item.quantity || 0)}</Text>
                <Text style={{ width: "14%", textAlign: "right" }}>
                  {(item.unitRate || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                </Text>
                <Text style={{ width: "14%", textAlign: "right", fontFamily: "Helvetica-Bold" }}>
                  {(item.amount || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.tableRow}>
              <Text style={{ width: "100%", textAlign: "center", color: pdfPalette.muted }}>
                No costing / BQ items recorded.
              </Text>
            </View>
          )}

          <View
            style={[styles.tableRow, { backgroundColor: pdfPalette.navyDark, paddingVertical: 5 }]}
            wrap={false}
          >
            <Text
              style={{
                width: "72%",
                textAlign: "right",
                color: pdfPalette.white,
                fontFamily: "Helvetica-Bold",
              }}
            >
              TOTAL APPROVED COSTING / BQ CEILING:
            </Text>
            <Text
              style={{
                width: "28%",
                textAlign: "right",
                color: pdfPalette.white,
                fontFamily: "Helvetica-Bold",
              }}
            >
              {formatRM(totalBq)}
            </Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            CONFIDENTIAL · {BUBBLESO2_COMPANY_PROFILE.legalName} — Executive Project Dossier (
            {project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>

      {/* PAGE 3: Vendor Procurement, Briefs/Assets, QA Verification & Formal Signatures */}
      <Page size="A4" style={styles.page}>
        <View style={styles.topAccentBar} />

        {/* Section 4: Vendor PO & Finance Governance */}
        <Text style={styles.sectionTitle}>
          Section 4 · Vendor Procurement, POs &amp; Cost Governance
        </Text>
        <View style={[styles.kpiGrid, { marginBottom: 8 }]}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Costing Ceiling</Text>
            <Text style={styles.kpiVal}>{formatRM(totalBq)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Vendor POs ({project.purchaseOrders?.length || 0})</Text>
            <Text style={styles.kpiVal}>{formatRM(totalPo)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Vendor Invoiced ({project.invoices?.length || 0})</Text>
            <Text style={styles.kpiVal}>{formatRM(totalInv)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Budget Variance</Text>
            <Text
              style={[
                styles.kpiVal,
                { color: budgetRemaining < 0 ? pdfPalette.rose : pdfPalette.emerald },
              ]}
            >
              {formatRM(budgetRemaining)}
            </Text>
          </View>
        </View>

        {project.purchaseOrders && project.purchaseOrders.length > 0 && (
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={{ width: "22%" }}>PO Reference</Text>
              <Text style={{ width: "40%" }}>Vendor / Partner</Text>
              <Text style={{ width: "18%" }}>Issue Date</Text>
              <Text style={{ width: "20%", textAlign: "right" }}>Amount (RM)</Text>
            </View>
            {project.purchaseOrders.map((po, idx) => (
              <View
                key={po.id}
                style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: "22%", fontFamily: "Helvetica-Bold" }}>{po.poNumber}</Text>
                <Text style={{ width: "40%" }}>{po.vendorName}</Text>
                <Text style={{ width: "18%" }}>{formatDateStr(po.issueDate)}</Text>
                <Text style={{ width: "20%", textAlign: "right", fontFamily: "Helvetica-Bold" }}>
                  {formatRM(po.amount)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Section 5: Briefs, Mockups & Technical Specs */}
        <Text style={styles.sectionTitle}>
          Section 5 · Briefs, Mockups &amp; Technical Specifications ({project.assets?.length || 0})
        </Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={{ width: "6%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "44%" }}>Document / Asset Title</Text>
            <Text style={{ width: "26%" }}>Category</Text>
            <Text style={{ width: "12%", textAlign: "center" }}>Format</Text>
            <Text style={{ width: "12%", textAlign: "center" }}>Status</Text>
          </View>
          {project.assets && project.assets.length > 0 ? (
            project.assets.map((asset, idx) => (
              <View
                key={asset.id}
                style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: "6%", textAlign: "center", color: pdfPalette.muted }}>
                  {idx + 1}
                </Text>
                <Text style={{ width: "44%", fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                  {asset.title}
                </Text>
                <Text style={{ width: "26%" }}>{asset.assetCategory}</Text>
                <Text style={{ width: "12%", textAlign: "center" }}>{asset.fileType || "LINK"}</Text>
                <Text style={{ width: "12%", textAlign: "center", color: pdfPalette.emerald }}>
                  {asset.fileUrl ? "ATTACHED" : "LOGGED"}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.tableRow}>
              <Text style={{ width: "100%", textAlign: "center", color: pdfPalette.muted }}>
                No brief or specification files registered yet.
              </Text>
            </View>
          )}
        </View>

        {/* Section 6: QA & Client Delivery Sign-Off */}
        <Text style={styles.sectionTitle}>
          Section 6 · QA &amp; Client Delivery Sign-Off Verification
        </Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={{ width: "6%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "46%" }}>Deliverable / Quality Check</Text>
            <Text style={{ width: "18%", textAlign: "center" }}>Delivery Status</Text>
            <Text style={{ width: "14%", textAlign: "center" }}>QA Outcome</Text>
            <Text style={{ width: "16%" }}>Remarks</Text>
          </View>
          {qaItems.length > 0 ? (
            qaItems.map((it, idx) => (
              <View
                key={idx}
                style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
                wrap={false}
              >
                <Text style={{ width: "6%", textAlign: "center", color: pdfPalette.muted }}>
                  {idx + 1}
                </Text>
                <Text style={{ width: "46%", fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                  {it.deliverableTitle}
                </Text>
                <Text style={{ width: "18%", textAlign: "center" }}>{it.deliveryStatus}</Text>
                <Text
                  style={{
                    width: "14%",
                    textAlign: "center",
                    fontFamily: "Helvetica-Bold",
                    color: it.qaResult === "PASS" ? pdfPalette.emerald : pdfPalette.amber,
                  }}
                >
                  {it.qaResult}
                </Text>
                <Text style={{ width: "16%", fontSize: 6.5, color: pdfPalette.muted }}>
                  {it.remarks || "-"}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.tableRow}>
              <Text style={{ width: "100%", textAlign: "center", color: pdfPalette.muted }}>
                QA &amp; Client Sign-Off checklist has not been recorded yet.
              </Text>
            </View>
          )}
        </View>

        {/* Section 7: Formal Executive Endorsement */}
        <Text style={styles.sectionTitle}>
          Section 7 · Formal Closeout &amp; Executive Endorsement
        </Text>
        <View style={styles.signatureRow} wrap={false}>
          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Prepared By · Project Manager</Text>
            <Text style={styles.signMeta}>Name: {project.projectManager || "_________________"}</Text>
            <Text style={styles.signMeta}>Designation: Project Lead</Text>
            <Text style={styles.signMeta}>Date: {formatDateStr(new Date())}</Text>
          </View>

          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Verified By · Operations / QA Lead</Text>
            <Text style={styles.signMeta}>
              Name: {latestQa?.reviewerName || "_________________"}
            </Text>
            <Text style={styles.signMeta}>QA Result: {latestQa?.overallResult || "PENDING"}</Text>
            <Text style={styles.signMeta}>Date: ________________________</Text>
          </View>

          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Endorsed By · Executive / Client</Text>
            <Text style={styles.signMeta}>
              Name: {latestQa?.clientSign || "_________________"}
            </Text>
            <Text style={styles.signMeta}>Designation / Chop: ____________</Text>
            <Text style={styles.signMeta}>Date: ________________________</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            CONFIDENTIAL · {BUBBLESO2_COMPANY_PROFILE.legalName} — Executive Project Dossier (
            {project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
