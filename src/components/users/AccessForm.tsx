"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import {
  Save,
  Loader2,
  Search,
  CheckCircle2,
  RotateCcw,
  SearchX,
  ChevronDown,
} from "lucide-react"
import { updateUserModules } from "@/app/actions/user"
import { MODULE_CATEGORIES, ALL_GRANULAR_MODULE_IDS } from "@/lib/modules-catalog"
import { expandUserModules } from "@/lib/access-client"

export function AccessForm({
  userId,
  initialModules,
}: {
  userId: string
  initialModules: string[]
}) {
  const router = useRouter()
  const [selectedModules, setSelectedModules] = useState<string[]>(() =>
    Array.from(expandUserModules(initialModules)).filter((m) =>
      ALL_GRANULAR_MODULE_IDS.includes(m)
    )
  )
  const [search, setSearch] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("ALL")
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(MODULE_CATEGORIES.map((c) => [c.id, true]))
  )
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const toggleModule = (id: string) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    )
  }

  const toggleCategoryAll = (ids: string[]) => {
    const allSelected = ids.every((id) => selectedModules.includes(id))
    if (allSelected) {
      setSelectedModules((prev) => prev.filter((m) => !ids.includes(m)))
    } else {
      setSelectedModules((prev) => Array.from(new Set([...prev, ...ids])))
    }
  }

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase()
    return MODULE_CATEGORIES.filter(
      (c) => selectedCategory === "ALL" || c.id === selectedCategory
    )
      .map((c) => ({
        ...c,
        modules: q
          ? c.modules.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.description.toLowerCase().includes(q) ||
                m.id.toLowerCase().includes(q)
            )
          : c.modules,
      }))
      .filter((c) => c.modules.length > 0)
  }, [search, selectedCategory])

  const allExpanded = MODULE_CATEGORIES.every((c) => expanded[c.id])
  const toggleExpandAll = () => {
    const next = !allExpanded
    setExpanded(Object.fromEntries(MODULE_CATEGORIES.map((c) => [c.id, next])))
  }

  const handleSelectAllGlobal = () => {
    if (selectedModules.length === ALL_GRANULAR_MODULE_IDS.length) {
      setSelectedModules([])
    } else {
      setSelectedModules(ALL_GRANULAR_MODULE_IDS)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setMsg(null)
    const res = await updateUserModules(userId, selectedModules)
    setSaving(false)
    if (res.success) {
      setMsg({ type: "success", text: "Module permissions updated successfully!" })
      router.refresh()
    } else {
      setMsg({ type: "error", text: res.error || "Failed to save permissions." })
    }
  }

  const grantedCount = selectedModules.length
  const totalCount = ALL_GRANULAR_MODULE_IDS.length
  const percent = totalCount > 0 ? Math.round((grantedCount / totalCount) * 100) : 0

  return (
    <div className="space-y-4">
      {/* Control Toolbar matching All in One System */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-[160px]">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span>Granted Modules</span>
            <span className="font-mono text-slate-900">
              {grantedCount} / {totalCount}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              animate={{ width: `${percent}%` }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="h-full bg-emerald-600 rounded-full"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
          >
            <option value="ALL">All Categories ({MODULE_CATEGORIES.length})</option>
            {MODULE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.modules.length})
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:flex-initial sm:w-56">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search modules..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="button"
            onClick={toggleExpandAll}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>

          <button
            type="button"
            onClick={handleSelectAllGlobal}
            className="px-3 py-2 rounded-xl text-xs font-black text-blue-600 hover:bg-blue-50 cursor-pointer"
          >
            {grantedCount === totalCount ? "CLEAR ALL" : "SELECT ALL"}
          </button>
        </div>
      </div>

      {msg && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
            msg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msg.text}
        </motion.div>
      )}

      {/* Categories Accordion */}
      <div className="space-y-3">
        {filteredCategories.map((cat) => {
          const catIds = cat.modules.map((m) => m.id)
          const activeInCat = catIds.filter((id) => selectedModules.includes(id)).length
          const isAllCat = activeInCat === catIds.length
          const isOpen = expanded[cat.id] ?? true

          return (
            <div
              key={cat.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
            >
              <div className="px-5 py-3.5 flex items-center justify-between bg-white hover:bg-slate-50/70 transition">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !isOpen }))}
                  className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                >
                  <div className={`p-2 rounded-xl border ${cat.iconClass}`}>
                    <cat.icon className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-black text-slate-900">{cat.name}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      activeInCat > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {activeInCat}/{catIds.length} active
                  </span>
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCategoryAll(catIds)}
                    className="text-[11px] font-black text-slate-500 hover:text-blue-600 cursor-pointer"
                  >
                    {isAllCat ? "CLEAR" : "SELECT ALL"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpanded((prev) => ({ ...prev, [cat.id]: !isOpen }))}
                    className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
                  >
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </motion.div>
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="divide-y divide-slate-100 border-t border-slate-100">
                      {cat.modules.map((mod) => {
                        const enabled = selectedModules.includes(mod.id)
                        return (
                          <div
                            key={mod.id}
                            onClick={() => toggleModule(mod.id)}
                            className={`px-5 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                              enabled ? "bg-emerald-50/40" : "bg-white hover:bg-slate-50/80"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`p-2 rounded-xl border shrink-0 ${
                                  enabled
                                    ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                    : "bg-slate-50 text-slate-400 border-slate-200"
                                }`}
                              >
                                <mod.icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-slate-900">
                                  {mod.name}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {mod.description}
                                </p>
                              </div>
                            </div>

                            {/* Animated Toggle Switch */}
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleModule(mod.id)
                              }}
                              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                                enabled ? "bg-emerald-600" : "bg-slate-200"
                              }`}
                            >
                              <motion.span
                                layout
                                transition={{ type: "spring", stiffness: 500, damping: 32 }}
                                className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm ${
                                  enabled ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}

        {filteredCategories.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <SearchX className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">No modules match &ldquo;{search}&rdquo;</p>
          </div>
        )}
      </div>

      {/* Save Action Footer */}
      <div className="sticky bottom-4 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-lg flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            setSelectedModules(
              Array.from(expandUserModules(initialModules)).filter((m) =>
                ALL_GRANULAR_MODULE_IDS.includes(m)
              )
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Changes
        </button>

        <motion.button
          type="button"
          onClick={handleSave}
          disabled={saving}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-black shadow-sm transition cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Access Permissions ({grantedCount}/{totalCount})
        </motion.button>
      </div>
    </div>
  )
}
