export default function SalesLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-slate-200 rounded-2xl h-32" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl h-28" />
        ))}
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl h-64" />
    </div>
  )
}
