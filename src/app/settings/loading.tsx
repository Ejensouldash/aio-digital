export default function SettingsLoading() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-pulse">
      <div className="bg-white border border-slate-200 rounded-2xl h-24" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl h-56" />
        <div className="bg-white border border-slate-200 rounded-2xl h-56" />
      </div>
    </div>
  )
}
