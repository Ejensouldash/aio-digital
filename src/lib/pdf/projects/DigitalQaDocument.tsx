import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import {
  pdfPalette,
  formatDateStr,
  getPillarDisplay,
  BUBBLESO2_COMPANY_PROFILE,
} from "./pdf-utils"

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingHorizontal: 34,
    paddingBottom: 40,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: pdfPalette.body,
    backgroundColor: pdfPalette.white,
  },
  topAccentBar: {
    height: 3.5,
    backgroundColor: pdfPalette.navyDark,
    marginBottom: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  headerLeft: {
    width: "60%",
    flexDirection: "row",
    alignItems: "center",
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
  },
  companyText: {
    fontSize: 6.4,
    color: pdfPalette.muted,
    lineHeight: 1.35,
  },
  headerRight: {
    width: "36%",
    alignItems: "flex-end",
  },
  docTitle: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textAlign: "right",
  },
  docSub: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.indigo,
    textAlign: "right",
    marginTop: 2,
  },
  metaText: {
    fontSize: 6.8,
    color: pdfPalette.muted,
    textAlign: "right",
    marginTop: 1,
  },
  sectionBanner: {
    backgroundColor: pdfPalette.navyDark,
    color: pdfPalette.white,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  particularsBox: {
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  partRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
  },
  partCol: {
    width: "50%",
    flexDirection: "row",
  },
  fieldLabel: {
    width: "36%",
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
  },
  fieldValue: {
    width: "64%",
    fontSize: 7,
    color: pdfPalette.body,
  },
  table: {
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: pdfPalette.navySoft,
    color: pdfPalette.white,
    paddingVertical: 5,
    paddingHorizontal: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 5,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: pdfPalette.bgSubtle,
  },
  overallBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
    backgroundColor: pdfPalette.bgSubtle,
    padding: 9,
    marginBottom: 12,
  },
  signGrid: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: pdfPalette.navyDark,
  },
  signCol: {
    width: "50%",
    padding: 9,
  },
  signColRight: {
    borderLeftWidth: 1,
    borderLeftColor: pdfPalette.navyDark,
  },
  signTitle: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 24,
  },
  signLine: {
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

export interface DigitalQaDocumentProps {
  logoSource?: string
  project: {
    projectCode: string
    pillar: string
    title: string
    clientName?: string | null
    siteOrPlatform?: string | null
    projectManager?: string | null
  }
  qa: {
    reviewerName?: string | null
    reviewerPhone?: string | null
    platformOrSite?: string | null
    clientEntity?: string | null
    overallResult?: string | null
    notes?: string | null
    verifiedBySign?: string | null
    clientSign?: string | null
    items: Array<{
      deliverableTitle: string
      deliveryStatus: string
      qaResult: string
      remarks?: string | null
    }>
  }
}

export function DigitalQaDocument({ logoSource, project, qa }: DigitalQaDocumentProps) {
  const result = qa.overallResult || "PENDING"
  const badgeColor =
    result === "PASSED"
      ? pdfPalette.emerald
      : result === "REVISION_REQUIRED"
        ? pdfPalette.rose
        : pdfPalette.amber

  return (
    <Document>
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
                Reg. No: {BUBBLESO2_COMPANY_PROFILE.registrationNo}
              </Text>
              <Text style={styles.companyText}>{BUBBLESO2_COMPANY_PROFILE.addressInline}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.docTitle}>QA &amp; DELIVERY SIGN-OFF</Text>
            <Text style={styles.docSub}>FORMAL ACCEPTANCE CERTIFICATE</Text>
            <Text style={styles.metaText}>Ref: {project.projectCode}</Text>
            <Text style={styles.metaText}>Date: {formatDateStr(new Date())}</Text>
          </View>
        </View>

        {/* Project & Inspection Particulars */}
        <View style={styles.particularsBox}>
          <Text style={styles.sectionBanner}>Part A · Project &amp; Verification Particulars</Text>
          <View style={styles.partRow}>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>Project Title:</Text>
              <Text style={[styles.fieldValue, { fontFamily: "Helvetica-Bold" }]}>
                {project.title}
              </Text>
            </View>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>Service Pillar:</Text>
              <Text style={styles.fieldValue}>{getPillarDisplay(project.pillar)}</Text>
            </View>
          </View>
          <View style={styles.partRow}>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>Client Entity:</Text>
              <Text style={styles.fieldValue}>
                {qa.clientEntity || project.clientName || "Internal"}
              </Text>
            </View>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>Site / Platform:</Text>
              <Text style={styles.fieldValue}>
                {qa.platformOrSite || project.siteOrPlatform || "Digital Channels"}
              </Text>
            </View>
          </View>
          <View style={styles.partRow}>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>QA / Delivery Lead:</Text>
              <Text style={styles.fieldValue}>
                {qa.reviewerName || project.projectManager || "-"}
              </Text>
            </View>
            <View style={styles.partCol}>
              <Text style={styles.fieldLabel}>Contact No.:</Text>
              <Text style={styles.fieldValue}>{qa.reviewerPhone || "-"}</Text>
            </View>
          </View>
        </View>

        {/* Checklist */}
        <View style={styles.table}>
          <Text style={styles.sectionBanner}>Part B · Deliverable Verification Checklist</Text>
          <View style={styles.tableHeader}>
            <Text style={{ width: "6%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "44%" }}>Deliverable / Quality Criteria</Text>
            <Text style={{ width: "16%", textAlign: "center" }}>Delivery</Text>
            <Text style={{ width: "14%", textAlign: "center" }}>QA Outcome</Text>
            <Text style={{ width: "20%" }}>Remarks</Text>
          </View>

          {qa.items.map((it, idx) => (
            <View
              key={idx}
              style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
              wrap={false}
            >
              <Text style={{ width: "6%", textAlign: "center", color: pdfPalette.muted }}>
                {idx + 1}
              </Text>
              <Text style={{ width: "44%", fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                {it.deliverableTitle}
              </Text>
              <Text style={{ width: "16%", textAlign: "center", fontSize: 7 }}>
                {it.deliveryStatus}
              </Text>
              <Text
                style={{
                  width: "14%",
                  textAlign: "center",
                  fontFamily: "Helvetica-Bold",
                  fontSize: 7,
                  color:
                    it.qaResult === "PASS"
                      ? pdfPalette.emerald
                      : it.qaResult === "REVISION"
                        ? pdfPalette.rose
                        : pdfPalette.amber,
                }}
              >
                {it.qaResult}
              </Text>
              <Text style={{ width: "20%", fontSize: 6.8, color: pdfPalette.muted }}>
                {it.remarks || "-"}
              </Text>
            </View>
          ))}
        </View>

        {/* Overall Determination */}
        <View style={styles.overallBox} wrap={false}>
          <View style={{ width: "70%" }}>
            <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
              PART C · OVERALL QA &amp; ACCEPTANCE DETERMINATION
            </Text>
            <Text style={{ fontSize: 7, color: pdfPalette.body, marginTop: 2 }}>
              {qa.notes || "Verified in accordance with agreed scope specifications and delivery benchmarks."}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: badgeColor,
              paddingVertical: 4,
              paddingHorizontal: 10,
              borderRadius: 3,
            }}
          >
            <Text style={{ color: pdfPalette.white, fontSize: 8.5, fontFamily: "Helvetica-Bold" }}>
              {result}
            </Text>
          </View>
        </View>

        {/* Dual Signatures */}
        <View style={styles.signGrid} wrap={false}>
          <View style={styles.signCol}>
            <Text style={styles.signTitle}>Verified By (BubblesO2 Digital PIC):</Text>
            <Text style={styles.signLine}>Signature: __________________________________</Text>
            <Text style={styles.signLine}>
              Name: {qa.verifiedBySign || qa.reviewerName || project.projectManager || "-"}
            </Text>
            <Text style={styles.signLine}>Date: {formatDateStr(new Date())}</Text>
          </View>
          <View style={[styles.signCol, styles.signColRight]}>
            <Text style={styles.signTitle}>Accepted &amp; Signed Off By Client:</Text>
            <Text style={styles.signLine}>Signature &amp; Stamp: __________________________</Text>
            <Text style={styles.signLine}>
              Name: {qa.clientSign || "__________________________________"}
            </Text>
            <Text style={styles.signLine}>Date: ______________________________________</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {BUBBLESO2_COMPANY_PROFILE.legalName} — QA Sign-Off Certificate ({project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
