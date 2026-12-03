"use client";

import { Loader2 } from "lucide-react";

export function CargandoCliente() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-2 text-zinc-500">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-xs uppercase tracking-[0.2em]">Cargando cliente…</p>
    </div>
  );
}
