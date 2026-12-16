import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { NewProjectForm } from "@/components/projects/NewProjectForm"

export const dynamic = "force-dynamic"

export default async function NewProjectPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["PROJECTS_CREATE", "PROJECTS"])) redirect("/projects")

  const customers = await prisma.customer
    .findMany({
      select: { id: true, customerCode: true, legalName: true },
      orderBy: { legalName: "asc" },
      take: 300,
    })
    .catch(() => [])

  return <NewProjectForm customers={customers} />
}
