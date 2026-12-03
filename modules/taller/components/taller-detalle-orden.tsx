"use client";

import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";

import { EstadoBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { OrdenServicio } from "@/core/domain/orden";
import { estadoActualDe } from "@/core/utils/tiempos";
import { SolucionProblema } from "@/modules/solucion/components/solucion-problema";
import { SugerenciasObservaciones } from "@/modules/sugerencias/components/sugerencias-observaciones";

interface TallerDetalleOrdenProps {
  orden: OrdenServicio | null;
  onActualizada: (orden: OrdenServicio) => void;
}

export function TallerDetalleOrden({ orden, onActualizada }: TallerDetalleOrdenProps) {
  return (
    <>
      {orden ? (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-zinc-100">
                Orden N° {orden.numeroServicio}
              </span>
              <EstadoBadge estado={estadoActualDe(orden)} />
              <span className="text-xs text-zinc-500">{orden.clienteNombre}</span>
            </div>
            <Link
              href={`/ordenes/${orden.id}`}
              className="inline-flex items-center gap-1 text-xs text-emerald-400 transition-colors hover:text-emerald-300"
            >
              Abrir orden completa
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Card>

          <SolucionProblema
            key={`solucion-${orden.id}`}
            orden={orden}
            onActualizada={onActualizada}
          />
          <SugerenciasObservaciones
            key={`sugerencias-${orden.id}`}
            orden={orden}
            onActualizada={onActualizada}
          />
        </>
      ) : (
        <Card className="flex min-h-[20rem] flex-col items-center justify-center gap-2 p-8 text-center">
          <Wrench className="size-8 text-zinc-600" aria-hidden />
          <p className="text-sm text-zinc-400">Seleccione una orden del listado.</p>
          <p className="text-xs text-zinc-600">
            Podrá registrar la causa raíz, el trabajo realizado y las observaciones internas.
          </p>
        </Card>
      )}
    </>
  );
}
