"use client";

import Link from "next/link";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  calcularSaldo,
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  esEditadaRecientemente,
  estadoActualDe,
  formatearFechaHora,
} from "@/core/utils/tiempos";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";

export function ClienteHistorial({ ordenes }: { ordenes: readonly OrdenServicio[] }) {
  const ahora = useAhora();

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Historial de servicios</CardTitle>
        <CardDescription>
          {ordenes.length} orden(es) · ordenadas de la más reciente a la más antigua.
        </CardDescription>
      </CardHeader>
      {ordenes.length === 0 ? (
        <CardContent>
          <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-6 text-center text-xs text-zinc-500">
            Este cliente todavía no tiene órdenes registradas.
          </p>
        </CardContent>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">N° Servicio</th>
                <th className="px-3 py-2.5 font-semibold">Ingreso</th>
                <th className="px-3 py-2.5 font-semibold">Equipo</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 font-semibold">Técnico</th>
                <th className="px-3 py-2.5 text-right font-semibold">Total</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {ordenes.map((orden) => (
                <tr key={orden.id} className="hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/ordenes/${orden.id}`}
                      className="font-medium text-zinc-100 hover:text-emerald-300"
                    >
                      {orden.numeroServicio || "S/T"}
                    </Link>
                    {esEditadaRecientemente(orden, ahora) ? (
                      <Badge variant="violet" className="ml-1.5 px-1.5 py-0 text-[9px]">
                        Editado
                      </Badge>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {formatearFechaHora(orden.fechaRecepcion)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-300">
                    {etiquetaEquipoDe(orden)}
                    {orden.equipoDetalle ? ` · ${orden.equipoDetalle}` : ""}
                  </td>
                  <td className="px-3 py-2.5">
                    <EstadoBadge estado={estadoActualDe(orden)} />
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {orden.tecnicos.join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {formatearBs(orden.totalBs)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-amber-300">
                    {calcularSaldo(orden) > 0 ? formatearBs(calcularSaldo(orden)) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
