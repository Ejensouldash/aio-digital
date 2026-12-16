"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { motion } from "framer-motion"
import { LayoutDashboard, Users, FileSearch, ShoppingCart, Wallet } from "lucide-react"

export function SalesTabs({
  permissions,
}: {
  permissions: {
    overview: boolean
    customers: boolean
    intake: boolean
    orders: boolean
    collections: boolean
  }
}) {
  const pathname = usePathname()

  const tabs = [
    ...(permissions.overview ? [{ label: "Sales Overview", href: "/sales", icon: LayoutDashboard }] : []),
    ...(permissions.customers
      ? [{ label: "Customers & SKU Pricing", href: "/sales/customers", icon: Users }]
      : []),
    ...(permissions.intake ? [{ label: "PO Upload (AI)", href: "/sales/intake", icon: FileSearch }] : []),
    ...(permissions.orders ? [{ label: "Sales Orders", href: "/sales/orders", icon: ShoppingCart }] : []),
    ...(permissions.collections
      ? [{ label: "Collections & AR", href: "/sales/collections", icon: Wallet }]
      : []),
  ]

  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-slate-200" aria-label="Digital Sales tabs">
      {tabs.map((tab) => {
        const active =
          tab.href === "/sales" ? pathname === "/sales" : pathname.startsWith(tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`relative inline-flex shrink-0 items-center gap-2 px-3.5 py-3 text-xs font-black transition active:scale-95 ${
              active ? "text-cyan-700" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {active && (
              <motion.span
                layoutId="sales-tab-underline"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-cyan-600 rounded-full"
              />
            )}
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
