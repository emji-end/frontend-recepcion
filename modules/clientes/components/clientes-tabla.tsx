"use client";

import Link from "next/link";
import { BadgeCheck, ChevronRight, Loader2, Phone, StickyNote } from "lucide-react";

import { Card } from "@/components/ui/card";
import { formatearBs } from "@/core/domain/orden";
import { formatearFecha } from "@/core/utils/tiempos";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";

interface ClientesTablaProps {
  /** Clientes ya filtrados por el buscador. */
  clientes: readonly ClienteResumen[];
  /** Mientras carga muestra el indicador y omite la tabla. */
  cargando: boolean;
}

/** Tabla de clientes con su historial, equipos, montos y última visita. */
export function ClientesTabla({ clientes, cargando }: ClientesTablaProps) {
  return (
    <Card className="overflow-hidden">
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando clientes…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">Cliente</th>
                <th className="px-3 py-2.5 font-semibold">Celular</th>
                <th className="px-3 py-2.5 font-semibold">Equipos</th>
                <th className="px-3 py-2.5 text-right font-semibold">Órdenes</th>
                <th className="px-3 py-2.5 text-right font-semibold">Aprobado</th>
                <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
                <th className="px-3 py-2.5 font-semibold">Última visita</th>
                <th className="px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {clientes.map((cliente) => (
                <tr key={cliente.id} className="transition-colors hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/clientes/${encodeURIComponent(cliente.id)}`}
                        className="font-medium text-zinc-100 hover:text-emerald-300"
                      >
                        {cliente.nombre}
                      </Link>
                      {cliente.registrado ? (
                        <BadgeCheck
                          className="size-3.5 text-emerald-400"
                          aria-label="Cliente con ficha registrada"
                        />
                      ) : null}
                      {cliente.notas ? (
                        <StickyNote
                          className="size-3.5 text-amber-400/80"
                          aria-label="Cliente con notas"
                        />
                      ) : null}
                    </div>
                    {cliente.notas ? (
                      <p className="max-w-[16rem] truncate text-[10px] text-zinc-500">
                        {cliente.notas}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-400">
                    {cliente.celular ? (
                      <a
                        href={`tel:${cliente.celular}`}
                        className="inline-flex items-center gap-1 hover:text-emerald-300"
                      >
                        <Phone className="size-3" aria-hidden />
                        {cliente.celular}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="max-w-[17rem] px-3 py-2.5">
                    <p className="truncate text-xs text-zinc-400">
                      {cliente.equipos.slice(0, 2).join(" · ") || "—"}
                    </p>
                    {cliente.equipos.length > 2 ? (
                      <p className="text-[10px] text-zinc-600">
                        +{cliente.equipos.length - 2} equipo(s) más
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {cliente.totalOrdenes}
                    {cliente.activas > 0 ? (
                      <span className="ml-1 text-[10px] text-emerald-400">
                        {cliente.activas} activa(s)
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {formatearBs(cliente.totalAprobado)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-amber-300">
                    {cliente.saldo > 0 ? formatearBs(cliente.saldo) : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-500">
                    {formatearFecha(cliente.ultimaVisita || cliente.creadoEn)}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <Link
                      href={`/clientes/${encodeURIComponent(cliente.id)}`}
                      className="inline-flex items-center text-xs text-zinc-500 hover:text-emerald-300"
                      aria-label={`Ver ${cliente.nombre}`}
                    >
                      <ChevronRight className="size-4" aria-hidden />
                    </Link>
                  </td>
                </tr>
              ))}
              {clientes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No hay clientes que coincidan con la búsqueda.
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
