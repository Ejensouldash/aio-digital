"use client"

import type { HTMLAttributes } from "react"

export function PageEntrance({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={`bo2-fade-in ${className}`}>{children}</div>
}

export function StaggerContainer({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
  staggerDelay?: number
}) {
  return <div className={className}>{children}</div>
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
}) {
  return <div className={className}>{children}</div>
}

export function MorphPill({
  className = "bg-slate-900",
}: {
  layoutId?: string
  className?: string
}) {
  return (
    <span
      className={`absolute inset-0 rounded-xl -z-0 transition-opacity duration-150 ${className}`}
    />
  )
}

export function InteractiveCard({
  children,
  className = "",
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.99] ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
