import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getDigitalProjects } from "@/app/actions/projects"
import {
  ProjectsCatalogClient,
  type ProjectSummaryItem,
} from "@/components/projects/ProjectsCatalogClient"
import type { ServicePillarKey } from "@/lib/pillars"

export const dynamic = "force-dynamic"

export default async function ProjectsPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["PROJECTS_CATALOG", "PROJECTS_APPROVALS", "PROJECTS"])) {
    redirect("/dashboard")
  }

  const res = await getDigitalProjects()
  const projects: ProjectSummaryItem[] =
    res.success && res.data
      ? res.data.map((p) => ({
          ...p,
          pillar: p.pillar as ServicePillarKey,
        }))
      : []

  return <ProjectsCatalogClient projects={projects} />
}
