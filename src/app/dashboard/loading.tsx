export default function DashboardLoading() {
  return (
    <div className="space-y-6 max-w-[1550px] mx-auto pb-12 animate-pulse">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 h-24" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 h-32" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl h-80" />
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl h-80" />
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl h-64" />
    </div>
  )
}
