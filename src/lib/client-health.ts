import type { ServicePillarKey } from "@/lib/pillars"

export type ClientHealthKey = "HEALTHY" | "AT_RISK" | "CRITICAL" | "DORMANT"

export type HealthFactorCategory = "BILLING" | "DELIVERY" | "ENGAGEMENT" | "OVERRIDE"
export type HealthFactorSentiment = "POSITIVE" | "WARNING" | "CRITICAL" | "INFO"

export interface HealthFactor {
  id: string
  category: HealthFactorCategory
  sentiment: HealthFactorSentiment
  pointsDelta: number
  title: string
  detail: string
}

export interface EvidenceOrderRow {
  id: string
  internalSoNo: string
  poNumber: string | null
  pillar: ServicePillarKey
  status: string
  paymentStatus: string
  orderDate: string
  dueDate: string | null
  grandTotal: number
  paidAmount: number
  balance: number
  isOverdue: boolean
  daysOverdue: number
}

export interface EvidenceDelayedTask {
  taskName: string
  plannedWeek: number
  currentWeek: number
  latestReason: string | null
}

export interface EvidenceProjectRow {
  id: string
  projectCode: string
  title: string
  pillar: ServicePillarKey
  status: string
  totalBqAmount: number
  progressPercent: number
  delayedTasks: EvidenceDelayedTask[]
  qaResult: string
  qaNotes: string | null
}

export interface EvidenceFollowUpRow {
  id: string
  pillar: ServicePillarKey
  channel: string
  summary: string
  outcome: string | null
  createdAt: string
  nextFollowUpAt: string | null
  loggedByName: string | null
}

export interface CustomerHealthMetrics {
  totalBilled: number
  totalPaid: number
  outstandingAr: number
  overdueAr: number
  collectionRate: number
  totalOrders: number
  overdueOrderCount: number
  activeProjectCount: number
  completedProjectCount: number
  delayedTaskCount: number
  qaRevisionCount: number
  daysSinceLastOrder: number | null
  daysSinceLastFollowUp: number | null
  nextFollowUpDaysDelta: number | null
}

export interface CustomerHealthEvidence {
  overdueOrders: EvidenceOrderRow[]
  recentOrders: EvidenceOrderRow[]
  delayedProjects: EvidenceProjectRow[]
  qaIssueProjects: EvidenceProjectRow[]
  activeProjects: EvidenceProjectRow[]
  followUpLogs: EvidenceFollowUpRow[]
  metrics: CustomerHealthMetrics
}

export interface CustomerHealthDiagnostic {
  autoStatus: ClientHealthKey
  effectiveStatus: ClientHealthKey
  score: number
  isOverridden: boolean
  overrideReason: string | null
  overrideBy: string | null
  overrideAt: string | null
  headline: string
  factors: HealthFactor[]
  evidence: CustomerHealthEvidence
}

export interface CustomerLocationData {
  addressId: string | null
  fullAddress: string | null
  addressLine1: string | null
  addressLine2: string | null
  city: string | null
  state: string | null
  postcode: string | null
  country: string | null
  latitude: number | null
  longitude: number | null
  geocodeSource: string | null
  geocodedAt: string | null
}

export interface EnrichedCustomerHealthRow {
  id: string
  customerCode: string
  legalName: string
  tradingName: string | null
  primaryPillar: ServicePillarKey
  pic: string | null
  email: string | null
  phonePrimary: string | null
  industry: string | null
  creditTermsRaw: string | null
  creditTermDays: number | null
  salesRep: string | null
  lastOrderAt: string | null
  lastFollowUpAt: string | null
  nextFollowUpAt: string | null
  followUpNotes: string | null
  customSkuCount: number
  location: CustomerLocationData
  diagnostic: CustomerHealthDiagnostic
}

export interface EvaluateHealthInput {
  createdAt: Date | string
  lastOrderAt: Date | string | null
  lastFollowUpAt: Date | string | null
  nextFollowUpAt: Date | string | null
  followUpNotes: string | null
  healthOverrideStatus: ClientHealthKey | null
  healthOverrideReason: string | null
  healthOverrideBy: string | null
  healthOverrideAt: Date | string | null
  orders: Array<{
    id: string
    internalSoNo: string
    poNumber: string | null
    pillar: ServicePillarKey
    status: string
    paymentStatus: string
    orderDate: Date | string | null
    dueDate: Date | string | null
    createdAt: Date | string
    grandTotal: number
    paidAmount: number
  }>
  projects: Array<{
    id: string
    projectCode: string
    title: string
    pillar: ServicePillarKey
    status: string
    totalBqAmount: number
    tasks: Array<{
      taskName: string
      status: string
      plannedWeek: number
      currentWeek: number
      latestReason: string | null
    }>
    qaResult: string
    qaNotes: string | null
  }>
  followUps: Array<{
    id: string
    pillar: ServicePillarKey
    channel: string
    summary: string
    outcome: string | null
    createdAt: Date | string
    nextFollowUpAt: Date | string | null
    loggedByName: string | null
  }>
}

