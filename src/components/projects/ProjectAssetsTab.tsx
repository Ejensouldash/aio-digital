"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import {
  Upload,
  Trash2,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  X,
} from "lucide-react"
import { uploadProjectAsset, deleteProjectAsset } from "@/app/actions/projects"
import { formatMalaysiaDate } from "@/lib/dateTime"

const ASSET_CATEGORIES = [
  { value: "BRIEF", label: "Creative Brief" },
  { value: "MOCKUP", label: "Visual / Ad Mockup" },
  { value: "SITE_SPEC", label: "LED Site Spec / Layout" },
  { value: "WIREFRAME", label: "System Wireframe / Architecture" },
  { value: "MEDIA", label: "Video / Media Asset" },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ProjectAssetsTab({ projectId, assets = [] }: { projectId: string; assets: any[] }) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState("")
  const [assetCategory, setAssetCategory] = useState("BRIEF")
  const [externalUrl, setExternalUrl] = useState("")
  const [notes, setNotes] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  )
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [previewAsset, setPreviewAsset] = useState<any | null>(null)

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile && !externalUrl.trim()) {
      setStatusMsg({ type: "error", text: "Select a file or paste an external asset URL." })
      return
    }

    setIsUploading(true)
    setStatusMsg(null)
    const fd = new FormData()
    fd.append("title", title.trim() || selectedFile?.name || "Asset")
    fd.append("assetCategory", assetCategory)
    fd.append("notes", notes)
    fd.append("externalUrl", externalUrl.trim())
    if (selectedFile) fd.append("file", selectedFile)

    const res = await uploadProjectAsset(projectId, fd)
    setIsUploading(false)

    if (res.success) {
      setTitle("")
      setExternalUrl("")
      setNotes("")
      setSelectedFile(null)
      if (fileRef.current) fileRef.current.value = ""
      setStatusMsg({ type: "success", text: "Asset added successfully." })
      router.refresh()
    } else {
      setStatusMsg({ type: "error", text: res.error || "Upload failed." })
    }
  }

  const handleDelete = async (assetId: string) => {
    await deleteProjectAsset(assetId, projectId)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
      >
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Upload className="h-4 w-4 text-teal-600" />
            Upload Brief, Mockup, LED Spec or Wireframe
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Attach PDF briefs, mockup images (PNG/JPG), LED screen dimensions, or paste a Google Drive / Figma link.
          </p>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-semibold border ${
              statusMsg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Asset title (e.g. Pavilion LED 16:9 Mockup v2)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <select
            value={assetCategory}
            onChange={(e) => setAssetCategory(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold"
          >
            {ASSET_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="Or paste Drive / Figma / Frame.io URL..."
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*,.pdf,.mp4,.mov,.doc,.docx"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 file:font-bold"
          />
          <button
            type="submit"
            disabled={isUploading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Save Asset
          </button>
        </div>
      </form>

      {/* Gallery */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((asset) => (
          <div
            key={asset.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                  {ASSET_CATEGORIES.find((c) => c.value === asset.assetCategory)?.label ||
                    asset.assetCategory}
                </span>
                <span className="text-[10px] text-slate-400">
                  {formatMalaysiaDate(asset.createdAt, "medium")}
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                  {asset.fileType === "IMAGE" ? (
                    <ImageIcon className="h-4 w-4" />
                  ) : asset.fileType === "LINK" ? (
                    <Link2 className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{asset.title}</p>
                  <p className="text-[11px] text-slate-500">By {asset.uploadedBy || "Team"}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              {asset.fileUrl.startsWith("http") ? (
                <a
                  href={asset.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" /> Open Link
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setPreviewAsset(asset)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 hover:underline cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDelete(asset.id)}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {assets.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-500">
          No creative briefs, mockups, or technical specs uploaded yet.
        </div>
      )}

      {previewAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200">
              <p className="text-sm font-black text-slate-900">{previewAsset.title}</p>
              <button onClick={() => setPreviewAsset(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-50">
              {previewAsset.fileType === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewAsset.fileUrl}
                  alt={previewAsset.title}
                  className="max-h-[70vh] rounded-lg object-contain"
                />
              ) : (
                <iframe src={previewAsset.fileUrl} className="w-full h-[65vh] rounded-lg border" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
