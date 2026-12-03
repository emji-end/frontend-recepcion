"use client";

import { Loader2 } from "lucide-react";

export function CargandoOrden() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-zinc-500">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-xs uppercase tracking-[0.2em]">Cargando orden…</p>
    </div>
  );
}
