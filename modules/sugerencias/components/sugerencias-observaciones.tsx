"use client";

import { useState } from "react";
import { CheckCircle2, Lightbulb, Loader2, Lock, MessageSquare, Send } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import {
  ETIQUETA_SUGERENCIA,
  TIPOS_SUGERENCIA,
  type OrdenServicio,
  type TipoSugerencia,
} from "@/core/domain/orden";
import { META_ROL } from "@/core/domain/usuario";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFechaHora } from "@/core/utils/tiempos";
import { useRol } from "@/modules/taller/hooks/use-rol";

interface SugerenciasObservacionesProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

/**
 * MÓDULO INTERNO: sugerencias y observaciones del personal técnico.
 * No se incluye en mensajes de WhatsApp ni en documentos para el cliente.
 */
export function SugerenciasObservaciones({ orden, onActualizada }: SugerenciasObservacionesProps) {
  const rol = useRol();
  const [tipo, setTipo] = useState<TipoSugerencia>("SUGERENCIA");
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pendientes = orden.sugerencias.filter((sugerencia) => !sugerencia.atendida).length;
  const ordenadas = [...orden.sugerencias].sort(
    (a, b) => Number(a.atendida) - Number(b.atendida) ||
      new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
  );

  async function agregar(): Promise<void> {
    if (!texto.trim()) {
      setError("Escriba la sugerencia u observación.");
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.agregarSugerencia(
        orden.id,
        { tipo, texto },
        META_ROL[rol].etiqueta,
      );
      onActualizada(actualizada);
      setTexto("");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar la sugerencia.");
    } finally {
      setGuardando(false);
    }
  }

  async function alternarAtendida(sugerenciaId: string): Promise<void> {
    setError(null);
    try {
      const actualizada = await ordenRepository.alternarSugerenciaAtendida(
        orden.id,
        sugerenciaId,
      );
      onActualizada(actualizada);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo actualizar la sugerencia.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>
            <Lightbulb className="size-4 text-amber-400" aria-hidden />
            Sugerencias y observaciones
          </CardTitle>
          <CardDescription>
            Mejoras, fallas recurrentes o avisos para el encargado. Solo personal del taller.
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {pendientes > 0 ? <Badge variant="warning">{pendientes} pendiente(s)</Badge> : null}
          <Badge variant="neutral">
            <Lock className="size-3" aria-hidden />
            Interno
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-[8.5rem_1fr_auto]">
          <Select
            aria-label="Tipo de registro"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value as TipoSugerencia)}
          >
            {TIPOS_SUGERENCIA.map((valor) => (
              <option key={valor} value={valor}>
                {ETIQUETA_SUGERENCIA[valor]}
              </option>
            ))}
          </Select>
          <Textarea
            rows={2}
            value={texto}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setError(null);
            }}
            placeholder="Ej: los equipos con Windows 10 llegan con el disco al 100 %; conviene revisar el arranque…"
            aria-label="Texto de la sugerencia u observación"
          />
          <Button onClick={() => void agregar()} disabled={guardando || !texto.trim()}>
            {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            Agregar
          </Button>
        </div>

        {error ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        ) : null}

        {ordenadas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-6 text-center text-xs text-zinc-500">
            Sin sugerencias ni observaciones registradas.
          </p>
        ) : (
          <ul className="space-y-2">
            {ordenadas.map((sugerencia) => (
              <li
                key={sugerencia.id}
                className={cn(
                  "rounded-lg border px-3 py-2.5",
                  sugerencia.atendida
                    ? "border-zinc-800 bg-zinc-950/30 opacity-70"
                    : "border-zinc-800 bg-zinc-950/50",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={sugerencia.tipo === "SUGERENCIA" ? "warning" : "info"}>
                    {sugerencia.tipo === "SUGERENCIA" ? (
                      <Lightbulb className="size-3" aria-hidden />
                    ) : (
                      <MessageSquare className="size-3" aria-hidden />
                    )}
                    {ETIQUETA_SUGERENCIA[sugerencia.tipo]}
                  </Badge>
                  <span className="text-[10px] text-zinc-500">
                    {sugerencia.autor} · {formatearFechaHora(sugerencia.fecha)}
                  </span>
                </div>

                <p
                  className={cn(
                    "mt-1.5 text-xs text-zinc-300",
                    sugerencia.atendida && "text-zinc-500 line-through",
                  )}
                >
                  {sugerencia.texto}
                </p>

                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void alternarAtendida(sugerencia.id)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                      sugerencia.atendida
                        ? "text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
                        : "text-emerald-400 hover:bg-emerald-500/10",
                    )}
                  >
                    <CheckCircle2 className="size-3" aria-hidden />
                    {sugerencia.atendida ? "Reabrir" : "Marcar atendida"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
