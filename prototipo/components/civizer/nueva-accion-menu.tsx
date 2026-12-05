"use client"

import { ChevronDown, FilePlus2, Gavel, Mail, MessageSquareText, Plus, Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { ActionKey } from "./action-dialogs"

const ITEMS: { key: ActionKey; label: string; icon: typeof Plus }[] = [
  { key: "entrada", label: "Nueva entrada", icon: FilePlus2 },
  { key: "descargo", label: "Descargo", icon: MessageSquareText },
  { key: "recurso", label: "Recurso", icon: Scale },
  { key: "notificar", label: "Notificar", icon: Mail },
  { key: "sentencia", label: "Sentencia", icon: Gavel },
]

export function NuevaAccionMenu({ onSelect, archivado }: { onSelect: (key: ActionKey) => void; archivado: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            size="lg"
            disabled={archivado}
            className="h-11 w-full bg-blue-600 px-5 text-base font-semibold text-white shadow-lg shadow-blue-900/30 hover:bg-blue-700"
          />
        }
      >
        <Plus className="size-5" /> Nueva Entrada <ChevronDown className="ml-auto size-4 opacity-80" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Agregar entrada documental</DropdownMenuLabel>
          {ITEMS.map(({ key, label, icon: Icon }) => (
            <DropdownMenuItem key={key} disabled={archivado} onClick={() => onSelect(key)} className="py-2">
              <Icon />
              <span>{label}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
