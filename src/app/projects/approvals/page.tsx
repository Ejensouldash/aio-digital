import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getAllProjectsApprovalsOverview } from "@/app/actions/projects"
import { ApprovalsQueueClient } from "@/components/projects/ApprovalsQueueClient"

export const dynamic = "force-dynamic"

export default async function ProjectApprovalsPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["PROJECTS", "PROJECTS_APPROVALS"])) redirect("/dashboard")

  const res = await getAllProjectsApprovalsOverview()
  const projects = res.success && res.data ? res.data : []

  return <ApprovalsQueueClient projects={projects} />
}
