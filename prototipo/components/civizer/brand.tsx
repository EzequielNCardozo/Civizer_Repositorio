import { cn } from "@/lib/utils"
import { ESTADO_DOT, ESTADO_STYLES, type Estado } from "@/lib/expedientes"

export function CivizerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("size-9 shrink-0", className)}>
      <path d="M4 6 L22 2 L18 20 Z" fill="#9f1239" />
      <path d="M22 2 L36 14 L18 20 Z" fill="#e11d48" />
      <path d="M4 6 L18 20 L6 32 Z" fill="#be123c" />
      <path d="M18 20 L36 14 L30 34 Z" fill="#881337" />
      <path d="M6 32 L18 20 L30 34 L16 38 Z" fill="#f43f5e" opacity="0.85" />
    </svg>
  )
}

export function CivizerLogo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <CivizerMark />
      {!collapsed && (
        <span className="text-2xl font-semibold tracking-[0.18em] text-rose-600">
          CIVIZER
        </span>
      )}
    </div>
  )
}

export function EstadoBadge({ estado, className }: { estado: Estado; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        ESTADO_STYLES[estado],
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", ESTADO_DOT[estado])} aria-hidden="true" />
      {estado}
    </span>
  )
}
