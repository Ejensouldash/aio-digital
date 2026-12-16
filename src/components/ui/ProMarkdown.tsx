"use client"

import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

/**
 * Renders GFM Markdown (headings, structured tables, callouts, numbered lists,
 * diamond bullets, and bold highlights) in a clean ChatGPT/Gemini-style document layout,
 * with tuned typography for both interactive screen and A4 print dossier views.
 */
export function ProMarkdown({
  children,
  className = "",
  variant = "screen",
}: {
  children: string
  className?: string
  variant?: "screen" | "print"
}) {
  const isPrint = variant === "print"

  return (
    <div
      className={`text-slate-700 leading-relaxed ${
        isPrint ? "space-y-2 text-[11px]" : "space-y-3"
      } ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children: c }) => (
            <h1
              className={`font-black text-slate-950 tracking-tight border-b border-slate-200 break-after-avoid ${
                isPrint ? "text-sm pb-1.5 mt-2 mb-2" : "text-xl pb-2 mt-2 mb-3"
              }`}
            >
              {c}
            </h1>
          ),
          h2: ({ children: c }) => (
            <h2
              className={`font-black text-slate-900 tracking-tight flex items-center gap-2 break-after-avoid ${
                isPrint ? "text-xs mt-3.5 mb-1.5" : "text-base mt-6 mb-2"
              }`}
            >
              <span className="h-3.5 w-1 rounded-full bg-indigo-600 inline-block shrink-0" />
              <span>{c}</span>
            </h2>
          ),
          h3: ({ children: c }) => (
            <h3
              className={`font-black text-slate-900 tracking-tight flex items-center gap-2 break-after-avoid ${
                isPrint ? "text-[11px] uppercase tracking-wide mt-3 mb-1.5" : "text-sm mt-5 mb-2"
              }`}
            >
              <span className="h-3 w-1 rounded-full bg-slate-900 inline-block shrink-0" />
              <span>{c}</span>
            </h3>
          ),
          p: ({ children: c }) => (
            <p
              className={`text-slate-700 leading-relaxed last:mb-0 ${
                isPrint ? "text-[11px] mb-1.5" : "text-xs sm:text-sm mb-2.5"
              }`}
            >
              {c}
            </p>
          ),
          strong: ({ children: c }) => (
            <strong className="font-bold text-slate-900">{c}</strong>
          ),
          em: ({ children: c }) => <em className="italic text-slate-600">{c}</em>,
          hr: () => (
            <hr className={isPrint ? "my-3 border-slate-200" : "my-5 border-slate-200"} />
          ),
          blockquote: ({ children: c }) => (
            <blockquote
              className={`rounded-r-lg border-l-4 border-slate-900 bg-slate-50 text-slate-800 print-avoid-break ${
                isPrint ? "my-2 px-3 py-2 text-[11px]" : "my-3 px-4 py-3 text-xs sm:text-sm"
              }`}
            >
              {c}
            </blockquote>
          ),
          ul: ({ children: c }) => (
            <ul className={isPrint ? "my-1.5 space-y-1" : "my-2.5 space-y-1.5"}>{c}</ul>
          ),
          li: ({ children: c }) => (
            <li
              className={`flex items-start gap-2 text-slate-700 leading-relaxed ${
                isPrint ? "text-[11px]" : "text-xs sm:text-sm"
              }`}
            >
              <span
                className={`shrink-0 rotate-45 rounded-[1px] bg-indigo-600 ${
                  isPrint ? "mt-1.5 h-1 w-1" : "mt-2 h-1.5 w-1.5"
                }`}
              />
              <div className="min-w-0 flex-1">{c}</div>
            </li>
          ),
          ol: ({ children: c }) => (
            <ol
              className={`list-decimal pl-5 marker:font-bold marker:text-slate-900 text-slate-700 ${
                isPrint ? "my-1.5 space-y-1 text-[11px]" : "my-2.5 space-y-2 text-xs sm:text-sm"
              }`}
            >
              {c}
            </ol>
          ),
          table: ({ children: c }) => (
            <div
              className={`overflow-x-auto print:overflow-visible border border-slate-300 print-avoid-break ${
                isPrint ? "my-2.5 rounded-lg" : "my-4 rounded-xl shadow-2xs"
              }`}
            >
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                {c}
              </table>
            </div>
          ),
          thead: ({ children: c }) => (
            <thead className="bg-slate-900 text-white">{c}</thead>
          ),
          th: ({ children: c }) => (
            <th
              className={`font-bold uppercase tracking-wider whitespace-nowrap ${
                isPrint ? "px-3 py-1.5 text-[9px]" : "px-4 py-2.5 text-[11px]"
              }`}
            >
              {c}
            </th>
          ),
          tbody: ({ children: c }) => (
            <tbody className="divide-y divide-slate-200 bg-white">{c}</tbody>
          ),
          tr: ({ children: c }) => (
            <tr className="even:bg-slate-50/70 hover:bg-indigo-50/40 transition-colors">
              {c}
            </tr>
          ),
          td: ({ children: c }) => (
            <td
              className={`text-slate-700 align-top ${
                isPrint ? "px-3 py-1.5 text-[10px]" : "px-4 py-2.5 text-xs"
              }`}
            >
              {c}
            </td>
          ),
          code: ({ children: c }) => (
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
              {c}
            </code>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
