"use client";

import { ClipboardList, Lightbulb, Wrench } from "lucide-react";

import { Card } from "@/components/ui/card";

interface TallerKpisProps {
  activas: number;
  conSolucion: number;
  sugerenciasPendientes: number;
}

export function TallerKpis({ activas, conSolucion, sugerenciasPendientes }: TallerKpisProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <MiniKpi
        etiqueta="Órdenes activas"
        valor={activas}
        detalle="En taller, sin entregar"
        icono={Wrench}
      />
      <MiniKpi
        etiqueta="Con solución registrada"
        valor={conSolucion}
        detalle="Causa raíz o trabajo documentado"
        icono={ClipboardList}
      />
      <MiniKpi
        etiqueta="Sugerencias pendientes"
        valor={sugerenciasPendientes}
        detalle="Observaciones sin atender"
        icono={Lightbulb}
      />
    </div>
  );
}

function MiniKpi({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
}: {
  etiqueta: string;
  valor: number;
  detalle: string;
  icono: typeof Wrench;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{valor}</p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{detalle}</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 text-zinc-300">
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}
