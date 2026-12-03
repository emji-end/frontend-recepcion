"use client";

import type { ItemServicio } from "@/core/domain/orden";
import { CotizadorItemRow } from "@/modules/diagnostico/components/cotizador-item-row";
import { CotizadorResumen } from "@/modules/diagnostico/components/cotizador-resumen";
import type {
  DesgloseItem,
  EdicionItem,
  TotalesCotizacion,
} from "@/modules/diagnostico/utils/cotizador";

interface CotizadorListaItemsProps {
  items: ItemServicio[];
  edicion: EdicionItem | null;
  previewEdicion: DesgloseItem | null;
  totales: TotalesCotizacion;
  onCambiarEdicion: (actualizador: (previo: EdicionItem | null) => EdicionItem | null) => void;
  onAbrirEdicion: (item: ItemServicio) => void;
  onCerrarEdicion: () => void;
  onAplicarEdicion: () => void;
  onAlternarAprobado: (id: string) => void;
  onEliminar: (id: string) => void;
}

export function CotizadorListaItems({
  items,
  edicion,
  previewEdicion,
  totales,
  onCambiarEdicion,
  onAbrirEdicion,
  onCerrarEdicion,
  onAplicarEdicion,
  onAlternarAprobado,
  onEliminar,
}: CotizadorListaItemsProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/40">
      <div className="hidden grid-cols-12 items-center gap-2 border-b border-zinc-800 bg-zinc-900/80 px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 sm:grid">
        <div className="col-span-1 text-center">Ok</div>
        <div className="col-span-4">Concepto</div>
        <div className="col-span-2 text-right">M.O.</div>
        <div className="col-span-2 text-right">Insumo</div>
        <div className="col-span-3 text-right pr-14">Total</div>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-zinc-500">
          Agrega servicios o repuestos arriba; se reflejarán en la boleta en vivo.
        </div>
      ) : (
        <ul className="divide-y divide-zinc-800/80">
          {items.map((item) => (
            <CotizadorItemRow
              key={item.id}
              item={item}
              enEdicion={edicion?.id === item.id}
              edicion={edicion}
              previewEdicion={previewEdicion}
              onCambiarEdicion={onCambiarEdicion}
              onAbrirEdicion={onAbrirEdicion}
              onCerrarEdicion={onCerrarEdicion}
              onAplicarEdicion={onAplicarEdicion}
              onAlternarAprobado={onAlternarAprobado}
              onEliminar={onEliminar}
            />
          ))}
        </ul>
      )}

      <CotizadorResumen totales={totales} />
    </div>
  );
}