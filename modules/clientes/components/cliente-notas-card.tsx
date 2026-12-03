"use client";

import { StickyNote } from "lucide-react";

import { Card } from "@/components/ui/card";

export function ClienteNotasCard({ notas }: { notas: string }) {
  return (
    <Card className="border-amber-500/25 bg-amber-500/[0.03] p-4">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
        <StickyNote className="size-3" aria-hidden />
        Notas del cliente
      </p>
      <p className="mt-1 whitespace-pre-line text-xs text-zinc-300">{notas}</p>
    </Card>
  );
}

export function Dato({
  etiqueta,
  valor,
  detalle,
}: {
  etiqueta: string;
  valor: string;
  detalle?: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-zinc-50">{valor}</p>
      {detalle ? <p className="text-[11px] text-zinc-500">{detalle}</p> : null}
    </Card>
  );
}
