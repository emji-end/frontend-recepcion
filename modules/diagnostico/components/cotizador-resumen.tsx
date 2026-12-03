"use client";

import { formatearBs } from "@/core/domain/orden";
import type { TotalesCotizacion } from "@/modules/diagnostico/utils/cotizador";

export function CotizadorResumen({ totales }: { totales: TotalesCotizacion }) {
  return (
    <div className="grid grid-cols-2 gap-3 border-t border-zinc-800 bg-zinc-900/60 px-4 py-3.5 text-sm sm:grid-cols-4">
      <div>
        <span className="block text-[11px] text-zinc-500">M.O. aprobada</span>
        <span className="font-mono font-semibold text-zinc-200">
          {formatearBs(totales.manoObraAprobada)}
        </span>
      </div>
      <div>
        <span className="block text-[11px] text-zinc-500">Insumos aprobados</span>
        <span className="font-mono font-semibold text-zinc-200">
          {formatearBs(totales.insumosAprobados)}
        </span>
      </div>
      <div>
        <span className="block text-[11px] text-zinc-500">Por aprobar</span>
        <span className="font-mono font-semibold text-amber-300">
          {formatearBs(totales.totalPendiente)}
        </span>
      </div>
      <div>
        <span className="block text-[11px] text-zinc-500">Total aprobado</span>
        <span className="font-mono text-base font-bold text-emerald-400">
          {formatearBs(totales.totalAprobado)}
        </span>
      </div>
    </div>
  );
}
