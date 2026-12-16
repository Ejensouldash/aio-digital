"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import {
  LayoutDashboard,
  FolderKanban,
  ShoppingCart,
  Users,
  Settings,
  ChevronDown,
  X,
  CalendarClock,
  Crown,
  DollarSign,
  Tag,
  FileSearch,
  Wallet,
  Loader2,
  MapPin,
} from "lucide-react"

interface SidebarUser {
  id: string
  name?: string | null
  email?: string | null
  role: string
  modules?: string[]
}

export function Sidebar({
  role,
  user,
  onMobileClose,
  isCollapsed,
}: {
  role: string
  user: SidebarUser
  onMobileClose?: () => void
  isCollapsed?: boolean
}) {
  const pathname = usePathname()
  const [pendingNav, setPendingNav] = useState<{ href: string; from: string } | null>(null)
  const isNavigatingTo = (href: string) =>
    Boolean(pendingNav && pendingNav.from === pathname && pendingNav.href === href)

  const currentPath =
    pendingNav && pendingNav.from === pathname ? pendingNav.href : pathname

  const isSuperAdmin = role === "SUPERADMIN"
  const userModules = new Set(user?.modules || [])

  const hasAccess = (mod: string) => isSuperAdmin || userModules.has(mod)
  const hasAnyAccess = (mods: string[]) => isSuperAdmin || mods.some((m) => userModules.has(m))

  // Collapsed by default as requested; only expands when clicking the small arrow button
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    projects: false,
    sales: false,
  })

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const showDashboard = hasAnyAccess(["DASHBOARD_VIEW", "DASHBOARD_FOLLOWUPS", "DASHBOARD"])
  const showProjects = hasAnyAccess([
    "PROJECTS_CATALOG",
    "PROJECTS_CREATE",
    "PROJECTS_TIMELINE",
    "PROJECTS_COSTING",
    "PROJECTS_QA",
    "PROJECTS_ASSETS",
    "PROJECTS_FINANCIAL",
    "PROJECTS_AI_REPORT",
    "PROJECTS_APPROVALS",
    "PROJECTS",
  ])
  const showSales = hasAnyAccess([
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

  const projectFirstHref = hasAccess("PROJECTS_CATALOG")
    ? "/projects"
    : hasAccess("PROJECTS_APPROVALS")
      ? "/projects/approvals"
      : hasAccess("PROJECTS_TIMELINE")
        ? "/projects/timeline"
        : "/projects/financial"

  const projectSubmenu = [
    ...(hasAccess("PROJECTS_CATALOG")
      ? [{ label: "Project Catalog", href: "/projects", icon: FolderKanban }]
      : []),
    ...(hasAccess("PROJECTS_APPROVALS")
      ? [{ label: "Approvals Queue", href: "/projects/approvals", icon: Crown }]
      : []),
    ...(hasAccess("PROJECTS_TIMELINE")
      ? [{ label: "Master Timeline", href: "/projects/timeline", icon: CalendarClock }]
      : []),
    ...(hasAccess("PROJECTS_FINANCIAL")
      ? [{ label: "Procurement & Finance", href: "/projects/financial", icon: DollarSign }]
      : []),
  ]

  const salesFirstHref = hasAccess("SALES_OVERVIEW")
    ? "/sales"
    : hasAnyAccess(["SALES_CUSTOMERS", "SALES_SKU_PRICING"])
      ? "/sales/customers"
      : hasAccess("SALES_INTAKE")
        ? "/sales/intake"
        : hasAccess("SALES_ORDERS")
          ? "/sales/orders"
          : "/sales/collections"

  const salesSubmenu = [
    ...(hasAccess("SALES_OVERVIEW")
      ? [{ label: "Sales Overview", href: "/sales", icon: ShoppingCart }]
      : []),
    ...(hasAnyAccess(["SALES_CUSTOMERS", "SALES_SKU_PRICING"])
      ? [{ label: "Customers & SKU Pricing", href: "/sales/customers", icon: Tag }]
      : []),
    ...(hasAccess("SALES_INTAKE")
      ? [{ label: "PO Upload (AI)", href: "/sales/intake", icon: FileSearch }]
      : []),
    ...(hasAccess("SALES_ORDERS")
      ? [{ label: "Sales Orders", href: "/sales/orders", icon: ShoppingCart }]
      : []),
    ...(hasAccess("SALES_COLLECTIONS")
      ? [{ label: "Collections & AR", href: "/sales/collections", icon: Wallet }]
      : []),
  ]

  const handleLinkClick = (href: string) => {
    setPendingNav({ href, from: pathname })
    if (onMobileClose) onMobileClose()
  }

  const isActiveLink = (href: string) => {
    if (href === "/dashboard" || href === "/projects" || href === "/sales") {
      return currentPath === href
    }
    return currentPath.startsWith(href)
  }

  return (
    <aside
      className={`h-full bg-slate-900 text-slate-100 flex flex-col border-r border-slate-800 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-slate-950 shrink-0">
        {!isCollapsed ? (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-sm shadow-sm">
              B2
            </div>
            <div>
              <h1 className="font-black text-sm tracking-tight text-white">BubblesO2 Digital</h1>
              <p className="text-[10px] uppercase font-bold tracking-widest text-cyan-400">
                BO2DG Lite
              </p>
            </div>
          </div>
        ) : (
          <div className="w-8 h-8 mx-auto rounded-lg bg-gradient-to-tr from-cyan-500 to-indigo-500 flex items-center justify-center font-black text-white text-sm">
            B2
          </div>
        )}
        {onMobileClose && (
          <button
            onClick={onMobileClose}
            className="md:hidden p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {showDashboard && (
          <>
            <Link
              href="/dashboard"
              onClick={() => handleLinkClick("/dashboard")}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] ${
                isActiveLink("/dashboard")
                  ? "text-white"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              {isActiveLink("/dashboard") && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-cyan-600 shadow-sm"
                />
              )}
              <LayoutDashboard className="h-4 w-4 shrink-0 relative z-10" />
              {!isCollapsed && (
                <span className="relative z-10 flex-1 flex items-center justify-between">
                  Dashboard
                  {isNavigatingTo("/dashboard") && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin opacity-80" />
                  )}
                </span>
              )}
            </Link>

            <Link
              href="/dashboard/heatmap"
              onClick={() => handleLinkClick("/dashboard/heatmap")}
              title={isCollapsed ? "Client Health Map" : undefined}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] ${
                isActiveLink("/dashboard/heatmap")
                  ? "text-white"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              {isActiveLink("/dashboard/heatmap") && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-cyan-600 shadow-sm"
                />
              )}
              <MapPin className="h-4 w-4 shrink-0 relative z-10 text-rose-400" />
              {!isCollapsed && (
                <span className="relative z-10 flex-1 flex items-center justify-between">
                  Client Health Map
                  {isNavigatingTo("/dashboard/heatmap") && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin opacity-80" />
                  )}
                </span>
              )}
            </Link>
          </>
        )}

        {/* Digital Projects: Click text/icon -> go to first page; click small arrow -> expand */}
        {showProjects && (
          <div className="pt-1.5">
            <div
              className={`relative flex items-center rounded-xl transition-colors ${
                currentPath.startsWith("/projects")
                  ? "bg-indigo-600/20 text-white border border-indigo-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Link
                href={projectFirstHref}
                onClick={() => handleLinkClick(projectFirstHref)}
                title={isCollapsed ? "Digital Projects" : undefined}
                className="flex-1 flex items-center gap-3 px-3 py-2.5 text-xs font-black uppercase tracking-wider min-w-0 active:scale-[0.98] transition-transform"
              >
                <FolderKanban className="h-4 w-4 shrink-0 text-indigo-400" />
                {!isCollapsed && (
                  <span className="truncate flex items-center gap-2">
                    Digital Projects
                    {isNavigatingTo(projectFirstHref) && (
                      <Loader2 className="h-3 w-3 animate-spin text-indigo-300" />
                    )}
                  </span>
                )}
              </Link>

              {!isCollapsed && projectSubmenu.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleSection("projects")
                  }}
                  aria-label="Expand Digital Projects submenu"
                  className="p-2.5 text-slate-400 hover:text-white rounded-r-xl cursor-pointer transition-colors"
                >
                  <motion.div
                    animate={{ rotate: openSections.projects ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </motion.div>
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {openSections.projects && !isCollapsed && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1 mt-1 pl-2 border-l border-slate-800 ml-4">
                    {projectSubmenu.map((item) => {
                      const active = isActiveLink(item.href)
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => handleLinkClick(item.href)}
                          className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] ${
                            active
                              ? "text-white"
                              : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sidebar-active-pill"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-indigo-600 shadow-sm"
                            />
                          )}
                          <item.icon className="h-3.5 w-3.5 shrink-0 relative z-10" />
                          <span className="relative z-10 flex-1 flex items-center justify-between truncate">
                            {item.label}
                            {isNavigatingTo(item.href) && (
                              <Loader2 className="h-3 w-3 animate-spin opacity-80" />
                            )}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Digital Sales: Click text/icon -> go to first page; click small arrow -> expand */}
        {showSales && (
          <div className="pt-1">
            <div
              className={`relative flex items-center rounded-xl transition-colors ${
                currentPath.startsWith("/sales")
                  ? "bg-cyan-600/20 text-white border border-cyan-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
              }`}
            >
              <Link
                href={salesFirstHref}
                onClick={() => handleLinkClick(salesFirstHref)}
                title={isCollapsed ? "Digital Sales" : undefined}
                className="flex-1 flex items-center gap-3 px-3 py-2.5 text-xs font-black uppercase tracking-wider min-w-0 active:scale-[0.98] transition-transform"
              >
                <ShoppingCart className="h-4 w-4 shrink-0 text-cyan-400" />
                {!isCollapsed && (
                  <span className="truncate flex items-center gap-2">
                    Digital Sales
                    {isNavigatingTo(salesFirstHref) && (
                      <Loader2 className="h-3 w-3 animate-spin text-cyan-300" />
                    )}
                  </span>
                )}
              </Link>

              {!isCollapsed && salesSubmenu.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleSection("sales")
                  }}
                  aria-label="Expand Digital Sales submenu"
                  className="p-2.5 text-slate-400 hover:text-white rounded-r-xl cursor-pointer transition-colors"
                >
                  <motion.div
                    animate={{ rotate: openSections.sales ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </motion.div>
                </button>
              )}
            </div>

            <AnimatePresence initial={false}>
              {openSections.sales && !isCollapsed && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-1 mt-1 pl-2 border-l border-slate-800 ml-4">
                    {salesSubmenu.map((item) => {
                      const active = isActiveLink(item.href)
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => handleLinkClick(item.href)}
                          className={`relative flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] ${
                            active
                              ? "text-white"
                              : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sidebar-active-pill"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-cyan-600 shadow-sm"
                            />
                          )}
                          <item.icon className="h-3.5 w-3.5 shrink-0 relative z-10" />
                          <span className="relative z-10 flex-1 flex items-center justify-between truncate">
                            {item.label}
                            {isNavigatingTo(item.href) && (
                              <Loader2 className="h-3 w-3 animate-spin opacity-80" />
                            )}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Admin / System */}
        <div className="pt-3 border-t border-slate-800 mt-3 space-y-1">
          {hasAnyAccess(["USERS_MANAGE", "USERS"]) && (
            <Link
              href="/users"
              onClick={() => handleLinkClick("/users")}
              className={`relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] ${
                isActiveLink("/users")
                  ? "text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {isActiveLink("/users") && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-slate-700"
                />
              )}
              <Users className="h-4 w-4 shrink-0 relative z-10" />
              {!isCollapsed && (
                <span className="relative z-10 flex-1 flex items-center justify-between">
                  User Management
                  {isNavigatingTo("/users") && <Loader2 className="h-3 w-3 animate-spin" />}
                </span>
              )}
            </Link>
          )}
          {hasAnyAccess(["SETTINGS_VIEW", "SETTINGS"]) && (
            <Link
              href="/settings"
              onClick={() => handleLinkClick("/settings")}
              className={`relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] ${
                isActiveLink("/settings")
                  ? "text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {isActiveLink("/settings") && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-slate-700"
                />
              )}
              <Settings className="h-4 w-4 shrink-0 relative z-10" />
              {!isCollapsed && (
                <span className="relative z-10 flex-1 flex items-center justify-between">
                  Settings
                  {isNavigatingTo("/settings") && <Loader2 className="h-3 w-3 animate-spin" />}
                </span>
              )}
            </Link>
          )}
        </div>
      </nav>

      {/* Footer Info */}
      {!isCollapsed && (
        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400">
          <p className="font-semibold text-slate-300 truncate">{user?.name || "Team Member"}</p>
          <p className="truncate text-[10px] uppercase tracking-wider text-cyan-400">{role}</p>
        </div>
      )}
    </aside>
  )
}
