import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule, hasModule } from "@/lib/access"
import { getMasterPricesAction, getPricingCustomersAction } from "@/app/actions/pricing"
import { loadCustomerHealthDataset } from "@/lib/client-health-loader"
import { CustomersClient } from "@/components/sales/CustomersClient"

export const dynamic = "force-dynamic"

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["SALES_CUSTOMERS", "SALES_SKU_PRICING", "SALES"])) redirect("/sales")

  const { tab } = (await searchParams) || {}

  const [customers, masterPrices, pricingCustomers] = await Promise.all([
    loadCustomerHealthDataset(),
    getMasterPricesAction(),
    getPricingCustomersAction(),
  ])

  const sortedCustomers = [...customers].sort((a, b) => a.legalName.localeCompare(b.legalName))

  return (
    <CustomersClient
      customers={sortedCustomers}
      masterPrices={masterPrices}
      pricingCustomers={pricingCustomers}
      initialTab={
        tab === "PRICING" && hasModule(access, "SALES_SKU_PRICING") ? "PRICING" : "CUSTOMERS"
      }
      canViewPricing={hasModule(access, "SALES_SKU_PRICING")}
      canManageCustomers={hasModule(access, "SALES_CUSTOMERS_MANAGE")}
      canLogFollowUps={hasModule(access, "DASHBOARD_FOLLOWUPS")}
    />
  )
}
