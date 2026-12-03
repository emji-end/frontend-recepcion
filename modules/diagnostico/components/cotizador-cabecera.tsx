"use client";

import { Columns2, FileText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatearBs, type OrdenServicio } from "@/core/domain/orden";

interface CotizadorCabeceraProps {
  orden: OrdenServicio;
  aprobadosCount: number;
  totalItems: number;
  totalPendiente: number;
  totalAprobado: number;
  mostrarBoleta: boolean;
  onAlternarBoleta: () => void;
}

export function CotizadorCabecera({
  orden,
  aprobadosCount,
  totalItems,
  totalPendiente,
  totalAprobado,
  mostrarBoleta,
  onAlternarBoleta,
}: CotizadorCabeceraProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/70 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <FileText className="size-4" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-100">
              Cotización de servicio
            </h2>
            <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              {orden.numeroServicio || orden.id.slice(0, 8).toUpperCase()}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">
            {aprobadosCount}/{totalItems} aprobados · Pend.:{" "}
            <span className="font-mono text-amber-300">{formatearBs(totalPendiente)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onAlternarBoleta}
          className="h-9 gap-1.5 border-zinc-800 bg-zinc-900 text-xs"
        >
          <Columns2 className="size-3.5 text-emerald-400" />
          {mostrarBoleta ? "Ocultar boleta" : "Ver boleta en vivo"}
        </Button>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/90 px-4 py-2 text-right">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Total aprobado
          </span>
          <span className="font-mono text-base font-bold text-emerald-400">
            {formatearBs(totalAprobado)}
          </span>
        </div>
      </div>
    </div>
  );
}
