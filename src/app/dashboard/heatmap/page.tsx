import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule, hasModule } from "@/lib/access"
import { loadCustomerHealthDataset } from "@/lib/client-health-loader"
import { ClientHealthHeatmapClient } from "@/components/maps/ClientHealthHeatmapClient"

export const dynamic = "force-dynamic"

export default async function ClientHealthHeatmapPage({
  searchParams,
}: {
  searchParams: Promise<{ customer?: string }>
}) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")

  if (!hasAnyModule(access, ["DASHBOARD_VIEW", "DASHBOARD_FOLLOWUPS", "DASHBOARD"])) {
    return (
      <div className="max-w-2xl mx-auto mt-16 bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <h2 className="text-xl font-black text-slate-900">Access Restricted</h2>
        <p className="text-sm text-slate-500 mt-2">
          Your account does not currently have access to the Client Health Interactive Heatmap.
        </p>
      </div>
    )
  }

  const { customer } = (await searchParams) || {}
  const customers = await loadCustomerHealthDataset()

  return (
    <ClientHealthHeatmapClient
      initialCustomers={customers}
      initialFocusCustomerId={customer || null}
      canLogFollowUps={hasModule(access, "DASHBOARD_FOLLOWUPS")}
      canManageCustomers={hasModule(access, "SALES_CUSTOMERS_MANAGE")}
    />
  )
}
