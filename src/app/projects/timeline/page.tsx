import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, CalendarClock, AlertTriangle, CheckCircle2, Clock } from "lucide-react"
import { getAccessInfo, hasAnyModule } from "@/lib/access"
import { getAllProjectsTimelineOverview } from "@/app/actions/projects"
import { getPillarMeta } from "@/lib/pillars"

export const dynamic = "force-dynamic"

export default async function MasterTimelinePage() {
  const access = await getAccessInfo()
  if (!access) redirect("/login")
  if (!hasAnyModule(access, ["PROJECTS_TIMELINE", "PROJECTS"])) redirect("/projects")

  const res = await getAllProjectsTimelineOverview()
  const projects = res.success && res.data ? res.data : []

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      <Link
        href="/projects"
        className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Digital Projects
      </Link>

      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-bold uppercase tracking-wider mb-2">
          <CalendarClock className="h-3.5 w-3.5" /> Master Weekly Lookahead
        </div>
        <h1 className="text-2xl font-black text-slate-900">Cross-Project Schedule &amp; Delay Audit</h1>
        <p className="text-xs text-slate-500 mt-1">
          Consolidated weekly execution status and reschedule justification history across all digital projects.
        </p>
      </div>

      <div className="space-y-4">
        {projects.map((p) => {
          const pillar = getPillarMeta(p.pillar)
          const completed = p.tasks.filter((t) => t.status === "COMPLETED").length
          const delayed = p.tasks.filter((t) => t.status === "DELAYED").length

          return (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold bg-slate-100 px-2.5 py-1 rounded">
                    {p.projectCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pillar.badgeClass}`}
                  >
                    {pillar.shortLabel}
                  </span>
                  <h2 className="text-base font-black text-slate-900">{p.title}</h2>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-emerald-700 font-bold">
                    {completed}/{p.tasks.length} Completed
                  </span>
                  {delayed > 0 && (
                    <span className="text-amber-700 font-bold flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" /> {delayed} Rescheduled
                    </span>
                  )}
                  <Link
                    href={`/projects/${p.id}?tab=timeline`}
                    className="font-bold text-cyan-700 hover:underline"
                  >
                    Manage Timeline →
                  </Link>
                </div>
              </div>

              {p.tasks.length === 0 ? (
                <p className="text-xs text-slate-400">No tasks scheduled yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {p.tasks.map((t) => (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl border text-xs ${
                        t.status === "COMPLETED"
                          ? "bg-emerald-50/60 border-emerald-200"
                          : t.status === "DELAYED"
                            ? "bg-amber-50/70 border-amber-200"
                            : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-bold text-slate-700">
                          Week {t.currentWeek}
                          {t.currentWeek !== t.plannedWeek && ` (from W${t.plannedWeek})`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold">
                          {t.status === "COMPLETED" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          ) : t.status === "DELAYED" ? (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          {t.status}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900">{t.taskName}</p>
                      {t.assignedTo && (
                        <p className="text-[11px] text-slate-500 mt-0.5">PIC: {t.assignedTo}</p>
                      )}
                      {t.rescheduleLogs.length > 0 && (
                        <p className="text-[11px] text-amber-800 mt-1.5 italic">
                          Last delay reason: {t.rescheduleLogs[0].reason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {projects.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            No projects found.
          </div>
        )}
      </div>
    </div>
  )
}
