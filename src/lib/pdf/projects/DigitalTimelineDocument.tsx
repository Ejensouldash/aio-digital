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
    paddingHorizontal: 32,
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
    marginBottom: 12,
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
  companyDetails: {
    flex: 1,
  },
  companyName: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 1,
  },
  companyText: {
    fontSize: 6.4,
    color: pdfPalette.muted,
    lineHeight: 1.3,
  },
  headerRight: {
    width: "36%",
    alignItems: "flex-end",
  },
  docTitle: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textAlign: "right",
    marginBottom: 2,
  },
  docSubtitle: {
    fontSize: 7.2,
    color: pdfPalette.blue,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    marginBottom: 3,
  },
  metaText: {
    fontSize: 7,
    color: pdfPalette.muted,
    textAlign: "right",
  },
  projectBanner: {
    backgroundColor: pdfPalette.bgSubtle,
    borderWidth: 1,
    borderColor: pdfPalette.border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  projectTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    marginBottom: 3,
  },
  projectDesc: {
    fontSize: 7.5,
    color: pdfPalette.muted,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  badge: {
    backgroundColor: pdfPalette.white,
    borderWidth: 1,
    borderColor: pdfPalette.border,
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 5,
    fontSize: 6.6,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
  },
  progressBox: {
    width: 125,
    alignItems: "flex-end",
  },
  progressLabel: {
    fontSize: 6.8,
    color: pdfPalette.muted,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  progressVal: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.emerald,
    marginBottom: 3,
  },
  progressBarBg: {
    width: "100%",
    height: 5,
    backgroundColor: pdfPalette.borderLight,
    borderRadius: 2.5,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: pdfPalette.emerald,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: pdfPalette.navyDark,
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 8,
    borderBottomWidth: 1,
    borderBottomColor: pdfPalette.border,
    paddingBottom: 3,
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
    paddingVertical: 5,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 6.8,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.borderLight,
    paddingVertical: 4.5,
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
    paddingHorizontal: 3,
    fontSize: 6,
    fontFamily: "Helvetica-Bold",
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
    marginBottom: 20,
  },
  signMeta: {
    fontSize: 7,
    color: pdfPalette.body,
    marginTop: 2,
  },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: pdfPalette.border,
    paddingTop: 5,
    fontSize: 6.5,
    color: pdfPalette.muted,
  },
})

export interface DigitalTimelineDocumentProps {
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
        recordedBy: string
      }>
    }>
  }
}

