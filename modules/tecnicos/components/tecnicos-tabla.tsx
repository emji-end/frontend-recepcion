"use client";

import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { RendimientoTecnico } from "@/core/domain/tecnico";

interface TecnicosTablaProps {
  cargando: boolean;
  rendimiento: readonly RendimientoTecnico[];
}

/** Tabla de rendimiento del maestro de técnicos. */
export function TecnicosTabla({ cargando, rendimiento }: TecnicosTablaProps) {
  return (
    <Card className="overflow-hidden">
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando técnicos…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">Técnico</th>
                <th className="px-3 py-2.5 font-semibold">Nivel</th>
                <th className="px-3 py-2.5 font-semibold">Especialidad</th>
                <th className="px-3 py-2.5 font-semibold">Sucursal</th>
                <th className="px-3 py-2.5 text-right font-semibold">Asignados</th>
                <th className="px-3 py-2.5 text-right font-semibold">Activos</th>
                <th className="px-3 py-2.5 text-right font-semibold">Entregados</th>
                <th className="px-3 py-2.5 text-right font-semibold">Prom. días</th>
                <th className="px-3 py-2.5 text-right font-semibold">Total Bs.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {rendimiento.map((fila) => (
                <tr key={fila.tecnico.id} className="hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5">
                    <span className="font-medium text-zinc-100">{fila.tecnico.nombre}</span>
                    {fila.tecnico.requiereRevision ? (
                      <Badge variant="warning" className="ml-2">
                        Revisar
                      </Badge>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {fila.tecnico.nivel || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {fila.tecnico.especialidad || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {fila.tecnico.sucursal || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {fila.asignados}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-emerald-300">
                    {fila.activos}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {fila.entregados}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                    {fila.promedioDias === null ? "—" : fila.promedioDias.toFixed(1)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {fila.totalAprobadoBs.toFixed(2)}
                  </td>
                </tr>
              ))}
              {rendimiento.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-zinc-500">
                    Sin técnicos registrados. Importe la hoja “Técnicos” o agregue uno.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
