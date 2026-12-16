export const MALAYSIA_TIMEZONE = "Asia/Kuala_Lumpur"

function toDateObject(date: Date | string | number | null | undefined): Date | null {
  if (!date) return null
  const d = typeof date === "string" || typeof date === "number" ? new Date(date) : date
  return isNaN(d.getTime()) ? null : d
}

export function formatMalaysiaDateTime(
  date: Date | string | number | null | undefined,
  includeSeconds: boolean = false
): string {
  const d = toDateObject(date)
  if (!d) return "-"

  return d.toLocaleString("en-GB", {
    timeZone: MALAYSIA_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: includeSeconds ? "2-digit" : undefined,
    hour12: false,
  })
}

export function formatMalaysiaDate(
  date: Date | string | number | null | undefined,
  style: "short" | "medium" = "short"
): string {
  const d = toDateObject(date)
  if (!d) return "-"

  return d.toLocaleDateString("en-GB", {
    timeZone: MALAYSIA_TIMEZONE,
    day: "2-digit",
    month: style === "medium" ? "short" : "2-digit",
    year: "numeric",
  })
}

export function formatCurrencyMYR(amount: number | string | null | undefined): string {
  const num = Number(amount || 0)
  return `RM ${num.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function getServerNowMs(): number {
  return Date.now()
}
