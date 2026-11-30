"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ConfirmarEliminacionProps {
  titulo: string;
  descripcion: string;
  /** Resumen del registro que se va a borrar. */
  detalle?: ReactNode;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}

/**
 * Diálogo de eliminación permanente con confirmación escrita.
 *
 * No basta con un clic: hay que escribir ELIMINAR (sin distinguir mayúsculas)
 * para habilitar el botón rojo. El foco se coloca en el campo y Esc/el fondo
 * solo cierran el diálogo, nunca eliminan.
 */
export function ConfirmarEliminacion({
  titulo,
  descripcion,
  detalle,
  onCancelar,
  onConfirmar,
}: ConfirmarEliminacionProps) {
  const id = useId();
  const [confirmacion, setConfirmacion] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textoValido = confirmacion.trim().toUpperCase() === "ELIMINAR";

  useEffect(() => {
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, []);

  useEffect(() => {
    function alPresionarTecla(evento: KeyboardEvent): void {
      if (evento.key === "Escape" && !procesando) onCancelar();
    }
    document.addEventListener("keydown", alPresionarTecla);
    return () => document.removeEventListener("keydown", alPresionarTecla);
  }, [onCancelar, procesando]);

  async function confirmar(): Promise<void> {
    if (!textoValido || procesando) return;
    setProcesando(true);
    setError(null);
    try {
      await onConfirmar();
    } catch (problema) {
      setError(
        problema instanceof Error ? problema.message : "No se pudo eliminar el registro.",
      );
      setProcesando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget && !procesando) onCancelar();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        aria-describedby={`${id}-descripcion`}
        className="w-full max-w-md space-y-4 rounded-xl border border-red-500/40 bg-zinc-950 p-5 shadow-2xl shadow-black/60"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              id={`${id}-titulo`}
              className="flex items-center gap-2 text-sm font-semibold text-red-300"
            >
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              {titulo}
            </p>
            <p id={`${id}-descripcion`} className="mt-1 text-xs text-zinc-400">
              {descripcion}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            disabled={procesando}
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200 disabled:opacity-40"
            aria-label="Cerrar diálogo de eliminación"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {detalle ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-3 text-xs text-zinc-300">
            {detalle}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label
            htmlFor={`${id}-confirmacion`}
            className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400"
          >
            Escriba <span className="text-red-300">ELIMINAR</span> para confirmar
          </label>
          <Input
            id={`${id}-confirmacion`}
            value={confirmacion}
            onChange={(evento) => {
              setConfirmacion(evento.target.value);
              setError(null);
            }}
            placeholder="ELIMINAR"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            disabled={procesando}
            onKeyDown={(evento) => {
              if (evento.key === "Enter") {
                evento.preventDefault();
                void confirmar();
              }
            }}
            aria-invalid={confirmacion.length > 0 && !textoValido}
          />
          <p className="text-[10px] text-zinc-500">
            Esta acción borra el registro y su historial local. No se puede deshacer.
          </p>
        </div>

        {error ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-zinc-800 pt-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="sm" onClick={onCancelar} disabled={procesando}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => void confirmar()}
            disabled={!textoValido || procesando}
          >
            {procesando ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Trash2 aria-hidden />
            )}
            {procesando ? "Eliminando…" : "Eliminar definitivamente"}
          </Button>
        </div>
      </div>
    </div>
  );
}
