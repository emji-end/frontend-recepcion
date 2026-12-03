"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ImportBatch } from "@/core/domain/importacion";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface ImportarCompletadoProps {
  lote: ImportBatch;
}

export function ImportarCompletado({ lote }: ImportarCompletadoProps) {
  return (
    <Card className="border-emerald-500/30 bg-emerald-500/[0.04]">
      <CardHeader>
        <CardTitle>
          <CheckCircle2 className="size-4 text-emerald-400" aria-hidden />
          Importación completada
        </CardTitle>
        <CardDescription>
          Lote {lote.id} · {formatearFechaHora(lote.importadoEn)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
        <span>Órdenes: {lote.ordenesImportadas}</span>
        <span>Omitidas: {lote.ordenesOmitidas}</span>
        <span>Técnicos: {lote.tecnicosImportados}</span>
        <span>Tarifas: {lote.tarifasImportadas}</span>
        <span>Pedidos: {lote.pedidosImportados}</span>
        <Button asChild size="sm" variant="outline" className="ml-auto">
          <Link href="/">
            Ver tablero <ArrowRight aria-hidden />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
