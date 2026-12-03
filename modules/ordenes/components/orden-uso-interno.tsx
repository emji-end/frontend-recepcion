"use client";

import { Lock } from "lucide-react";

import type { OrdenServicio } from "@/core/domain/orden";
import { SolucionProblema } from "@/modules/solucion/components/solucion-problema";
import { SugerenciasObservaciones } from "@/modules/sugerencias/components/sugerencias-observaciones";

interface OrdenUsoInternoProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function OrdenUsoInterno({ orden, onActualizada }: OrdenUsoInternoProps) {
  return (
    <section className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-3">
      <div className="flex items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300">
        <Lock className="size-3.5" aria-hidden />
        Uso interno · oculto para el cliente
      </div>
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
    </section>
  );
}
