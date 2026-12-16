import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ShieldAlert, Mail, Building2 } from "lucide-react"
import { prisma } from "@/lib/prisma"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { AccessForm } from "@/components/users/AccessForm"
import { PageEntrance } from "@/components/ui/MotionPrimitives"

export const dynamic = "force-dynamic"

export default async function EditUserAccessPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["USERS_MANAGE", "USERS"])) redirect("/dashboard")

  const { id } = await params
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      modules: true,
    },
  })

  if (!user) redirect("/users")

  return (
    <PageEntrance className="max-w-4xl mx-auto space-y-5 pb-12">
      <Link
        href="/users"
        className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Users
      </Link>

      {/* Profile Banner Card matching All in One System */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600" />
        <div className="px-6 pb-6">
          <div className="flex items-end justify-between -mt-10">
            <div className="h-20 w-20 rounded-2xl bg-gradient-to-tr from-blue-100 to-indigo-100 text-blue-700 border-4 border-white shadow-md flex items-center justify-center text-3xl font-black">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                user.role === "SUPERADMIN"
                  ? "bg-purple-50 text-purple-800 border-purple-200"
                  : user.role === "SUPERVISOR"
                    ? "bg-blue-50 text-blue-800 border-blue-200"
                    : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {user.role === "SUPERADMIN" && <ShieldAlert className="h-3 w-3 mr-1" />}
              {user.role}
            </span>
          </div>

          <div className="mt-4">
            <h1 className="text-2xl font-black tracking-tight text-slate-900">{user.name}</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Configure granular per-page and per-tab access permissions for this team member.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-3 bg-slate-50 rounded-xl border border-slate-100 px-4 py-3">
              <Mail className="h-4 w-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Email
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-slate-50 rounded-xl border border-slate-100 px-4 py-3">
              <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Department
                </p>
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {user.department || "Not assigned"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AccessForm userId={user.id} initialModules={user.modules || []} />
    </PageEntrance>
  )
}