const DAY_MS = 86_400_000

function toMs(val: Date | string | null | undefined): number | null {
  if (!val) return null
  const ms = typeof val === "string" ? Date.parse(val) : val.getTime()
  return Number.isFinite(ms) ? ms : null
}

function toIso(val: Date | string | null | undefined): string | null {
  if (!val) return null
  return typeof val === "string" ? val : val.toISOString()
}

function formatRM(amount: number): string {
  return `RM ${amount.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function evaluateCustomerHealth(
  input: EvaluateHealthInput,
  nowMs: number = Date.now()
): CustomerHealthDiagnostic {
  const factors: HealthFactor[] = []
  let score = 85

  // ---------------------------------------------------------------------------
  // 1. BILLING & AR EVALUATION
  // ---------------------------------------------------------------------------
  const activeOrders = input.orders.filter((o) => o.status !== "CANCELLED")
  const mappedOrders: EvidenceOrderRow[] = activeOrders.map((o) => {
    const balance = Math.max(0, Math.round((o.grandTotal - o.paidAmount) * 100) / 100)
    const dueMs = toMs(o.dueDate)
    const rawDaysOverdue =
      dueMs !== null && balance > 0 ? Math.floor((nowMs - dueMs) / DAY_MS) : 0
    const isOverdue =
      balance > 0 && (o.paymentStatus === "OVERDUE" || rawDaysOverdue > 0)
    const daysOverdue = isOverdue ? Math.max(1, rawDaysOverdue) : 0
    const orderDateIso = toIso(o.orderDate) || toIso(o.createdAt) || new Date(nowMs).toISOString()

    return {
      id: o.id,
      internalSoNo: o.internalSoNo,
      poNumber: o.poNumber,
      pillar: o.pillar,
      status: o.status,
      paymentStatus: o.paymentStatus,
      orderDate: orderDateIso,
      dueDate: toIso(o.dueDate),
      grandTotal: o.grandTotal,
      paidAmount: o.paidAmount,
      balance,
      isOverdue,
      daysOverdue,
    }
  })

  const overdueOrders = mappedOrders
    .filter((o) => o.isOverdue)
    .sort((a, b) => b.daysOverdue - a.daysOverdue)
  const pendingNonOverdueOrders = mappedOrders.filter((o) => !o.isOverdue && o.balance > 0)

  const totalBilled = mappedOrders.reduce((s, o) => s + o.grandTotal, 0)
  const totalPaid = mappedOrders.reduce((s, o) => s + o.paidAmount, 0)
  const outstandingAr = mappedOrders.reduce((s, o) => s + o.balance, 0)
  const overdueAr = overdueOrders.reduce((s, o) => s + o.balance, 0)
  const collectionRate = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0

  const maxOverdueDays = overdueOrders.reduce((m, o) => Math.max(m, o.daysOverdue), 0)

  if (overdueOrders.length > 0) {
    const firstPenalty = maxOverdueDays >= 7 ? 35 : 25
    const extraPenalty = Math.min(20, (overdueOrders.length - 1) * 10)
    const totalArPenalty = Math.min(45, firstPenalty + extraPenalty)
    score -= totalArPenalty

    const soList = overdueOrders
      .slice(0, 2)
      .map((o) => o.internalSoNo)
      .join(", ")
    factors.push({
      id: "ar-overdue",
      category: "BILLING",
      sentiment: "CRITICAL",
      pointsDelta: -totalArPenalty,
      title: `${overdueOrders.length} Overdue Invoice${overdueOrders.length > 1 ? "s" : ""} (${formatRM(overdueAr)})`,
      detail: `${soList} overdue by up to ${maxOverdueDays} day${maxOverdueDays === 1 ? "" : "s"} with unpaid client balance.`,
    })
  } else if (pendingNonOverdueOrders.length > 0) {
    const arPenalty = outstandingAr > 5000 ? 10 : 5
    score -= arPenalty
    factors.push({
      id: "ar-pending",
      category: "BILLING",
      sentiment: "WARNING",
      pointsDelta: -arPenalty,
      title: `Pending Unpaid Balance (${formatRM(outstandingAr)})`,
      detail: `${pendingNonOverdueOrders.length} active order${pendingNonOverdueOrders.length > 1 ? "s" : ""} awaiting settlement before due date.`,
    })
  } else if (mappedOrders.length > 0 && collectionRate >= 90) {
    score += 10
    factors.push({
      id: "ar-strong-collection",
      category: "BILLING",
      sentiment: "POSITIVE",
      pointsDelta: 10,
      title: `${collectionRate}% On-Time Collection Track Record`,
      detail: `All ${mappedOrders.length} sales order${mappedOrders.length > 1 ? "s" : ""} (${formatRM(totalPaid)} collected) have zero overdue balances.`,
    })
  }

  // ---------------------------------------------------------------------------
  // 2. PROJECT DELIVERY & QA EVALUATION
  // ---------------------------------------------------------------------------
  const mappedProjects: EvidenceProjectRow[] = input.projects
    .filter((p) => p.status !== "CANCELLED")
    .map((p) => {
      const totalTasks = p.tasks.length
      const completedTasks = p.tasks.filter((t) => t.status === "COMPLETED").length
      const delayedTasks: EvidenceDelayedTask[] = p.tasks
        .filter((t) => t.status === "DELAYED")
        .map((t) => ({
          taskName: t.taskName,
          plannedWeek: t.plannedWeek,
          currentWeek: t.currentWeek,
          latestReason: t.latestReason,
        }))
      return {
        id: p.id,
        projectCode: p.projectCode,
        title: p.title,
        pillar: p.pillar,
        status: p.status,
        totalBqAmount: p.totalBqAmount,
        progressPercent: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        delayedTasks,
        qaResult: p.qaResult || "PENDING",
        qaNotes: p.qaNotes,
      }
    })

  const activeProjects = mappedProjects.filter((p) =>
    ["APPROVED", "IN_PROGRESS", "PENDING_APPROVAL", "ON_HOLD"].includes(p.status)
  )
  const completedProjects = mappedProjects.filter((p) => p.status === "COMPLETED")
  const delayedProjects = mappedProjects.filter((p) => p.delayedTasks.length > 0)
  const qaIssueProjects = mappedProjects.filter((p) => p.qaResult === "REVISION_REQUIRED")
  const delayedTaskCount = delayedProjects.reduce((s, p) => s + p.delayedTasks.length, 0)

  if (delayedTaskCount > 0) {
    const delayPenalty = Math.min(25, 15 + Math.max(0, delayedTaskCount - 1) * 5)
    score -= delayPenalty
    const projCodes = delayedProjects
      .slice(0, 2)
      .map((p) => p.projectCode)
      .join(", ")
    factors.push({
      id: "delivery-delayed-tasks",
      category: "DELIVERY",
      sentiment: delayedTaskCount >= 2 ? "CRITICAL" : "WARNING",
      pointsDelta: -delayPenalty,
      title: `${delayedTaskCount} Delayed Project Task${delayedTaskCount > 1 ? "s" : ""}`,
      detail: `Deliverable slip recorded on ${projCodes}. Check reschedule justification logs.`,
    })
  }

  if (qaIssueProjects.length > 0) {
    score -= 10
    factors.push({
      id: "delivery-qa-revision",
      category: "DELIVERY",
      sentiment: "WARNING",
      pointsDelta: -10,
      title: `QA Sign-Off Revision Required (${qaIssueProjects.length})`,
      detail: `${qaIssueProjects[0].projectCode} requires revision before client acceptance.`,
    })
  }

  if (
    (activeProjects.length > 0 || completedProjects.length > 0) &&
    delayedTaskCount === 0 &&
    qaIssueProjects.length === 0
  ) {
    const deliveryBonus = activeProjects.some((p) => p.status === "IN_PROGRESS") ? 10 : 5
    score += deliveryBonus
    factors.push({
      id: "delivery-on-track",
      category: "DELIVERY",
      sentiment: "POSITIVE",
      pointsDelta: deliveryBonus,
      title: `Project Delivery On Schedule`,
      detail: `${activeProjects.length + completedProjects.length} active/completed digital project${activeProjects.length + completedProjects.length > 1 ? "s" : ""} with zero delayed tasks or QA holds.`,
    })
  }

  // ---------------------------------------------------------------------------
  // 3. FOLLOW-UP & ENGAGEMENT EVALUATION
  // ---------------------------------------------------------------------------
  const mappedFollowUps: EvidenceFollowUpRow[] = input.followUps.map((f) => ({
    id: f.id,
    pillar: f.pillar,
    channel: f.channel,
    summary: f.summary,
    outcome: f.outcome,
    createdAt: toIso(f.createdAt) || new Date(nowMs).toISOString(),
    nextFollowUpAt: toIso(f.nextFollowUpAt),
    loggedByName: f.loggedByName,
  }))

  const latestOrderMs = mappedOrders.reduce<number | null>((latest, o) => {
    const ms = toMs(o.orderDate)
    if (ms === null) return latest
    return latest === null || ms > latest ? ms : latest
  }, toMs(input.lastOrderAt))

  const latestFollowUpMs = mappedFollowUps.reduce<number | null>((latest, f) => {
    const ms = toMs(f.createdAt)
    if (ms === null) return latest
    return latest === null || ms > latest ? ms : latest
  }, toMs(input.lastFollowUpAt))

  const createdMs = toMs(input.createdAt) ?? nowMs
  const daysSinceCreated = Math.max(0, Math.floor((nowMs - createdMs) / DAY_MS))
  const daysSinceLastOrder =
    latestOrderMs !== null ? Math.max(0, Math.floor((nowMs - latestOrderMs) / DAY_MS)) : null
  const daysSinceLastFollowUp =
    latestFollowUpMs !== null ? Math.max(0, Math.floor((nowMs - latestFollowUpMs) / DAY_MS)) : null

  const nextFuMs = toMs(input.nextFollowUpAt)
  const nextFollowUpDaysDelta =
    nextFuMs !== null ? Math.floor((nextFuMs - nowMs) / DAY_MS) : null

  let hasOverdueFollowUp = false
  if (nextFuMs !== null && nextFuMs < nowMs) {
    hasOverdueFollowUp = true
    const overdueFuDays = Math.max(1, Math.floor((nowMs - nextFuMs) / DAY_MS))
    const fuPenalty = overdueFuDays > 7 ? 20 : 15
    score -= fuPenalty
    factors.push({
      id: "engagement-followup-overdue",
      category: "ENGAGEMENT",
      sentiment: overdueFuDays > 7 ? "CRITICAL" : "WARNING",
      pointsDelta: -fuPenalty,
      title: `Follow-Up Overdue by ${overdueFuDays} Day${overdueFuDays === 1 ? "" : "s"}`,
      detail: input.followUpNotes
        ? `Pending action: "${input.followUpNotes}"`
        : "Scheduled client check-in date has passed without a logged update.",
    })
  } else if (
    (daysSinceLastFollowUp !== null && daysSinceLastFollowUp <= 14) ||
    (nextFuMs !== null && nextFuMs >= nowMs)
  ) {
    score += 5
    factors.push({
      id: "engagement-active",
      category: "ENGAGEMENT",
      sentiment: "POSITIVE",
      pointsDelta: 5,
      title: "Active Account Follow-Up Cadence",
      detail:
        daysSinceLastFollowUp !== null && daysSinceLastFollowUp <= 14
          ? `Last contacted ${daysSinceLastFollowUp === 0 ? "today" : `${daysSinceLastFollowUp} day${daysSinceLastFollowUp === 1 ? "" : "s"} ago`}, with check-in schedule up to date.`
          : "Next follow-up check-in is scheduled and on time.",
    })
  }

  if (mappedOrders.length === 0 && activeProjects.length === 0) {
    score -= 10
    factors.push({
      id: "engagement-no-orders",
      category: "ENGAGEMENT",
      sentiment: "WARNING",
      pointsDelta: -10,
      title: "No Confirmed Sales Orders Yet",
      detail: "Client has no billed orders or active digital project on record yet — convert pipeline or follow up.",
    })
  }

  if (mappedFollowUps.length === 0 && latestFollowUpMs === null) {
    score -= 10
    factors.push({
      id: "engagement-no-log",
      category: "ENGAGEMENT",
      sentiment: "WARNING",
      pointsDelta: -10,
      title: "No Recorded Follow-Up History",
      detail: input.followUpNotes
        ? `Only draft note on file ("${input.followUpNotes}"); log a call/WhatsApp check-in to record engagement proof.`
        : "No call, WhatsApp, email, or meeting check-ins logged yet.",
    })
  } else if (daysSinceLastFollowUp !== null && daysSinceLastFollowUp > 30) {
    score -= 10
    factors.push({
      id: "engagement-stale",
      category: "ENGAGEMENT",
      sentiment: "WARNING",
      pointsDelta: -10,
      title: `No Contact for ${daysSinceLastFollowUp} Days`,
      detail: "Over 30 days since the last logged client interaction.",
    })
  }

  // Clamp score 0..100
  score = Math.max(0, Math.min(100, Math.round(score)))

  // ---------------------------------------------------------------------------
  // 4. STATUS CLASSIFICATION + MANUAL OVERRIDE
  // ---------------------------------------------------------------------------
  const isDormantCandidate =
    outstandingAr === 0 &&
    activeProjects.length === 0 &&
    ((daysSinceLastOrder !== null && daysSinceLastOrder > 90) ||
      (mappedOrders.length === 0 && daysSinceCreated > 60)) &&
    (daysSinceLastFollowUp === null || daysSinceLastFollowUp > 60)

  let autoStatus: ClientHealthKey
  if (overdueOrders.length > 0 && maxOverdueDays >= 7) {
    autoStatus = "CRITICAL"
    score = Math.min(score, 45)
  } else if (score < 50) {
    autoStatus = "CRITICAL"
  } else if (isDormantCandidate) {
    autoStatus = "DORMANT"
    score = Math.min(score, 55)
  } else if (
    score < 75 ||
    overdueOrders.length > 0 ||
    delayedTaskCount > 0 ||
    qaIssueProjects.length > 0 ||
    hasOverdueFollowUp
  ) {
    autoStatus = "AT_RISK"
    score = Math.min(score, 74)
  } else {
    autoStatus = "HEALTHY"
  }

  const isOverridden = Boolean(input.healthOverrideStatus)
  const effectiveStatus: ClientHealthKey = input.healthOverrideStatus || autoStatus

  if (isOverridden && input.healthOverrideReason) {
    factors.unshift({
      id: "manual-override",
      category: "OVERRIDE",
      sentiment: "INFO",
      pointsDelta: 0,
      title: `Manual Override Applied (${effectiveStatus.replace("_", " ")})`,
      detail: `${input.healthOverrideReason}${input.healthOverrideBy ? ` — set by ${input.healthOverrideBy}` : ""}`,
    })
  }

  // Sort non-override factors: CRITICAL -> WARNING -> POSITIVE -> INFO
  const sentimentRank: Record<HealthFactorSentiment, number> = {
    INFO: 0,
    CRITICAL: 1,
    WARNING: 2,
    POSITIVE: 3,
  }
  factors.sort((a, b) => {
    if (a.category === "OVERRIDE") return -1
    if (b.category === "OVERRIDE") return 1
    return sentimentRank[a.sentiment] - sentimentRank[b.sentiment]
  })

  // Plain-English headline summarizing the primary reason
  const topNegative = factors.find(
    (f) => f.sentiment === "CRITICAL" || f.sentiment === "WARNING"
  )
  const topPositive = factors.find((f) => f.sentiment === "POSITIVE")
  let headline: string
  if (effectiveStatus === "CRITICAL") {
    headline = topNegative
      ? `Critical: ${topNegative.title}`
      : "Critical follow-up required based on account signals."
  } else if (effectiveStatus === "AT_RISK") {
    headline = topNegative
      ? `Needs Attention: ${topNegative.title}`
      : "Account needs proactive follow-up to stay healthy."
  } else if (effectiveStatus === "DORMANT") {
    headline = "Dormant: No recent orders, active projects, or follow-ups in 60+ days."
  } else {
    headline = topPositive
      ? `Healthy: ${topPositive.title}`
      : "Healthy account with clean billing and active engagement."
  }

  return {
    autoStatus,
    effectiveStatus,
    score,
    isOverridden,
    overrideReason: input.healthOverrideReason || null,
    overrideBy: input.healthOverrideBy || null,
    overrideAt: toIso(input.healthOverrideAt),
    headline,
    factors,
    evidence: {
      overdueOrders,
      recentOrders: mappedOrders.slice(0, 5),
      delayedProjects,
      qaIssueProjects,
      activeProjects: mappedProjects.slice(0, 6),
      followUpLogs: mappedFollowUps,
      metrics: {
        totalBilled,
        totalPaid,
        outstandingAr,
        overdueAr,
        collectionRate,
        totalOrders: mappedOrders.length,
        overdueOrderCount: overdueOrders.length,
        activeProjectCount: activeProjects.length,
        completedProjectCount: completedProjects.length,
        delayedTaskCount,
        qaRevisionCount: qaIssueProjects.length,
        daysSinceLastOrder,
        daysSinceLastFollowUp,
        nextFollowUpDaysDelta,
      },
    },
  }
}
