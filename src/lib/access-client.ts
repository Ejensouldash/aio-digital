// Client-safe legacy module expansion helper (no Prisma/Node imports)
const LEGACY_EXPANSION: Record<string, string[]> = {
  DASHBOARD: ["DASHBOARD_VIEW", "DASHBOARD_FOLLOWUPS"],
  PROJECTS: [
    "PROJECTS_CATALOG",
    "PROJECTS_CREATE",
    "PROJECTS_TIMELINE",
    "PROJECTS_COSTING",
    "PROJECTS_QA",
    "PROJECTS_ASSETS",
    "PROJECTS_FINANCIAL",
    "PROJECTS_AI_REPORT",
  ],
  PROJECTS_APPROVALS: ["PROJECTS_APPROVALS"],
  SALES: [
    "SALES_OVERVIEW",
    "SALES_CUSTOMERS",
    "SALES_SKU_PRICING",
    "SALES_CUSTOMERS_MANAGE",
    "SALES_INTAKE",
    "SALES_ORDERS",
    "SALES_ORDERS_CREATE",
    "SALES_COLLECTIONS",
  ],
  SALES_CUSTOMERS: ["SALES_CUSTOMERS", "SALES_SKU_PRICING", "SALES_CUSTOMERS_MANAGE"],
  SALES_INTAKE: ["SALES_INTAKE"],
  SALES_ORDERS: ["SALES_ORDERS", "SALES_ORDERS_CREATE"],
  SALES_COLLECTIONS: ["SALES_COLLECTIONS"],
  USERS: ["USERS_MANAGE"],
  SETTINGS: ["SETTINGS_VIEW"],
}

export function expandUserModules(rawModules: string[]): Set<string> {
  const expanded = new Set<string>()
  for (const mod of rawModules) {
    expanded.add(mod)
    const mapped = LEGACY_EXPANSION[mod]
    if (mapped) {
      for (const child of mapped) expanded.add(child)
    }
  }
  return expanded
}
