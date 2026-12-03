"use client";

import { Wrench } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";

export type TonoKpi = "zinc" | "sky" | "cyan" | "emerald" | "red" | "amber";

export function Kpi({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono = "zinc",
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  icono: typeof Wrench;
  tono?: TonoKpi;
}) {
  const estilos: Record<string, string> = {
    zinc: "border-zinc-700 bg-zinc-800/70 text-zinc-200",
    sky: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    cyan: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
    emerald: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    red: "border-red-500/40 bg-red-500/10 text-red-300",
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 truncate text-2xl font-bold tabular-nums text-zinc-50">{valor}</p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{detalle}</p>
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg border",
            estilos[tono],
          )}
        >
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}
