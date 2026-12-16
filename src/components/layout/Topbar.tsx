"use client"

import { LogOut, User, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"

export function Topbar({
  user,
  onMenuClick,
  isCollapsed,
  onToggleCollapse,
}: {
  user: { name?: string | null; role?: string }
  onMenuClick?: () => void
  isCollapsed?: boolean
  onToggleCollapse?: () => void
}) {
  const pathname = usePathname()

  let title = "Digital Executive Dashboard"
  if (pathname.startsWith("/dashboard/heatmap")) title = "Client Health Interactive Heatmap"
  else if (pathname.startsWith("/projects/approvals")) title = "Project Approvals Queue"
  else if (pathname.startsWith("/projects/timeline")) title = "Master Work Timeline"
  else if (pathname.startsWith("/projects/financial")) title = "Project Procurement & Finance"
  else if (pathname.startsWith("/projects/new")) title = "Register New Digital Project"
  else if (pathname.startsWith("/projects")) title = "Digital Projects Hub"
  else if (pathname.startsWith("/sales/customers")) title = "Customers & SKU Pricing Matrix"
  else if (pathname.startsWith("/sales/intake")) title = "PO & Brief Intake (AI)"
  else if (pathname.startsWith("/sales/orders")) title = "Sales Orders"
  else if (pathname.startsWith("/sales/collections")) title = "Collections & Accounts Receivable"
  else if (pathname.startsWith("/sales")) title = "Digital Sales Hub"
  else if (pathname.startsWith("/users")) title = "User Administration"
  else if (pathname.startsWith("/settings")) title = "Account & System Settings"

  return (
    <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 md:px-6 shadow-xs sticky top-0 z-30">
      <div className="flex items-center min-w-0">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="mr-3 md:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg transition-colors"
            aria-label="Open Mobile Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            className="hidden md:flex mr-3 p-2 -ml-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 rounded-lg transition-colors items-center justify-center"
            aria-label="Toggle Sidebar Collapse"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-5 w-5 text-cyan-600" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        )}
        <h2 className="text-base md:text-lg font-black text-slate-800 tracking-tight truncate">
          {title}
        </h2>
      </div>

      <div className="flex items-center space-x-3">
        <Link
          href="/settings"
          className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-100 transition-colors group"
          title="Account Settings"
        >
          <div className="bg-cyan-100 p-1.5 rounded-full group-hover:bg-cyan-200 transition-colors">
            <User className="h-4 w-4 text-cyan-700" />
          </div>
          <span className="text-sm font-semibold text-slate-700 hidden sm:block">
            {user?.name || "User"}
          </span>
        </Link>

        <div className="h-5 w-px bg-slate-200" />

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center text-xs font-bold text-rose-600 hover:text-rose-700 transition-colors cursor-pointer px-2 py-1.5 rounded-lg hover:bg-rose-50"
          title="Sign Out"
        >
          <LogOut className="h-4 w-4 mr-1.5" />
          <span className="hidden sm:block">Sign out</span>
        </button>
      </div>
    </header>
  )
}
