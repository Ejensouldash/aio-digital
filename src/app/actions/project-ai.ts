"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { getAccessInfo } from "@/lib/access"
import { generateGeminiText } from "@/lib/ai/gemini"

export async function generateDigitalProjectAiSummary(projectId: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized. Please sign in." }

    const apiKey = process.env.GEMINI_API_KEY?.trim()
    if (!apiKey) {
      return {
        success: false,
        error: "GEMINI_API_KEY is not configured. You can still edit and save report notes manually.",
      }
    }

    const project = await prisma.digitalProject.findUnique({
      where: { id: projectId },
      include: {
        bqItems: { orderBy: { orderIndex: "asc" } },
        tasks: {
          orderBy: [{ currentWeek: "asc" }, { createdAt: "asc" }],
          include: { rescheduleLogs: true },
        },
        qaSessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { items: true },
        },
      },
    })

    if (!project) return { success: false, error: "Project not found." }

    const totalTasks = project.tasks.length
    const completed = project.tasks.filter((t) => t.status === "COMPLETED").length
    const delayed = project.tasks.filter((t) => t.status === "DELAYED").length
    const progress = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0
    const totalBq =
      project.totalBqAmount || project.bqItems.reduce((s, it) => s + (it.amount || 0), 0)
    const latestQa = project.qaSessions[0]
    const qaPassed = latestQa?.items.filter((it) => it.qaResult === "PASS").length || 0

    const taskRows = project.tasks
      .map((t) => `- Week ${t.currentWeek} (Orig W${t.plannedWeek}): ${t.taskName} [${t.status}] | PIC: ${t.assignedTo || "Unassigned"}`)
      .join("\n")

    const bqRows = project.bqItems
      .map((b) => `- ${b.category}: ${b.description} (${b.quantity} ${b.unit} @ RM ${b.unitRate.toFixed(2)} = RM ${b.amount.toFixed(2)})`)
      .join("\n")

    const prompt = `
You are a Senior Digital Operations Director at BubblesO2 Digital.
Produce a polished, boardroom-ready **Executive Project Dossier** in clean GitHub-Flavored Markdown (with structured tables, concise bullet insights, and callout highlights — never raw ASCII walls of text).

PROJECT DATA:
- Project Code: ${project.projectCode}
- Title: ${project.title}
- Service Pillar: ${project.pillar}
- Client: ${project.clientName || "Internal"}
- Site / Platform: ${project.siteOrPlatform || "Digital Channels"}
- Project Manager: ${project.projectManager || "Assigned PIC"}
- Current Status: ${project.status}
- Progress: ${progress}% (${completed}/${totalTasks} completed, ${delayed} rescheduled)
- Costing Ceiling: RM ${totalBq.toFixed(2)}
- Vendor POs Committed: RM ${(project.totalPoAmount || 0).toFixed(2)}
- Vendor Invoiced: RM ${(project.totalInvoicedAmount || 0).toFixed(2)}
- QA & Client Sign-Off: ${latestQa?.overallResult || "PENDING"} (${qaPassed}/${latestQa?.items.length || 0} passed)

TASKS:
${taskRows || "- No tasks logged yet"}

COSTING / BQ ITEMS:
${bqRows || "- No costing items logged yet"}

STRICT OUTPUT STRUCTURE:
# Executive Project Report — ${project.projectCode}

> **Overall Health Snapshot:** One concise executive sentence summarizing delivery status, budget standing, and immediate focus.

### 1. Project Overview
Provide a clean 2-column Markdown table ('| Attribute | Details |') covering Project Code, Client, Service Pillar, Site/Platform, Project Manager, and Status.

### 2. Delivery & Milestone Schedule
Provide a clean Markdown table ('| Week | Deliverable | PIC | Status |') summarizing the tasks above, followed by 2 concise analytical bullet points on schedule velocity and delays.

### 3. Costing & Financial Governance
Provide a clean Markdown table ('| Metric | Amount (MYR) | Notes |') comparing Costing/BQ Ceiling, Vendor POs Committed, Vendor Invoiced, and Remaining Budget Variance.

### 4. QA & Client Sign-Off Readiness
Summarize QA verification status (${latestQa?.overallResult || "PENDING"}) and readiness criteria before client handover.

### 5. Action Plan & Risk Mitigation
Provide a prioritized numbered list ('1.', '2.', '3.') of concrete next actions with owner roles.
`

    const { text: aiSummary, modelUsed } = await generateGeminiText(prompt, 4000)

    await prisma.digitalProject.update({
      where: { id: projectId },
      data: { aiSummary, aiGeneratedAt: new Date() },
    })

    revalidatePath(`/projects/${projectId}`)
    return { success: true, aiSummary, modelUsed }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to generate AI executive summary."
    return { success: false, error: msg }
  }
}

export async function updateDigitalProjectAiSummary(projectId: string, aiSummary: string) {
  try {
    const access = await getAccessInfo()
    if (!access) return { success: false, error: "Unauthorized" }

    await prisma.digitalProject.update({
      where: { id: projectId },
      data: { aiSummary, aiGeneratedAt: new Date() },
    })

    revalidatePath(`/projects/${projectId}`)
    return { success: true }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save report notes."
    return { success: false, error: msg }
  }
}
