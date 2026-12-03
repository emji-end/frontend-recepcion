"use client";

import { RefreshCw } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ImportBatch } from "@/core/domain/importacion";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface ImportarHistorialProps {
  lotes: ImportBatch[];
}

export function ImportarHistorial({ lotes }: ImportarHistorialProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <RefreshCw className="size-4 text-zinc-400" aria-hidden />
          Historial de importaciones
        </CardTitle>
        <CardDescription>
          Se guardan los últimos 100 lotes. La misma fila de origen no se vuelve a importar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {lotes.length === 0 ? (
          <p className="text-xs text-zinc-500">Sin importaciones registradas todavía.</p>
        ) : (
          <ul className="divide-y divide-zinc-800/70 text-xs">
            {lotes.map((registro) => (
              <li key={registro.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                <span className="text-zinc-300">{registro.archivo}</span>
                <span className="text-zinc-500">{formatearFechaHora(registro.importadoEn)}</span>
                <span className="text-emerald-400">{registro.ordenesImportadas} órdenes</span>
                <span className="text-zinc-500">{registro.ordenesOmitidas} omitidas</span>
                <span className="text-zinc-600">{registro.advertencias} advertencias</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
