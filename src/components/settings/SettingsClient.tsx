"use client"

import { useState } from "react"
import { KeyRound, CheckCircle2, Server } from "lucide-react"
import { changeOwnPasswordAction } from "@/app/actions/settings"

export function SettingsClient({
  user,
  integrations,
}: {
  user: { name: string | null; email: string | null; role: string; department: string | null }
  integrations: { geminiConfigured: boolean; r2Configured: boolean }
}) {
  const [currentPw, setCurrentPw] = useState("")
  const [newPw, setNewPw] = useState("")
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    const res = await changeOwnPasswordAction(currentPw, newPw)
    setSaving(false)
    if (res.success) {
      setCurrentPw("")
      setNewPw("")
      setMsg({ type: "success", text: "Password updated successfully." })
    } else {
      setMsg({ type: "error", text: res.error || "Failed to update password." })
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <h1 className="text-2xl font-black text-slate-900">Account &amp; System Settings</h1>
        <p className="text-xs text-slate-500 mt-1">
          Signed in as <strong>{user.name}</strong> ({user.email}) · Role:{" "}
          <span className="font-mono font-bold text-cyan-700">{user.role}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-cyan-600" /> Change Password
          </h2>
          {msg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border ${
                msg.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-700"
              }`}
            >
              {msg.text}
            </div>
          )}
          <input
            type="password"
            required
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="Current Password"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New Password (min 6 characters)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
          >
            {saving ? "Updating..." : "Update Password"}
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Server className="h-4 w-4 text-indigo-600" /> Environment Integrations
          </h2>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-700">Gemini AI (PO Intake &amp; Reports)</span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  integrations.geminiConfigured ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {integrations.geminiConfigured ? "Configured" : "Not Set (.env)"}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-700">Cloudflare R2 Storage</span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  integrations.r2Configured ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {integrations.r2Configured ? "Configured" : "Local Dev Fallback (<2MB)"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
