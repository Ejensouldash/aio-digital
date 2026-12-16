"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  History,
  Loader2,
  X,
  CalendarDays,
  FileDown,
} from "lucide-react"
import {
  createProjectTask,
  updateProjectTaskStatus,
  rescheduleProjectTask,
} from "@/app/actions/projects"
import { DIGITAL_DELAY_PRESETS } from "@/lib/pillars"
import { formatMalaysiaDateTime } from "@/lib/dateTime"

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectTimelineTab({ projectId, tasks = [] }: { projectId: string; tasks: any[] }) {
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  // Add Task Modal
  const [showAddModal, setShowAddModal] = useState(false)
  const [newTaskWeek, setNewTaskWeek] = useState(1)
  const [newTaskName, setNewTaskName] = useState("")
  const [newTaskDesc, setNewTaskDesc] = useState("")
  const [newTaskAssigned, setNewTaskAssigned] = useState("")

  // Reschedule Modal
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rescheduleTask, setRescheduleTask] = useState<any | null>(null)
  const [targetWeek, setTargetWeek] = useState(1)
  const [delayReason, setDelayReason] = useState("")

  const maxWeek = tasks.reduce((max, t) => Math.max(max, t.currentWeek || 1), 4)
  const weekNumbers = Array.from({ length: Math.max(maxWeek, 4) }, (_, i) => i + 1)

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskName.trim()) return
    setIsProcessing(true)
    setStatusMsg(null)
    const res = await createProjectTask(
      projectId,
      newTaskWeek,
      newTaskName,
      newTaskDesc,
      newTaskAssigned
    )
    setIsProcessing(false)
    if (res.success) {
      setShowAddModal(false)
      setNewTaskName("")
      setNewTaskDesc("")
      setNewTaskAssigned("")
      setStatusMsg({ type: "success", text: `Task added to Week ${newTaskWeek}.` })
      router.refresh()
    } else {
      setStatusMsg({ type: "error", text: res.error || "Failed to add task." })
    }
  }

  const handleToggleStatus = async (taskId: string, nextStatus: "COMPLETED" | "IN_PROGRESS" | "PENDING") => {
    setIsProcessing(true)
    await updateProjectTaskStatus(taskId, projectId, nextStatus)
    setIsProcessing(false)
    router.refresh()
  }

  const handleSubmitReschedule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rescheduleTask || !delayReason.trim()) return
    setIsProcessing(true)
    const res = await rescheduleProjectTask(
      rescheduleTask.id,
      projectId,
      targetWeek,
      delayReason.trim()
    )
    setIsProcessing(false)
    if (res.success) {
      setRescheduleTask(null)
      setStatusMsg({
        type: "success",
        text: `Rescheduled to Week ${targetWeek} with delay reason logged.`,
      })
      router.refresh()
    } else {
      setStatusMsg({ type: "error", text: res.error || "Failed to reschedule." })
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-blue-600" />
            Weekly Lookahead &amp; Reschedule Audit
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Plan weekly deliverables. Moving a task to another week requires a mandatory delay justification.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <a
            href={`/api/projects/${projectId}/pdf?type=timeline`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
          >
            <FileDown className="h-4 w-4" /> Export Timeline PDF
          </a>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer active:scale-95 transition"
          >
            <Plus className="h-4 w-4" /> Add Deliverable Task
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            statusMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Weekly Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {weekNumbers.map((week) => {
          const weekTasks = tasks.filter((t) => (t.currentWeek || 1) === week)
          return (
            <div
              key={week}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col gap-3"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                  Week {week}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                  {weekTasks.length} tasks
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {weekTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-3 rounded-xl border text-xs space-y-2 ${
                      task.status === "COMPLETED"
                        ? "bg-emerald-50/70 border-emerald-200"
                        : task.status === "DELAYED"
                          ? "bg-amber-50/70 border-amber-200"
                          : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-900">{task.taskName}</p>
                      {task.status === "COMPLETED" ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      ) : task.status === "DELAYED" ? (
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      ) : (
                        <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                      )}
                    </div>

                    {task.description && (
                      <p className="text-[11px] text-slate-600">{task.description}</p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{task.assignedTo || "Unassigned"}</span>
                      {task.plannedWeek !== task.currentWeek && (
                        <span className="font-mono text-amber-700 font-semibold">
                          Orig: W{task.plannedWeek}
                        </span>
                      )}
                    </div>

                    {task.rescheduleLogs?.length > 0 && (
                      <div className="p-2 rounded-lg bg-white/80 border border-amber-200/70 text-[10px] text-amber-900 space-y-0.5">
                        <p className="font-bold flex items-center gap-1">
                          <History className="h-3 w-3" /> Delay Log:
                        </p>
                        <p>{task.rescheduleLogs[0].reason}</p>
                        <p className="text-slate-400">
                          {formatMalaysiaDateTime(task.rescheduleLogs[0].createdAt)}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                      <div className="flex gap-1">
                        {task.status !== "COMPLETED" ? (
                          <button
                            disabled={isProcessing}
                            onClick={() => handleToggleStatus(task.id, "COMPLETED")}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50 active:scale-95 transition"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Mark Complete
                          </button>
                        ) : (
                          <button
                            disabled={isProcessing}
                            onClick={() => handleToggleStatus(task.id, "IN_PROGRESS")}
                            className="px-2.5 py-1 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            Reopen
                          </button>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          setRescheduleTask(task)
                          setTargetWeek((task.currentWeek || 1) + 1)
                          setDelayReason("")
                        }}
                        className="text-[10px] font-bold text-amber-700 hover:underline cursor-pointer"
                      >
                        Reschedule
                      </button>
                    </div>
                  </div>
                ))}

                {weekTasks.length === 0 && (
                  <p className="text-[11px] text-slate-400 text-center py-6">No tasks</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
              <h4 className="text-sm font-black">Add Weekly Deliverable</h4>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Week</label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={newTaskWeek}
                  onChange={(e) => setNewTaskWeek(parseInt(e.target.value, 10) || 1)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deliverable / Task Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  placeholder="e.g. Storyboard approval & shoot day 1"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Assigned PIC</label>
                <input
                  type="text"
                  value={newTaskAssigned}
                  onChange={(e) => setNewTaskAssigned(e.target.value)}
                  placeholder="e.g. Creative Lead / Tech PIC"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
                >
                  {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-amber-600 px-5 py-4 text-white">
              <h4 className="text-sm font-black">Reschedule Deliverable</h4>
              <button
                onClick={() => setRescheduleTask(null)}
                className="text-amber-100 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReschedule} className="p-5 space-y-3.5">
              <p className="text-xs font-bold text-slate-800">{rescheduleTask.taskName}</p>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New Target Week</label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={targetWeek}
                  onChange={(e) => setTargetWeek(parseInt(e.target.value, 10) || 1)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quick Preset</label>
                <div className="flex flex-wrap gap-1.5">
                  {DIGITAL_DELAY_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setDelayReason(preset)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 border border-slate-200 text-[10px] font-medium text-slate-700 cursor-pointer text-left"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Delay Justification <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={delayReason}
                  onChange={(e) => setDelayReason(e.target.value)}
                  placeholder="Explain why this task moved..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTask(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                >
                  {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
