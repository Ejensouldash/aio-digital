import {
  LayoutDashboard,
  PhoneCall,
  FolderKanban,
  FolderPlus,
  CalendarClock,
  FileSpreadsheet,
  ClipboardCheck,
  Layers,
  DollarSign,
  Sparkles,
  Crown,
  ShoppingCart,
  Users,
  Tag,
  UserPlus,
  FileSearch,
  PlusCircle,
  Wallet,
  Shield,
  Settings,
  type LucideIcon,
} from "lucide-react"

export type ModuleDef = {
  id: string
  name: string
  description: string
  icon: LucideIcon
}

export type CategoryDef = {
  id: string
  name: string
  icon: LucideIcon
  iconClass: string
  modules: ModuleDef[]
}

export const MODULE_CATEGORIES: CategoryDef[] = [
  {
    id: "DASHBOARD",
    name: "Dashboard & Follow-Up",
    icon: LayoutDashboard,
    iconClass: "bg-cyan-50 text-cyan-700 border-cyan-100",
    modules: [
      {
        id: "DASHBOARD_VIEW",
        name: "Executive Dashboard & Analytics",
        description: "View 5-pillar revenue analytics, pending queue, and client-health heatmap.",
        icon: LayoutDashboard,
      },
      {
        id: "DASHBOARD_FOLLOWUPS",
        name: "Client Follow-Up & Health Logging",
        description: "Log follow-up calls/WhatsApp updates and update customer health status.",
        icon: PhoneCall,
      },
    ],
  },
  {
    id: "DIGITAL_PROJECTS",
    name: "Digital Projects",
    icon: FolderKanban,
    iconClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
    modules: [
      {
        id: "PROJECTS_CATALOG",
        name: "Project Catalog & Overview",
        description: "Browse and filter digital projects across LED, Content, Ads, System AIO, and Rental.",
        icon: FolderKanban,
      },
      {
        id: "PROJECTS_CREATE",
        name: "Register New Digital Project",
        description: "Create new project workspaces and link clients or sales orders.",
        icon: FolderPlus,
      },
      {
        id: "PROJECTS_TIMELINE",
        name: "Work Plan & Weekly Timeline",
        description: "View Master Timeline and manage weekly tasks & delay justification logs.",
        icon: CalendarClock,
      },
      {
        id: "PROJECTS_COSTING",
        name: "Costing & Quotation (BQ)",
        description: "Edit digital BQ line items, service units, rates, and print scope sheets.",
        icon: FileSpreadsheet,
      },
      {
        id: "PROJECTS_QA",
        name: "QA & Client Sign-Off",
        description: "Run deliverable quality checks and record internal/client sign-off.",
        icon: ClipboardCheck,
      },
      {
        id: "PROJECTS_ASSETS",
        name: "Briefs, Mockups & Technical Specs",
        description: "Upload and preview creative briefs, ad mockups, LED specs, and wireframes.",
        icon: Layers,
      },
      {
        id: "PROJECTS_FINANCIAL",
        name: "Procurement & Vendor Finance",
        description: "Access project finance overview, vendor POs, handover DOs, and invoices.",
        icon: DollarSign,
      },
      {
        id: "PROJECTS_AI_REPORT",
        name: "Executive Project Report (AI)",
        description: "Generate and edit Gemini 3.8 Flash executive project dossiers.",
        icon: Sparkles,
      },
      {
        id: "PROJECTS_APPROVALS",
        name: "Approvals Queue (Boss Sign-Off)",
        description: "Submit proposals for review and approve or request revision on budgets.",
        icon: Crown,
      },
    ],
  },
  {
    id: "DIGITAL_SALES",
    name: "Digital Sales",
    icon: ShoppingCart,
    iconClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
    modules: [
      {
        id: "SALES_OVERVIEW",
        name: "Sales Overview Dashboard",
        description: "View 5-pillar sales totals, overdue alerts, and recent order feed.",
        icon: ShoppingCart,
      },
      {
        id: "SALES_CUSTOMERS",
        name: "Customer Master Directory",
        description: "View and search registered digital clients and their primary pillars.",
        icon: Users,
      },
      {
        id: "SALES_SKU_PRICING",
        name: "SKU Master & Customer Pricing Matrix",
        description: "Manage service SKUs and set custom per-customer contracted rates.",
        icon: Tag,
      },
      {
        id: "SALES_CUSTOMERS_MANAGE",
        name: "Create & Import Customers",
        description: "Add new customers manually or import client masterlists via Excel.",
        icon: UserPlus,
      },
      {
        id: "SALES_INTAKE",
        name: "PO & Brief Upload (AI Extraction)",
        description: "Upload client POs/briefs for Gemini 3.8 Flash extraction and conversion.",
        icon: FileSearch,
      },
      {
        id: "SALES_ORDERS",
        name: "Sales Orders & PDF/Excel Export",
        description: "View Sales Orders and download formatted PDF or Excel exports.",
        icon: ShoppingCart,
      },
      {
        id: "SALES_ORDERS_CREATE",
        name: "Create Sales Orders & Convert to Project",
        description: "Create new Sales Orders and convert confirmed orders into Digital Projects.",
        icon: PlusCircle,
      },
      {
        id: "SALES_COLLECTIONS",
        name: "Collections & Accounts Receivable",
        description: "Track unpaid/overdue balances and record client payment receipts.",
        icon: Wallet,
      },
    ],
  },
  {
    id: "ADMINISTRATION",
    name: "Administration",
    icon: Shield,
    iconClass: "bg-rose-50 text-rose-700 border-rose-100",
    modules: [
      {
        id: "USERS_MANAGE",
        name: "User Management & Access Control",
        description: "Create team accounts, edit roles, and configure granular module access.",
        icon: Shield,
      },
      {
        id: "SETTINGS_VIEW",
        name: "Account & System Settings",
        description: "Change password and view AI & cloud storage integration status.",
        icon: Settings,
      },
    ],
  },
]

export const ALL_GRANULAR_MODULE_IDS = MODULE_CATEGORIES.flatMap((c) =>
  c.modules.map((m) => m.id)
)
