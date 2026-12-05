"use client"

import { Bell, ChevronDown, LogOut, Menu, Settings, User } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"

export const ROLES = ["Secretaria del Juzgado", "Juez de Faltas", "Administrador"] as const
export type DemoRole = (typeof ROLES)[number]

export function Topbar({ onOpenMobileNav, role, onRoleChange }: { onOpenMobileNav: () => void; role: DemoRole; onRoleChange: (role: DemoRole) => void }) {

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#7f1d1d] via-[#881337] to-[#4c0519] px-3 shadow-lg shadow-black/30 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Abrir menú"
          className="rounded-md p-2 text-white/90 hover:bg-white/10 md:hidden"
        >
          <Menu className="size-5" />
        </button>
        <p className="hidden truncate text-sm font-semibold uppercase tracking-wide text-white/90 sm:block">COMUNA DE VILLA DEL PRADO</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          aria-label="Notificaciones"
          onClick={() => toast.info("3 expedientes con plazos que vencen esta semana")}
          className="relative rounded-full p-2 text-white/90 hover:bg-white/10"
        >
          <Bell className="size-5" />
          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-amber-400" aria-hidden="true" />
        </button>

        <label className="sr-only" htmlFor="demo-role">Rol de demostración</label>
        <Select value={role} onValueChange={(value) => value && onRoleChange(value as DemoRole)}>
          <SelectTrigger id="demo-role" aria-label="Rol de demostración" className="h-9 w-[140px] border-white/20 bg-black/10 text-xs text-white sm:w-[220px] sm:text-sm [&_svg]:text-white/70">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>{ROLES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup>
          </SelectContent>
        </Select>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full py-1 pl-1 sm:gap-3 sm:pl-3 sm:pr-1 text-left outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/40">
            <span className="hidden flex-col items-end leading-tight sm:flex">
              <span className="text-sm font-semibold text-white">Eze Cardozo</span>
              <span className="hidden text-xs text-white/75 xl:block">ezequielcardozo356@gmail.com</span>
            </span>
            <Avatar className="size-9 border border-white/20">
              <AvatarFallback className="bg-[#9f1239] text-sm font-semibold text-white">EC</AvatarFallback>
            </Avatar>
            <ChevronDown className="hidden size-4 text-white/80 sm:block" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Eze Cardozo · {role}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => toast.info("Perfil de demostración")}><User /> Mi perfil</DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast.info("Preferencias de demostración")}><Settings /> Preferencias</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => toast("Sesión cerrada (demo)")}><LogOut /> Cerrar sesión</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
