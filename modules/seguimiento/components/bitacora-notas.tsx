"use client";

import { useState } from "react";
import { History, Loader2, MessageSquarePlus, Send, StickyNote } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import { META_ESTADO } from "@/core/domain/estados";
import type { OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface BitacoraNotasProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function BitacoraNotas({ orden, onActualizada }: BitacoraNotasProps) {
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const historial = [...orden.historialEstados].reverse();
  const notas = [...orden.notasSeguimiento].reverse();

  async function agregarNota(): Promise<void> {
    const limpia = texto.trim();
    if (!limpia) return;

    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.agregarNotaSeguimiento(orden.id, limpia);
      onActualizada(actualizada);
      setTexto("");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar la nota.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <History className="size-4 text-emerald-400" aria-hidden />
          Bitácora y seguimiento
        </CardTitle>
        <CardDescription>
          Historial automático de estados y notas cortas del técnico.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <section>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Cambios de estado
          </h3>
          <ol className="relative space-y-3 border-l border-zinc-800 pl-4">
            {historial.map((evento) => {
              const meta = META_ESTADO[evento.estado];
              return (
                <li key={`${evento.estado}-${evento.fecha}`} className="relative">
                  <span
                    className={cn(
                      "absolute -left-[1.35rem] top-1 size-2 rounded-full ring-4 ring-zinc-900",
                      meta.punto,
                    )}
                    aria-hidden
                  />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={cn("text-xs font-semibold", meta.texto)}>{meta.etiqueta}</span>
                    <span className="text-[10px] text-zinc-500">
                      {formatearFechaHora(evento.fecha)} · {evento.usuarioId}
                    </span>
                  </div>
                  {evento.nota ? (
                    <p className="mt-0.5 text-[11px] text-zinc-400">{evento.nota}</p>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>

        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            <StickyNote className="size-3" aria-hidden />
            Notas de seguimiento
          </h3>

          {notas.length === 0 ? (
            <p className="rounded-md border border-dashed border-zinc-800 px-3 py-3 text-center text-[11px] text-zinc-500">
              Sin notas todavía. Registre avances, llamadas o acuerdos con el cliente.
            </p>
          ) : (
            <ul className="space-y-2">
              {notas.map((nota) => (
                <li
                  key={nota.id}
                  className="rounded-md border border-zinc-800 bg-zinc-950/50 px-3 py-2"
                >
                  <p className="text-xs text-zinc-300">{nota.texto}</p>
                  <p className="mt-1 text-[10px] text-zinc-500">{formatearFechaHora(nota.fecha)}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 space-y-2">
            <Textarea
              rows={2}
              value={texto}
              onChange={(evento) => setTexto(evento.target.value)}
              placeholder="Ej: Cliente aprobó el cambio de disco. Se pidió repuesto…"
              aria-label="Nueva nota de seguimiento"
            />
            {error ? <p className="text-[11px] text-red-400">{error}</p> : null}
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void agregarNota()}
                disabled={guardando || !texto.trim()}
              >
                {guardando ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Send aria-hidden />
                )}
                Agregar nota
              </Button>
            </div>
          </div>
        </section>

        <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
          <MessageSquarePlus className="size-3" aria-hidden />
          Cada cambio de estado queda registrado con fecha y hora exactas.
        </p>
      </CardContent>
    </Card>
  );
}
