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
  headerGrid: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: pdfPalette.navyDark,
  },
  headerBoxLeft: {
    width: "24%",
    borderRightWidth: 1.5,
    borderRightColor: pdfPalette.navyDark,
    padding: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 92,
    height: 32,
    objectFit: "contain",
  },
  headerBoxCenter: {
    width: "52%",
    borderRightWidth: 1.5,
    borderRightColor: pdfPalette.navyDark,
    padding: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  companyName: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textAlign: "center",
  },
  companyReg: {
    fontSize: 6.5,
    color: pdfPalette.muted,
    marginTop: 1.5,
    textAlign: "center",
  },
  headerBoxRight: {
    width: "24%",
    padding: 6,
    justifyContent: "center",
  },
  metaItem: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 2,
  },
  projectBanner: {
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: pdfPalette.navyDark,
    backgroundColor: pdfPalette.bgCard,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  bannerTitle: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textAlign: "center",
    textTransform: "uppercase",
  },
  bannerSub: {
    fontSize: 7.2,
    color: pdfPalette.body,
    textAlign: "center",
    marginTop: 2,
  },
  table: {
    width: "100%",
    borderWidth: 1.5,
    borderColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: pdfPalette.navyDark,
    borderBottomWidth: 1.5,
    borderBottomColor: pdfPalette.navyDark,
    paddingVertical: 5.5,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
    color: pdfPalette.white,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: pdfPalette.border,
    paddingVertical: 5,
    paddingHorizontal: 4,
    alignItems: "flex-start",
  },
  tableRowAlt: {
    backgroundColor: pdfPalette.bgSubtle,
  },
  colBil: { width: "6%", textAlign: "center" },
  colCat: { width: "18%", paddingHorizontal: 3 },
  colDesc: { width: "30%", paddingHorizontal: 3 },
  colUnit: { width: "9%", textAlign: "center" },
  colQty: { width: "9%", textAlign: "right" },
  colRate: { width: "14%", textAlign: "right", paddingRight: 3 },
  colTotal: { width: "14%", textAlign: "right", paddingRight: 3 },
  footerRow: {
    flexDirection: "row",
    borderTopWidth: 1.5,
    borderTopColor: pdfPalette.navyDark,
    backgroundColor: pdfPalette.bgCard,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  footerLabel: {
    width: "72%",
    textAlign: "right",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    color: pdfPalette.navyDark,
    paddingRight: 8,
  },
  footerAmount: {
    width: "28%",
    textAlign: "right",
    fontFamily: "Helvetica-Bold",
    fontSize: 9,
    color: pdfPalette.navyDark,
    paddingRight: 3,
  },
  signatureRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },
  signBox: {
    width: "46%",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.navyDark,
    paddingTop: 6,
  },
  signTitle: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 22,
  },
  signMeta: {
    fontSize: 7,
    color: pdfPalette.body,
    marginTop: 2,
  },
  pageFooter: {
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

export interface DigitalBqDocumentProps {
  logoSource?: string
  hidePricing?: boolean
  project: {
    projectCode: string
    pillar: string
    title: string
    clientName?: string | null
    siteOrPlatform?: string | null
    projectManager?: string | null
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

export function DigitalBqDocument({
  logoSource,
  hidePricing = false,
  project,
}: DigitalBqDocumentProps) {
  const totalAmount = project.bqItems.reduce((acc, it) => acc + (it.amount || 0), 0)

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Government / JKR-Style Boxed Header */}
        <View style={styles.headerGrid}>
          <View style={styles.headerBoxLeft}>
            {logoSource ? (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image src={logoSource} style={styles.logo} />
            ) : (
              <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 11 }}>BUBBLES O2</Text>
            )}
          </View>

          <View style={styles.headerBoxCenter}>
            <Text style={styles.companyName}>{BUBBLESO2_COMPANY_PROFILE.legalName}</Text>
            <Text style={styles.companyReg}>
              REG. NO: {BUBBLESO2_COMPANY_PROFILE.registrationNo} · TIN:{" "}
              {BUBBLESO2_COMPANY_PROFILE.tin}
            </Text>
            <Text style={[styles.companyReg, { fontSize: 6 }]}>
              {BUBBLESO2_COMPANY_PROFILE.addressInline}
            </Text>
          </View>

          <View style={styles.headerBoxRight}>
            <Text style={styles.metaItem}>DOC: BQ SCHEDULE</Text>
            <Text style={styles.metaItem}>REF: {project.projectCode}</Text>
            <Text style={styles.metaItem}>DATE: {formatDateStr(new Date())}</Text>
          </View>
        </View>

        {/* Banner */}
        <View style={styles.projectBanner}>
          <Text style={styles.bannerTitle}>
            {hidePricing
              ? "BILL OF QUANTITIES — UNPRICED TENDER / SCOPE SCHEDULE"
              : "BILL OF QUANTITIES (BQ) & APPROVED COSTING CEILING"}
          </Text>
          <Text style={styles.bannerSub}>
            {project.title} · {getPillarDisplay(project.pillar)} · Client:{" "}
            {project.clientName || "Internal"} · Site: {project.siteOrPlatform || "N/A"}
          </Text>
        </View>

        {/* Schedule Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colBil}>BIL</Text>
            <Text style={styles.colCat}>CATEGORY</Text>
            <Text style={hidePricing ? { width: "54%", paddingHorizontal: 3 } : styles.colDesc}>
              DELIVERABLE SPECIFICATION
            </Text>
            <Text style={hidePricing ? { width: "11%", textAlign: "center" } : styles.colUnit}>
              UNIT
            </Text>
            <Text style={hidePricing ? { width: "11%", textAlign: "right" } : styles.colQty}>
              QTY
            </Text>
            {!hidePricing && <Text style={styles.colRate}>RATE (RM)</Text>}
            {!hidePricing && <Text style={styles.colTotal}>AMOUNT (RM)</Text>}
          </View>

          {project.bqItems.map((item, idx) => (
            <View
              key={item.id || idx}
              style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
              wrap={false}
            >
              <Text style={styles.colBil}>{idx + 1}</Text>
              <Text style={[styles.colCat, { fontSize: 6.8, fontFamily: "Helvetica-Bold" }]}>
                {item.category}
              </Text>
              <Text
                style={
                  hidePricing
                    ? { width: "54%", paddingHorizontal: 3, color: pdfPalette.navyDark }
                    : [styles.colDesc, { color: pdfPalette.navyDark }]
                }
              >
                {item.description}
              </Text>
              <Text style={hidePricing ? { width: "11%", textAlign: "center" } : styles.colUnit}>
                {item.unit}
              </Text>
              <Text style={hidePricing ? { width: "11%", textAlign: "right" } : styles.colQty}>
                {Number(item.quantity || 0)}
              </Text>
              {!hidePricing && (
                <Text style={styles.colRate}>
                  {(item.unitRate || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                </Text>
              )}
              {!hidePricing && (
                <Text style={[styles.colTotal, { fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }]}>
                  {(item.amount || 0).toLocaleString("en-MY", { minimumFractionDigits: 2 })}
                </Text>
              )}
            </View>
          ))}

          {!hidePricing && (
            <View style={styles.footerRow} wrap={false}>
              <Text style={styles.footerLabel}>TOTAL APPROVED COSTING / BQ CEILING:</Text>
              <Text style={styles.footerAmount}>{formatRM(totalAmount)}</Text>
            </View>
          )}
        </View>

        {/* Signatures */}
        <View style={styles.signatureRow} wrap={false}>
          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Prepared By (Project Costing PIC):</Text>
            <Text style={styles.signMeta}>Name: {project.projectManager || "___________________"}</Text>
            <Text style={styles.signMeta}>Date: {formatDateStr(new Date())}</Text>
          </View>

          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Verified &amp; Approved By (Management):</Text>
            <Text style={styles.signMeta}>Name: ____________________________________</Text>
            <Text style={styles.signMeta}>Date &amp; Chop: _____________________________</Text>
          </View>
        </View>

        <View style={styles.pageFooter} fixed>
          <Text>
            {BUBBLESO2_COMPANY_PROFILE.legalName} — Bill of Quantities ({project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
