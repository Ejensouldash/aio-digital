export default function ProjectsLoading() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16 animate-pulse">
      <div className="bg-slate-200 rounded-2xl h-36" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl h-28" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-2xl h-48" />
        ))}
      </div>
    </div>
  )
}
