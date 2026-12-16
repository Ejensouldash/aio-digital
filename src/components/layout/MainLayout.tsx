import { MobileLayoutWrapper } from "./MobileLayoutWrapper"
import { expandUserModules, getSession } from "@/lib/access"
import { prisma } from "@/lib/prisma"

export async function MainLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()

  if (!session?.user?.id) {
    return <>{children}</>
  }

  const liveUser = await prisma.user
    .findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, role: true, modules: true },
    })
    .catch(() => null)

  const rawModules = liveUser?.modules || session.user.modules || []

  const freshUser = {
    id: session.user.id,
    role: liveUser?.role || session.user.role,
    modules: Array.from(expandUserModules(rawModules)),
    name: liveUser?.name || session.user.name,
    email: liveUser?.email || session.user.email,
  }

  return (
    <MobileLayoutWrapper role={freshUser.role} user={freshUser}>
      {children}
    </MobileLayoutWrapper>
  )
}
