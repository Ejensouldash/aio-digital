import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import {
  pdfPalette,
  formatDateStr,
  formatRM,
  getPillarDisplay,
  BUBBLESO2_COMPANY_PROFILE,
} from "./pdf-utils"

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingHorizontal: 34,
    paddingBottom: 42,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: pdfPalette.body,
    backgroundColor: pdfPalette.white,
  },
  topBand: {
    height: 4,
    backgroundColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 10,
    borderBottomWidth: 1.5,
    borderBottomColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  headerLeft: {
    width: "62%",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  logo: {
    width: 96,
    height: 34,
    marginRight: 10,
    objectFit: "contain",
  },
  companyDetails: {
    flex: 1,
  },
  companyName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 1.5,
  },
  companyReg: {
    fontSize: 6.8,
    color: pdfPalette.navySoft,
    fontFamily: "Helvetica-Bold",
    marginBottom: 2,
  },
  companyText: {
    fontSize: 6.4,
    color: pdfPalette.muted,
    lineHeight: 1.35,
  },
  headerRight: {
    width: "35%",
    alignItems: "flex-end",
  },
  docBadge: {
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  docTitle: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 2,
  },
  metaLabel: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginRight: 4,
  },
  metaValue: {
    fontSize: 7.2,
    color: pdfPalette.body,
  },
  particularsGrid: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  partLeft: {
    width: "60%",
    padding: 9,
    borderRightWidth: 1,
    borderRightColor: pdfPalette.border,
    backgroundColor: pdfPalette.bgSubtle,
  },
  partRight: {
    width: "40%",
    padding: 9,
    backgroundColor: pdfPalette.white,
  },
  sectionHeading: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 3,
  },
  clientName: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 3,
  },
  clientLine: {
    fontSize: 7.3,
    color: pdfPalette.body,
    lineHeight: 1.38,
    marginBottom: 1.5,
  },
  validityBox: {
    backgroundColor: pdfPalette.navySoft,
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    marginTop: 4,
    marginBottom: 5,
  },
  validityText: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.white,
    textAlign: "center",
    letterSpacing: 0.4,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    paddingVertical: 6,
    paddingHorizontal: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 7.2,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 6,
    paddingHorizontal: 5,
    alignItems: "flex-start",
  },
  tableRowAlt: {
    backgroundColor: pdfPalette.bgSubtle,
  },
  colNo: { width: "6%", textAlign: "center" },
  colDesc: { width: "48%", paddingRight: 6 },
  colQty: { width: "9%", textAlign: "right" },
  colUnit: { width: "11%", textAlign: "center" },
  colRate: { width: "13%", textAlign: "right" },
  colTotal: { width: "13%", textAlign: "right" },
  totalSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  notesSummary: {
    width: "52%",
    borderWidth: 1,
    borderColor: pdfPalette.border,
    backgroundColor: pdfPalette.bgSubtle,
    padding: 8,
  },
  totalBox: {
    width: "44%",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderBottomWidth: 1,
    borderBottomColor: pdfPalette.borderLight,
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    paddingHorizontal: 9,
    backgroundColor: pdfPalette.navyDark,
  },
  grandTotalLabel: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.white,
  },
  grandTotalVal: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.white,
  },
  termsSection: {
    borderWidth: 1,
    borderColor: pdfPalette.border,
    padding: 8,
    backgroundColor: pdfPalette.bgSubtle,
    marginBottom: 16,
  },
  termsTitle: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  termsItem: {
    fontSize: 6.8,
    color: pdfPalette.body,
    lineHeight: 1.4,
    marginBottom: 2,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  signBox: {
    width: "47%",
    borderWidth: 1,
    borderColor: pdfPalette.border,
    padding: 9,
  },
  signTitle: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textTransform: "uppercase",
    marginBottom: 26,
  },
  signField: {
    fontSize: 7,
    color: pdfPalette.body,
    marginBottom: 2.5,
  },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 34,
    right: 34,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.border,
    paddingTop: 5,
    fontSize: 6.5,
    color: pdfPalette.muted,
  },
})

