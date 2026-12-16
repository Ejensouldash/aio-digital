import { redirect } from "next/navigation"
import { getAccessInfo } from "@/lib/access"
import { isR2Configured } from "@/lib/r2"
import { SettingsClient } from "@/components/settings/SettingsClient"

export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")

  return (
    <SettingsClient
      user={{
        name: access.name,
        email: access.email,
        role: access.role,
        department: access.department,
      }}
      integrations={{
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        r2Configured: isR2Configured(),
      }}
    />
  )
}
