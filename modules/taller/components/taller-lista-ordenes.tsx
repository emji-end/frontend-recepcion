"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";

import { EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { OrdenServicio } from "@/core/domain/orden";
import { estadoActualDe, formatearFechaHora } from "@/core/utils/tiempos";

interface TallerListaOrdenesProps {
  ordenes: OrdenServicio[];
  seleccionadaId: string | null;
  cargando: boolean;
  onSeleccionar: (id: string) => void;
}

export function TallerListaOrdenes({
  ordenes,
  seleccionadaId,
  cargando,
  onSeleccionar,
}: TallerListaOrdenesProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-row items-center justify-between pb-2">
        <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
          Órdenes del taller
        </CardTitle>
        <span className="text-[10px] text-zinc-500">{ordenes.length} en total</span>
      </CardHeader>
      <CardContent className="p-0">
        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-zinc-500">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Cargando órdenes…
          </div>
        ) : ordenes.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-zinc-400">Todavía no hay órdenes registradas.</p>
            <Button asChild size="sm" variant="outline" className="mt-3">
              <Link href="/ordenes/nueva">Crear recepción</Link>
            </Button>
          </div>
        ) : (
          <ul className="max-h-[65vh] divide-y divide-zinc-800/70 overflow-y-auto">
            {ordenes.map((orden) => {
              const pendientes = orden.sugerencias.filter(
                (sugerencia) => !sugerencia.atendida,
              ).length;
              const tieneSolucion =
                Boolean(orden.solucionProblema.trabajoRealizado.trim()) ||
                Boolean(orden.solucionProblema.causaRaiz.trim());
              return (
                <li key={orden.id}>
                  <button
                    type="button"
                    onClick={() => onSeleccionar(orden.id)}
                    className={cn(
                      "w-full px-3 py-2.5 text-left transition-colors hover:bg-zinc-800/40",
                      orden.id === seleccionadaId && "bg-zinc-800/60",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-zinc-100">
                        N° {orden.numeroServicio}
                      </span>
                      <EstadoBadge estado={estadoActualDe(orden)} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {orden.clienteNombre}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                      <span className={tieneSolucion ? "text-emerald-400" : "text-zinc-600"}>
                        {tieneSolucion ? "Solución registrada" : "Sin solución"}
                      </span>
                      {pendientes > 0 ? (
                        <span className="text-amber-400">
                          {pendientes} sugerencia{pendientes === 1 ? "" : "s"} pendiente
                          {pendientes === 1 ? "" : "s"}
                        </span>
                      ) : null}
                      <span className="text-zinc-600">
                        {formatearFechaHora(orden.fechaRecepcion)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
