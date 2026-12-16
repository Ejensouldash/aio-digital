import { cache } from "react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { expandUserModules } from "@/lib/access-client"
export { DIGITAL_MODULES, type DigitalModuleKey } from "@/lib/pillars"
export { expandUserModules } from "@/lib/access-client"

export const getSession = cache(async () => auth())

export type AccessInfo = {
  userId: string
  role: string
  isSuperAdmin: boolean
  modules: string[]
  name: string | null
  email: string | null
  department: string | null
  signatureUrl: string | null
}

export const getAccessInfo = cache(async (): Promise<AccessInfo | null> => {
  const session = await getSession()
  if (!session?.user?.id) return null

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      role: true,
      department: true,
      modules: true,
      signatureUrl: true,
    },
  })

  const isSuperAdmin = dbUser?.role === "SUPERADMIN" || session.user.role === "SUPERADMIN"
  const rawModules = dbUser?.modules || []
  const expandedModules = Array.from(expandUserModules(rawModules))

  return {
    userId: session.user.id,
    role: dbUser?.role || session.user.role,
    isSuperAdmin,
    modules: expandedModules,
    name: dbUser?.name || session.user.name || null,
    email: dbUser?.email || session.user.email || null,
    department: dbUser?.department || null,
    signatureUrl: dbUser?.signatureUrl || null,
  }
})

export function hasModule(access: AccessInfo | null, mod: string): boolean {
  if (!access) return false
  return access.isSuperAdmin || access.modules.includes(mod)
}

export function hasAnyModule(access: AccessInfo | null, mods: string[]): boolean {
  if (!access) return false
  return access.isSuperAdmin || mods.some((m) => access.modules.includes(m))
}
