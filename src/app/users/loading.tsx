export default function UsersLoading() {
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-10 w-64 bg-slate-200 rounded-xl" />
        <div className="h-10 w-44 bg-slate-200 rounded-xl" />
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl h-96" />
    </div>
  )
}
