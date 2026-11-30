"use client";

import { useState } from "react";
import {
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  History,
  Lightbulb,
  Loader2,
  MessageSquarePlus,
  Pencil,
  Send,
  StickyNote,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import { META_ESTADO } from "@/core/domain/estados";
import {
  ETIQUETA_EVENTO,
  type EventoOrden,
  type OrdenServicio,
  type TipoEventoOrden,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFechaHora } from "@/core/utils/tiempos";
import { useUsuario } from "@/modules/taller/hooks/use-rol";

interface BitacoraNotasProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

const ESTILO_EVENTO: Record<TipoEventoOrden, string> = {
  CREACION: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  ESTADO: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  EDICION: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  COTIZACION: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  QA: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  NOTA: "border-zinc-600/40 bg-zinc-700/20 text-zinc-300",
  SOLUCION: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  SUGERENCIA: "border-orange-500/40 bg-orange-500/10 text-orange-300",
};

const ICONO_EVENTO: Record<TipoEventoOrden, LucideIcon> = {
  CREACION: CheckCircle2,
  ESTADO: History,
  EDICION: Pencil,
  COTIZACION: Calculator,
  QA: ClipboardCheck,
  NOTA: StickyNote,
  SOLUCION: Wrench,
  SUGERENCIA: Lightbulb,
};

export function BitacoraNotas({ orden, onActualizada }: BitacoraNotasProps) {
  const usuario = useUsuario();
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eventos = [...orden.eventos].reverse();
  const notas = [...orden.notasSeguimiento].reverse();

  async function agregarNota(): Promise<void> {
    const limpia = texto.trim();
    if (!limpia) return;

    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.agregarNotaSeguimiento(
        orden.id,
        limpia,
        usuario.id,
      );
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
          Historial y seguimiento
        </CardTitle>
        <CardDescription>
          Estados, ediciones, cotizaciones, QA y notas con fecha, hora y usuario.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <section>
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            Historial de la orden ({eventos.length})
          </h3>
          {eventos.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin eventos registrados.</p>
          ) : (
            <ol className="relative space-y-3 border-l border-zinc-800 pl-4">
              {eventos.map((evento) => renderEvento(evento))}
            </ol>
          )}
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
          Cada cambio queda registrado con fecha y hora exactas.
        </p>
      </CardContent>
    </Card>
  );
}

function renderEvento(evento: EventoOrden) {
  const Icono = ICONO_EVENTO[evento.tipo];
  const metaEstado = evento.estado ? META_ESTADO[evento.estado] : null;

  return (
    <li key={evento.id} className="relative">
      <span
        className={cn(
          "absolute -left-[1.45rem] top-1 flex size-4 items-center justify-center rounded-full border ring-4 ring-zinc-900",
          ESTILO_EVENTO[evento.tipo],
        )}
        aria-hidden
      >
        <Icono className="size-2.5" />
      </span>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <Badge className={ESTILO_EVENTO[evento.tipo]}>
          {ETIQUETA_EVENTO[evento.tipo]}
        </Badge>
        <span className="text-xs font-semibold text-zinc-200">{evento.descripcion}</span>
        {metaEstado ? (
          <span className={cn("text-[10px] font-medium", metaEstado.texto)}>
            {metaEstado.etiqueta}
          </span>
        ) : null}
      </div>
      <p className="mt-0.5 text-[10px] text-zinc-500">
        {formatearFechaHora(evento.fecha)} · {evento.usuarioId}
      </p>
      {evento.detalle ? (
        <p className="mt-0.5 text-[11px] text-zinc-400">{evento.detalle}</p>
      ) : null}
    </li>
  );
}
