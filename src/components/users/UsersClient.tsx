"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Users,
  UserPlus,
  Search,
  KeyRound,
  Pencil,
  Trash2,
  ShieldAlert,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { PageEntrance } from "@/components/ui/MotionPrimitives"
import {
  createUserAction,
  updateUserDetailsAction,
  deleteUserAction,
} from "@/app/actions/user"
import { formatMalaysiaDate } from "@/lib/dateTime"
import type { Role } from "@prisma/client"

export interface UserDirectoryRow {
  id: string
  name: string
  email: string
  role: Role
  department: string | null
  createdAt: string
}

const DEFAULT_STAFF_MODULES = [
  "DASHBOARD_VIEW",
  "DASHBOARD_FOLLOWUPS",
  "PROJECTS_CATALOG",
  "PROJECTS_TIMELINE",
  "SALES_OVERVIEW",
  "SALES_CUSTOMERS",
  "SALES_ORDERS",
]

export function UsersClient({
  users,
  currentUserId,
}: {
  users: UserDirectoryRow[]
  currentUserId?: string
}) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editingUser, setEditingUser] = useState<UserDirectoryRow | null>(null)
  const [editPassword, setEditPassword] = useState("")
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )

  // Add form state
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<Role>("STAFF")
  const [department, setDepartment] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return users
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.department && u.department.toLowerCase().includes(q))
    )
  }, [users, query])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    const res = await createUserAction({
      name,
      email,
      password,
      role,
      department,
      modules: DEFAULT_STAFF_MODULES,
    })
    setBusy(false)
    if (!res.success) {
      setError(res.error || "Failed to create user.")
      return
    }
    setShowAdd(false)
    setName("")
    setEmail("")
    setPassword("")
    setDepartment("")
    setActionMsg({ type: "success", text: `User "${name.trim()}" created successfully.` })
    router.refresh()
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingUser) return
    setBusy(true)
    setError("")
    const res = await updateUserDetailsAction(editingUser.id, {
      name: editingUser.name,
      email: editingUser.email,
      role: editingUser.role,
      department: editingUser.department || undefined,
      newPassword: editPassword || undefined,
    })
    setBusy(false)
    if (!res.success) {
      setError(res.error || "Failed to update user.")
      return
    }
    const savedName = editingUser.name
    setEditingUser(null)
    setEditPassword("")
    setActionMsg({ type: "success", text: `Updated "${savedName}" successfully.` })
    router.refresh()
  }

  const handleDeleteUser = async (user: UserDirectoryRow) => {
    if (user.id === currentUserId) {
      setActionMsg({ type: "error", text: "You cannot delete your own active account." })
      return
    }
    if (!confirm(`Delete user "${user.name}" (${user.role})? Historical sales & project records will be preserved.`)) {
      return
    }
    setDeletingId(user.id)
    setActionMsg(null)
    const res = await deleteUserAction(user.id)
    setDeletingId(null)
    if (!res.success) {
      setActionMsg({ type: "error", text: res.error || "Failed to delete user." })
      return
    }
    setActionMsg({ type: "success", text: `User "${user.name}" deleted successfully.` })
    router.refresh()
  }

  return (
    <PageEntrance className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header matching All in One System */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">User Management</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage system access, roles, and department assignments.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => {
              setError("")
              setShowAdd(true)
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition active:scale-95 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" /> Add New User
          </button>
        </div>
      </div>

      {/* Action Feedback Banner */}
      {actionMsg && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-bold ${
            actionMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {actionMsg.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {actionMsg.text}
          </span>
          <button
            type="button"
            onClick={() => setActionMsg(null)}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Directory Table (No inline modules column; dedicated Access button per row) */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden">
        <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-base">Directory</h3>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {filtered.length} {filtered.length === 1 ? "User" : "Users"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {"Click "}
                <strong className="font-bold text-slate-700">Access</strong>
                {" on any user to configure granular page & tab permissions."}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-6 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-6 py-3 text-left text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Joined Date
                </th>
                <th className="px-6 py-3 text-right text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-blue-100 to-indigo-100 text-blue-700 flex items-center justify-center text-sm font-black mr-3 border border-blue-200">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{user.name}</div>
                        <div className="text-xs text-slate-500">{user.email}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        user.role === "SUPERADMIN"
                          ? "bg-purple-50 text-purple-800 border-purple-200"
                          : user.role === "SUPERVISOR"
                            ? "bg-blue-50 text-blue-800 border-blue-200"
                            : "bg-slate-100 text-slate-800 border-slate-200"
                      }`}
                    >
                      {user.role === "SUPERADMIN" && <ShieldAlert className="h-3 w-3 mr-1" />}
                      {user.role}
                    </span>
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap text-xs font-semibold text-slate-700">
                    {user.department || <span className="text-slate-400 italic">Not assigned</span>}
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                    {formatMalaysiaDate(user.createdAt, "short")}
                  </td>

                  <td className="px-6 py-4 whitespace-nowrap text-right text-xs font-medium">
                    <div className="flex justify-end items-center gap-2">
                      <Link
                        href={`/users/${user.id}/access`}
                        className="inline-flex items-center bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-emerald-200 transition active:scale-95"
                      >
                        <KeyRound className="w-3.5 h-3.5 mr-1" /> Access
                      </Link>
                      <button
                        onClick={() => {
                          setError("")
                          setEditPassword("")
                          setEditingUser(user)
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                        title="Edit User"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === user.id || user.id === currentUserId}
                        onClick={() => handleDeleteUser(user)}
                        className={`p-1.5 rounded-lg transition ${
                          user.id === currentUserId
                            ? "text-slate-300 cursor-not-allowed"
                            : "text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        }`}
                        title={
                          user.id === currentUserId
                            ? "You cannot delete your own active account"
                            : "Delete User"
                        }
                      >
                        {deletingId === user.id ? (
                          <Loader2 className="h-4 w-4 animate-spin text-rose-600" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-12 text-center text-sm text-slate-500">No users found.</div>
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 bo2-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
                <h3 className="text-sm font-black">Add New User</h3>
                <button onClick={() => setShowAdd(false)} className="cursor-pointer">
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-5 space-y-3.5">
                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                    {error}
                  </div>
                )}
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="SUPERVISOR">SUPERVISOR</option>
                    <option value="SUPERADMIN">SUPERADMIN</option>
                  </select>
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Department"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  After creating, click <strong>Access</strong> on the user row to customize granular module &amp; tab permissions.
                </p>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAdd(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer active:scale-95"
                  >
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Create User
                  </button>
                </div>
              </form>
            </div>
          </div>
      )}

      {/* Edit User Details Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 bo2-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between bg-slate-900 px-5 py-4 text-white">
                <h3 className="text-sm font-black">Edit User: {editingUser.name}</h3>
                <button onClick={() => setEditingUser(null)} className="cursor-pointer">
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleSaveEdit} className="p-5 space-y-3.5">
                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                    {error}
                  </div>
                )}
                <input
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  placeholder="Email"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={editingUser.role}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, role: e.target.value as Role })
                    }
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="SUPERVISOR">SUPERVISOR</option>
                    <option value="SUPERADMIN">SUPERADMIN</option>
                  </select>
                  <input
                    value={editingUser.department || ""}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, department: e.target.value })
                    }
                    placeholder="Department"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Reset Password (leave blank to keep current)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer active:scale-95"
                  >
                    {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Save Details
                  </button>
                </div>
              </form>
            </div>
          </div>
      )}
    </PageEntrance>
  )
}
