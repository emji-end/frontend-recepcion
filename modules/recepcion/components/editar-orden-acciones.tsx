"use client";

import { Loader2, Save, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface EditarOrdenAccionesProps {
  orden: OrdenServicio;
  error: string | null;
  guardando: boolean;
  onCancelar: () => void;
}

export function EditarOrdenAcciones({
  orden,
  error,
  guardando,
  onCancelar,
}: EditarOrdenAccionesProps) {
  return (
    <>
      {error ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-zinc-500">
          Última edición: {formatearFechaHora(orden.actualizadoEn)} ·{" "}
          {orden.actualizadoPor ?? "sin usuario"} · Total actual {formatearBs(orden.totalBs)}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancelar} disabled={guardando}>
            <X aria-hidden />
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={guardando}>
            {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {guardando ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </>
  );
}
