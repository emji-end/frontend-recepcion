"use client";

import { cn } from "@/components/ui/utils";

interface ImportarDatoResumenProps {
  etiqueta: string;
  valor: number;
  detalle?: string;
  tono?: "normal" | "ok" | "warn";
}

export function ImportarDatoResumen({
  etiqueta,
  valor,
  detalle,
  tono = "normal",
}: ImportarDatoResumenProps) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold tabular-nums",
          tono === "ok" ? "text-emerald-400" : tono === "warn" ? "text-amber-400" : "text-zinc-100",
        )}
      >
        {valor}
      </p>
      {detalle ? <p className="text-[10px] text-zinc-500">{detalle}</p> : null}
    </div>
  );
}
