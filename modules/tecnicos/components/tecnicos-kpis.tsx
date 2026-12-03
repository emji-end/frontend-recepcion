"use client";

import { Timer } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { Tecnico } from "@/core/domain/tecnico";
import type { ResumenTiempos } from "@/modules/tecnicos/utils/calcular-rendimiento";

interface TecnicosKpisProps {
  tecnicos: readonly Tecnico[];
  resumenTiempos: ResumenTiempos;
}

/** Tarjetas de resumen del maestro de técnicos. */
export function TecnicosKpis({ tecnicos, resumenTiempos }: TecnicosKpisProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Técnicos</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{tecnicos.length}</p>
        <p className="text-[11px] text-zinc-500">En el maestro del taller</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Órdenes activas</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">
          {resumenTiempos.activos}
        </p>
        <p className="text-[11px] text-zinc-500">Asignadas y en taller</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Promedio de entrega</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">
          {resumenTiempos.promedio === null ? "—" : `${resumenTiempos.promedio.toFixed(1)} d`}
        </p>
        <p className="text-[11px] text-zinc-500">Recepción → entrega real</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Entregados</p>
        <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums text-zinc-50">
          <Timer className="size-4 text-zinc-500" aria-hidden />
          {resumenTiempos.entregados}
        </p>
        <p className="text-[11px] text-zinc-500">Órdenes cerradas</p>
      </Card>
    </div>
  );
}
