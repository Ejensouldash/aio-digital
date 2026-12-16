import { Loader2 } from "lucide-react"

export default function HeatmapLoading() {
  return (
    <div className="-m-4 md:-m-6 h-[calc(100vh-4rem)] flex flex-col items-center justify-center bg-slate-100 text-slate-500 gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-cyan-600" />
      <p className="text-xs font-bold tracking-wide">
        Loading Client Health Interactive Heatmap...
      </p>
    </div>
  )
}