export function DigitalTimelineDocument({
  logoSource,
  project,
}: DigitalTimelineDocumentProps) {
  const totalTasks = project.tasks?.length || 0
  const completedTasks = project.tasks?.filter((t) => t.status === "COMPLETED").length || 0
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const maxWeek = Math.max(
    4,
    ...project.tasks.map((t) => Math.max(t.plannedWeek || 1, t.currentWeek || 1))
  )
  const weeks = Array.from({ length: Math.min(maxWeek, 12) }, (_, i) => i + 1)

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
            <View style={styles.companyDetails}>
              <Text style={styles.companyName}>{BUBBLESO2_COMPANY_PROFILE.legalName}</Text>
              <Text style={styles.companyText}>
                Reg. No: {BUBBLESO2_COMPANY_PROFILE.registrationNo}
              </Text>
              <Text style={styles.companyText}>{BUBBLESO2_COMPANY_PROFILE.addressInline}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.docTitle}>TIMELINE &amp; WORK PLAN</Text>
            <Text style={styles.docSubtitle}>MASTER MILESTONE SCHEDULE</Text>
            <Text style={styles.metaText}>Project Code: {project.projectCode}</Text>
            <Text style={styles.metaText}>Generated: {formatDateStr(new Date())}</Text>
          </View>
        </View>

        <View style={styles.projectBanner}>
          <View style={{ width: "70%" }}>
            <Text style={styles.projectTitle}>{project.title}</Text>
            {project.description && <Text style={styles.projectDesc}>{project.description}</Text>}
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>PILLAR: {getPillarDisplay(project.pillar)}</Text>
              <Text style={styles.badge}>CLIENT: {project.clientName || "Internal"}</Text>
              <Text style={styles.badge}>PIC: {project.projectManager || "Unassigned"}</Text>
              <Text style={styles.badge}>
                WINDOW: {formatDateStr(project.startDate)} — {formatDateStr(project.targetCompletionDate)}
              </Text>
            </View>
          </View>

          <View style={styles.progressBox}>
            <Text style={styles.progressLabel}>Delivery Progress</Text>
            <Text style={styles.progressVal}>{progressPercent}%</Text>
            <View style={styles.progressBarBg}>
              <View
                style={[styles.progressBarFill, { width: `${Math.min(100, progressPercent)}%` }]}
              />
            </View>
            <Text style={[styles.metaText, { marginTop: 3 }]}>
              {completedTasks} / {totalTasks} Tasks Completed
            </Text>
          </View>
        </View>

        {/* Weekly Gantt Matrix */}
        <Text style={styles.sectionTitle}>1. Weekly Deliverable Matrix</Text>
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

          {project.tasks.map((task, idx) => {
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
          })}
        </View>

        {/* Detailed Breakdown */}
        <Text style={styles.sectionTitle}>2. Detailed Schedule &amp; Reschedule Audit Log</Text>
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={{ width: "5%", textAlign: "center" }}>#</Text>
            <Text style={{ width: "37%" }}>Deliverable Scope &amp; Delay Notes</Text>
            <Text style={{ width: "18%" }}>Assigned PIC</Text>
            <Text style={{ width: "16%" }}>Schedule</Text>
            <Text style={{ width: "14%", textAlign: "center" }}>Status</Text>
            <Text style={{ width: "10%", textAlign: "right" }}>Prog.</Text>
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
              <View style={{ width: "37%", paddingRight: 4 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", color: pdfPalette.navyDark }}>
                  {task.taskName}
                </Text>
                {task.description && (
                  <Text style={{ fontSize: 6.4, color: pdfPalette.muted, marginTop: 1 }}>
                    {task.description}
                  </Text>
                )}
                {task.rescheduleLogs && task.rescheduleLogs.length > 0 && (
                  <Text style={{ fontSize: 6.2, color: pdfPalette.amber, marginTop: 1.5 }}>
                    Delay Reason (W{task.rescheduleLogs[0].fromWeek}→W
                    {task.rescheduleLogs[0].toWeek}): {task.rescheduleLogs[0].reason}
                  </Text>
                )}
              </View>
              <Text style={{ width: "18%" }}>{task.assignedTo || "Unassigned"}</Text>
              <Text style={{ width: "16%", fontSize: 6.8 }}>
                Week {task.currentWeek || 1}
                {task.plannedWeek !== task.currentWeek ? ` (Orig W${task.plannedWeek})` : ""}
              </Text>
              <Text
                style={{
                  width: "14%",
                  textAlign: "center",
                  fontFamily: "Helvetica-Bold",
                  fontSize: 6.5,
                  color:
                    task.status === "COMPLETED"
                      ? pdfPalette.emerald
                      : task.status === "DELAYED"
                        ? pdfPalette.amber
                        : pdfPalette.navyDark,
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

        <View style={styles.signatureRow} wrap={false}>
          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Prepared By (Project PIC):</Text>
            <Text style={styles.signMeta}>Name: {project.projectManager || "___________________"}</Text>
            <Text style={styles.signMeta}>Date: {formatDateStr(new Date())}</Text>
          </View>
          <View style={styles.signBox}>
            <Text style={styles.signTitle}>Acknowledged By (Management / Client):</Text>
            <Text style={styles.signMeta}>Name: ____________________________________</Text>
            <Text style={styles.signMeta}>Date: ____________________________________</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {BUBBLESO2_COMPANY_PROFILE.legalName} — Milestone Schedule ({project.projectCode})
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
