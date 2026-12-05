"use client"

import { useState } from "react"
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  Gavel,
  Home,
  Settings,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { CivizerLogo } from "./brand"

export type NavKey = "inicio" | "actas" | "expedientes" | "entradas" | "administracion"

const TRIBUNAL_ITEMS: { key: NavKey; label: string; icon: LucideIcon }[] = [
  { key: "actas", label: "Actas de Constatación", icon: FileText },
  { key: "expedientes", label: "Expedientes", icon: FolderOpen },
  { key: "entradas", label: "Entradas / Actualizaciones", icon: Activity },
]

type SidebarProps = {
  active: NavKey
  collapsed: boolean
  onToggleCollapsed: () => void
  onNavigate: (key: NavKey) => void
  className?: string
}

export function Sidebar({ active, collapsed, onToggleCollapsed, onNavigate, className }: SidebarProps) {
  const [tribunalOpen, setTribunalOpen] = useState(true)
  const tribunalActive = active === "actas" || active === "expedientes" || active === "entradas"

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-zinc-800 bg-[#121215] transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-64",
        className,
      )}
    >
      <div className={cn("flex h-16 items-center border-b border-zinc-800", collapsed ? "justify-center" : "px-5")}>
        <CivizerLogo collapsed={collapsed} />
      </div>

      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-1">
          {/* 1. Inicio */}
          <li>
            <button
              type="button"
              onClick={() => onNavigate("inicio")}
              title={collapsed ? "Inicio" : undefined}
              aria-current={active === "inicio" ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800/70 hover:text-white",
                collapsed && "justify-center px-0",
                active === "inicio" && "border-l-2 border-rose-600 bg-[#4c0519] text-white",
              )}
            >
              <Home className={cn("size-5 shrink-0", active === "inicio" && "text-rose-300")} aria-hidden="true" />
              {!collapsed && <span>Inicio</span>}
            </button>
          </li>

          {/* 2. Grupo Tribunal de faltas (estilo EJEMPLO_MENU1) */}
          <li className="mt-1">
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  onNavigate("expedientes")
                } else {
                  setTribunalOpen((v) => !v)
                }
              }}
              title={collapsed ? "Tribunal de faltas" : undefined}
              aria-expanded={!collapsed ? tribunalOpen : undefined}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors hover:bg-zinc-800/70 hover:text-white",
                collapsed && "justify-center px-0",
                tribunalActive ? "text-white" : "text-zinc-300",
              )}
            >
              <span className="flex items-center gap-3">
                <Gavel className={cn("size-5 shrink-0", tribunalActive && "text-rose-300")} aria-hidden="true" />
                {!collapsed && <span>Tribunal de faltas</span>}
              </span>
              {!collapsed && (
                <ChevronDown
                  className={cn("size-4 text-zinc-500 transition-transform", !tribunalOpen && "-rotate-90")}
                  aria-hidden="true"
                />
              )}
            </button>

            {!collapsed && tribunalOpen && (
              <ul className="ml-5 mt-1 flex flex-col gap-0.5 border-l border-zinc-800 pl-3">
                {TRIBUNAL_ITEMS.map(({ key, label, icon: Icon }) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => onNavigate(key)}
                      aria-current={active === key ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-zinc-800/70 hover:text-white",
                        active === key
                          ? "border-l-2 border-rose-600 bg-[#4c0519] font-medium text-white"
                          : "text-zinc-400",
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0", active === key && "text-rose-300")} aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {collapsed && (
              <ul className="mt-1 flex flex-col gap-1">
                {TRIBUNAL_ITEMS.map(({ key, label, icon: Icon }) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => onNavigate(key)}
                      title={label}
                      aria-current={active === key ? "page" : undefined}
                      className={cn(
                        "flex w-full items-center justify-center rounded-lg py-2 text-zinc-400 transition-colors hover:bg-zinc-800/70 hover:text-white",
                        active === key && "bg-[#4c0519] text-white",
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0", active === key && "text-rose-300")} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>

          {/* 3. Administración (acento bordo estilo EJEMPLO_MENU1) */}
          <li className="mt-1">
            <button
              type="button"
              onClick={() => onNavigate("administracion")}
              title={collapsed ? "Administración" : undefined}
              aria-current={active === "administracion" ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800/70 hover:text-white",
                collapsed && "justify-center px-0",
                active === "administracion" && "border-l-2 border-rose-600 bg-[#4c0519] text-white",
              )}
            >
              <Settings className={cn("size-5 shrink-0", active === "administracion" && "text-rose-300")} aria-hidden="true" />
              {!collapsed && <span>Administración</span>}
            </button>
          </li>
        </ul>
      </nav>

      <div className="border-t border-zinc-800 p-3">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          {!collapsed && <span>Colapsar</span>}
        </button>
      </div>
    </aside>
  )
}