export interface DigitalQuotationDocumentProps {
  logoSource?: string
  project: {
    projectCode: string
    pillar: string
    title: string
    clientName?: string | null
    siteOrPlatform?: string | null
    projectManager?: string | null
    startDate?: string | Date | null
    targetCompletionDate?: string | Date | null
    salesOrderNo?: string | null
    bqItems: Array<{
      id: string
      category: string
      description: string
      quantity: number
      unit: string
      unitRate: number
      amount: number
    }>
  }
}

export function DigitalQuotationDocument({
  logoSource,
  project,
}: DigitalQuotationDocumentProps) {
  const totalAmount = project.bqItems.reduce((acc, it) => acc + (it.amount || 0), 0)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.topBand} />

        {/* Corporate / Government Letterhead */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {logoSource ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={logoSource} style={styles.logo} />
            ) : (
              <Text style={styles.companyName}>BUBBLES O2</Text>
            )}
            <View style={styles.companyDetails}>
              <Text style={styles.companyName}>{BUBBLESO2_COMPANY_PROFILE.legalName}</Text>
              <Text style={styles.companyReg}>
                Co. Reg No: {BUBBLESO2_COMPANY_PROFILE.registrationNo} · TIN:{" "}
                {BUBBLESO2_COMPANY_PROFILE.tin}
              </Text>
              <Text style={styles.companyText}>{BUBBLESO2_COMPANY_PROFILE.addressInline}</Text>
              <Text style={styles.companyText}>
                Tel: {BUBBLESO2_COMPANY_PROFILE.phone} · Email: {BUBBLESO2_COMPANY_PROFILE.email}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.docBadge}>Official Commercial Document</Text>
            <Text style={styles.docTitle}>QUOTATION</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Quote No:</Text>
              <Text style={styles.metaValue}>QUO-{project.projectCode}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Date Issued:</Text>
              <Text style={styles.metaValue}>{formatDateStr(new Date())}</Text>
            </View>
            {project.salesOrderNo && (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Linked SO:</Text>
                <Text style={styles.metaValue}>{project.salesOrderNo}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Client & Commercial Particulars */}
        <View style={styles.particularsGrid}>
          <View style={styles.partLeft}>
            <Text style={styles.sectionHeading}>Addressed To / Client Entity</Text>
            <Text style={styles.clientName}>
              {project.clientName || "Valued Client / Internal Department"}
            </Text>
            <Text style={styles.clientLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Project Scope: </Text>
              {project.title}
            </Text>
            <Text style={styles.clientLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Service Pillar: </Text>
              {getPillarDisplay(project.pillar)}
            </Text>
            {project.siteOrPlatform && (
              <Text style={styles.clientLine}>
                <Text style={{ fontFamily: "Helvetica-Bold" }}>Site / Platform: </Text>
                {project.siteOrPlatform}
              </Text>
            )}
          </View>

          <View style={styles.partRight}>
            <Text style={styles.sectionHeading}>Reference &amp; Validity</Text>
            <View style={styles.validityBox}>
              <Text style={styles.validityText}>VALID FOR 30 DAYS FROM ISSUE DATE</Text>
            </View>
            <Text style={styles.clientLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Project Ref: </Text>
              {project.projectCode}
            </Text>
            <Text style={styles.clientLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Account Lead: </Text>
              {project.projectManager || "Digital Project Lead"}
            </Text>
            <Text style={styles.clientLine}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Delivery Window: </Text>
              {formatDateStr(project.startDate)} — {formatDateStr(project.targetCompletionDate)}
            </Text>
          </View>
        </View>

        {/* Itemized Schedule */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colNo}>NO</Text>
            <Text style={styles.colDesc}>CATEGORY &amp; DELIVERABLE SPECIFICATIONS</Text>
            <Text style={styles.colQty}>QTY</Text>
            <Text style={styles.colUnit}>UNIT</Text>
            <Text style={styles.colRate}>RATE (RM)</Text>
            <Text style={styles.colTotal}>AMOUNT (RM)</Text>
          </View>

          {project.bqItems.length > 0 ? (
            project.bqItems.map((item, idx) => {
              const isAlt = idx % 2 === 1
              return (
                <View
                  key={item.id || idx}
                  style={[styles.tableRow, isAlt ? styles.tableRowAlt : {}]}
                  wrap={false}
                >
                  <Text style={[styles.colNo, { color: pdfPalette.muted }]}>{idx + 1}</Text>
                  <View style={styles.colDesc}>
                    <Text style={{ fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                      {item.description}
                    </Text>
                    {item.category && (
                      <Text style={{ fontSize: 6.2, color: pdfPalette.muted, marginTop: 1.5 }}>
                        Category: {item.category}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.colQty}>{Number(item.quantity || 0)}</Text>
                  <Text style={styles.colUnit}>{item.unit}</Text>
                  <Text style={styles.colRate}>
                    {(item.unitRate || 0).toLocaleString("en-MY", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                  <Text style={[styles.colTotal, { fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }]}>
                    {(item.amount || 0).toLocaleString("en-MY", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
              )
            })
          ) : (
            <View style={styles.tableRow}>
              <Text style={{ width: "100%", textAlign: "center", color: pdfPalette.muted }}>
                No quotation line items recorded yet.
              </Text>
            </View>
          )}
        </View>

        {/* Financial Summary */}
        <View style={styles.totalSection} wrap={false}>
          <View style={styles.notesSummary}>
            <Text style={styles.termsTitle}>Payment &amp; Remittance Instructions</Text>
            <Text style={styles.termsItem}>
              • Payee: {BUBBLESO2_COMPANY_PROFILE.legalName}
            </Text>
            <Text style={styles.termsItem}>
              • Currency: Malaysian Ringgit (MYR)
            </Text>
            <Text style={styles.termsItem}>
              • Kindly quote reference <Text style={{ fontFamily: "Helvetica-Bold" }}>QUO-{project.projectCode}</Text> upon Purchase Order issuance.
            </Text>
          </View>

          <View style={styles.totalBox}>
            <View style={styles.totalRow}>
              <Text style={{ fontSize: 7.5, color: pdfPalette.muted }}>Subtotal (Excl. Tax):</Text>
              <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold" }}>
                {formatRM(totalAmount)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={{ fontSize: 7.5, color: pdfPalette.muted }}>Service Tax / SST (0%):</Text>
              <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold" }}>RM 0.00</Text>
            </View>
            <View style={styles.grandTotalRow}>
              <Text style={styles.grandTotalLabel}>TOTAL QUOTED AMOUNT:</Text>
              <Text style={styles.grandTotalVal}>{formatRM(totalAmount)}</Text>
            </View>
          </View>
        </View>

        {/* Terms & Conditions */}
        <View style={styles.termsSection} wrap={false}>
          <Text style={styles.termsTitle}>Standard Commercial Terms &amp; Conditions</Text>
          <Text style={styles.termsItem}>
            1. Validity: All rates quoted are in Ringgit Malaysia (MYR) and remain firm for 30 calendar days from the date of issuance.
          </Text>
          <Text style={styles.termsItem}>
            2. Payment Terms: 50% mobilization deposit upon Purchase Order confirmation and 50% balance within 30 days upon QA sign-off / Proof-of-Play handover.
          </Text>
          <Text style={styles.termsItem}>
            3. Scope &amp; Variations: Any additional media adaptation, airtime extension, or custom software scope outside the line items above shall be governed by a formal Variation Order (VO).
          </Text>
        </View>

        {/* Endorsement Signatures */}
        <View style={styles.signatureRow} wrap={false}>
          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Issued For {BUBBLESO2_COMPANY_PROFILE.legalName}</Text>
            <Text style={styles.signField}>Authorized Signature: ___________________________</Text>
            <Text style={styles.signField}>
              Name / PIC: {project.projectManager || "Authorized Representative"}
            </Text>
            <Text style={styles.signField}>Date: {formatDateStr(new Date())}</Text>
          </View>

          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Confirmed &amp; Accepted By Client</Text>
            <Text style={styles.signField}>Authorized Signature &amp; Stamp: ____________________</Text>
            <Text style={styles.signField}>Name &amp; Designation: ___________________________</Text>
            <Text style={styles.signField}>PO Reference &amp; Date: ___________________________</Text>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>
            {BUBBLESO2_COMPANY_PROFILE.legalName} ({BUBBLESO2_COMPANY_PROFILE.registrationNo}) — Official Quotation
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
