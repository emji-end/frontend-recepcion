"use client";

import { Pencil, Trash2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/components/ui/utils";
import {
  desglosarItem,
  ETIQUETA_ITEM,
  formatearBs,
  type ItemServicio,
} from "@/core/domain/orden";
import { CotizadorEdicionItem } from "@/modules/diagnostico/components/cotizador-edicion-item";
import {
  ESTILO_TIPO,
  type DesgloseItem,
  type EdicionItem,
} from "@/modules/diagnostico/utils/cotizador";

interface CotizadorItemRowProps {
  item: ItemServicio;
  enEdicion: boolean;
  edicion: EdicionItem | null;
  previewEdicion: DesgloseItem | null;
  onCambiarEdicion: (actualizador: (previo: EdicionItem | null) => EdicionItem | null) => void;
  onAbrirEdicion: (item: ItemServicio) => void;
  onCerrarEdicion: () => void;
  onAplicarEdicion: () => void;
  onAlternarAprobado: (id: string) => void;
  onEliminar: (id: string) => void;
}

export function CotizadorItemRow({
  item,
  enEdicion,
  edicion,
  previewEdicion,
  onCambiarEdicion,
  onAbrirEdicion,
  onCerrarEdicion,
  onAplicarEdicion,
  onAlternarAprobado,
  onEliminar,
}: CotizadorItemRowProps) {
  const desglose = desglosarItem(item);

  return (
    <li className="px-4 py-3.5 hover:bg-zinc-900/50">
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
        {/* Checkbox */}
        <div className="flex items-center gap-2 sm:col-span-1 sm:justify-center">
          <Checkbox
            checked={item.aprobado}
            onCheckedChange={() => onAlternarAprobado(item.id)}
            aria-label={`Aprobar ${item.descripcion}`}
          />
        </div>

        {/* Concepto */}
        <div className="min-w-0 sm:col-span-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase",
                ESTILO_TIPO[item.tipo],
              )}
            >
              {ETIQUETA_ITEM[item.tipo]}
            </span>
            {item.ventaAdicional && (
              <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                Adic.
              </Badge>
            )}
            <span className="truncate text-sm font-medium text-zinc-100">
              {item.descripcion}
            </span>
          </div>
        </div>

        {/* M.O. - color normal */}
        <div className="whitespace-nowrap font-mono text-xs text-zinc-400 sm:col-span-2 sm:text-right sm:text-sm">
          {formatearBs(desglose.manoObraBs)}
        </div>

        {/* Insumo - color normal */}
        <div className="whitespace-nowrap font-mono text-xs text-zinc-400 sm:col-span-2 sm:text-right sm:text-sm">
          {formatearBs(desglose.insumoBs)}
        </div>

        {/* TOTAL - solo este en verde, sin desbordar */}
       <div className="flex items-center justify-end gap-3 sm:col-span-3">
  

          <div className="flex shrink-0 items-center gap-0.5 border-l border-zinc-700 pl-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => (enEdicion ? onCerrarEdicion() : onAbrirEdicion(item))}
              aria-label={`Editar ${item.descripcion}`}
              className="size-8 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              {enEdicion ? <X className="size-3.5" /> : <Pencil className="size-3.5" />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onEliminar(item.id)}
              aria-label={`Eliminar ${item.descripcion}`}
              className="size-8 text-zinc-400 hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Edición inline */}
      {enEdicion && edicion && (
        <CotizadorEdicionItem
          item={item}
          edicion={edicion}
          previewEdicion={previewEdicion}
          onCambiarEdicion={onCambiarEdicion}
          onCerrarEdicion={onCerrarEdicion}
          onAplicar={onAplicarEdicion}
        />
      )}
    </li>
  );
}