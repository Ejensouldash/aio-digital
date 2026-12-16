import { redirect } from "next/navigation"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { SalesTabs } from "@/components/sales/SalesTabs"

export default async function SalesLayout({ children }: { children: React.ReactNode }) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (
    !hasAnyModule(access, [
      "SALES_OVERVIEW",
      "SALES_CUSTOMERS",
      "SALES_SKU_PRICING",
      "SALES_CUSTOMERS_MANAGE",
      "SALES_INTAKE",
      "SALES_ORDERS",
      "SALES_ORDERS_CREATE",
      "SALES_COLLECTIONS",
      "SALES",
    ])
  ) {
    redirect("/dashboard")
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] pb-12">
      <header className="mb-2">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-cyan-700">
          BubblesO2 Digital Sales
        </p>
        <h1 className="mt-0.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-950">
          Commercial Sales, SKU Matrix &amp; AR
        </h1>
      </header>
      <SalesTabs
        permissions={{
          overview: hasAnyModule(access, ["SALES_OVERVIEW", "SALES"]),
          customers: hasAnyModule(access, ["SALES_CUSTOMERS", "SALES_SKU_PRICING", "SALES"]),
          intake: hasAnyModule(access, ["SALES_INTAKE", "SALES"]),
          orders: hasAnyModule(access, ["SALES_ORDERS", "SALES_ORDERS_CREATE", "SALES"]),
          collections: hasAnyModule(access, ["SALES_COLLECTIONS", "SALES"]),
        }}
      />
      {children}
    </div>
  )
}
