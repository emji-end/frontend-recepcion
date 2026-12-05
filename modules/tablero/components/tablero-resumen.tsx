"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import { FLUJO_ESTADOS, META_ESTADO } from "@/core/domain/estados";
import type { ResumenTablero } from "@/modules/tablero/utils/resumen";

interface TableroResumenProps {
  resumen: ResumenTablero;
  totalFiltradas: number;
}

export function TableroResumen({ resumen, totalFiltradas }: TableroResumenProps) {
  const totalBarra = Math.max(1, totalFiltradas);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="p-4 lg:col-span-2">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Servicios por estado
          </h2>
          <span className="text-[10px] text-zinc-500">
            Filtros aplicados · {resumen.editadas} editada(s) en 24 h
          </span>
        </div>
        <ul className="space-y-2">
          {FLUJO_ESTADOS.map((estado) => {
            const meta = META_ESTADO[estado];
            if (!meta) return null;

            const valor = resumen.porEstado.get(estado) ?? 0;
            const porcentaje = Math.min(100, Math.max(0, (valor / totalBarra) * 100));

            return (
              <li key={estado} className="flex items-center gap-2 text-xs">
                <span
                  className={cn(
                    "size-1.5 shrink-0 rounded-full",
                    meta.punto || "bg-zinc-500",
                  )}
                />
                <span className="w-40 shrink-0 truncate text-zinc-400">
                  {meta.etiqueta || estado}
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-all",
                      meta.punto || "bg-zinc-500",
                    )}
                    style={{ width: `${porcentaje}%` }}
                  />
                </span>
                <span className="w-8 text-right tabular-nums text-zinc-300">{valor}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Activas por sucursal
        </h2>
        {resumen.porSucursal.length === 0 ? (
          <p className="text-xs text-zinc-500">Sin datos.</p>
        ) : (
          <ul className="space-y-2">
            {resumen.porSucursal.map(([sucursal, valor]) => {
              const max = Math.max(1, ...resumen.porSucursal.map(([, n]) => n));
              return (
                <li key={sucursal} className="text-xs">
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>{sucursal}</span>
                    <span className="tabular-nums text-zinc-300">{valor}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${(valor / max) * 100}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Por tipo de equipo
        </h2>
        <ul className="space-y-1 text-xs text-zinc-400">
          {resumen.porEquipo.map((equipo) => (
            <li key={equipo.etiqueta} className="flex justify-between">
              <span>{equipo.etiqueta}</span>
              <span className="tabular-nums text-zinc-300">{equipo.total}</span>
            </li>
          ))}
        </ul>

        <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Carga por técnico
        </h2>
        {resumen.topTecnicos.length === 0 ? (
          <p className="text-xs text-zinc-500">Sin datos.</p>
        ) : (
          <ul className="space-y-1 text-xs text-zinc-400">
            {resumen.topTecnicos.map(([nombre, valor]) => (
              <li key={nombre} className="flex justify-between">
                <span>{nombre}</span>
                <span className="tabular-nums text-zinc-300">{valor}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}