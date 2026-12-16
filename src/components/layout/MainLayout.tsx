import { MobileLayoutWrapper } from "./MobileLayoutWrapper"
import { getAccessInfo } from "@/lib/access"

export async function MainLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccessInfo()

  if (!access) {
    return <>{children}</>
  }

  const freshUser = {
    id: access.userId,
    role: access.role,
    modules: access.modules,
    name: access.name,
    email: access.email,
  }

  return (
    <MobileLayoutWrapper role={freshUser.role} user={freshUser}>
      {children}
    </MobileLayoutWrapper>
  )
}
