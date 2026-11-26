"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Lock, Save } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { META_ROL } from "@/core/domain/usuario";
import type { OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFechaHora } from "@/core/utils/tiempos";
import { useRol } from "@/modules/taller/hooks/use-rol";

interface SolucionProblemaProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

/**
 * MÓDULO INTERNO: documenta la causa raíz y el trabajo técnico realizado.
 * No se incluye en mensajes de WhatsApp ni en documentos para el cliente.
 */
export function SolucionProblema({ orden, onActualizada }: SolucionProblemaProps) {
  const rol = useRol();
  const [causaRaiz, setCausaRaiz] = useState(orden.solucionProblema.causaRaiz);
  const [trabajoRealizado, setTrabajoRealizado] = useState(
    orden.solucionProblema.trabajoRealizado,
  );
  const [repuestosUsados, setRepuestosUsados] = useState(orden.solucionProblema.repuestosUsados);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const sinCambios =
    causaRaiz.trim() === orden.solucionProblema.causaRaiz &&
    trabajoRealizado.trim() === orden.solucionProblema.trabajoRealizado &&
    repuestosUsados.trim() === orden.solucionProblema.repuestosUsados;

  async function guardar(): Promise<void> {
    setGuardando(true);
    setError(null);
    setAviso(null);
    try {
      const actualizada = await ordenRepository.actualizarSolucion(
        orden.id,
        {
          causaRaiz,
          trabajoRealizado,
          repuestosUsados,
          actualizadoEn: orden.solucionProblema.actualizadoEn,
          actualizadoPor: orden.solucionProblema.actualizadoPor,
        },
        META_ROL[rol].etiqueta,
      );
      onActualizada(actualizada);
      setAviso("Solución guardada en el registro interno.");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar la solución.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>
            <CheckCircle2 className="size-4 text-emerald-400" aria-hidden />
            Solución del problema
          </CardTitle>
          <CardDescription>
            Qué falló y cómo se resolvió. Información de taller, no se muestra al cliente.
          </CardDescription>
        </div>
        <Badge variant="warning" className="shrink-0">
          <Lock className="size-3" aria-hidden />
          Solo personal
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <Field
          label="Causa raíz"
          htmlFor={`causaRaiz-${orden.id}`}
          hint="Ej: disco con sectores dañados por cortes de energía."
        >
          <Input
            id={`causaRaiz-${orden.id}`}
            value={causaRaiz}
            onChange={(evento) => setCausaRaiz(evento.target.value)}
            placeholder="Origen técnico de la falla"
          />
        </Field>

        <Field
          label="Trabajo realizado"
          htmlFor={`trabajoRealizado-${orden.id}`}
          hint="Pasos, pruebas y verificaciones hechas por el técnico."
        >
          <Textarea
            id={`trabajoRealizado-${orden.id}`}
            rows={3}
            value={trabajoRealizado}
            onChange={(evento) => setTrabajoRealizado(evento.target.value)}
            placeholder="Ej: clonación de disco a SSD, instalación de drivers y prueba de 2 h…"
          />
        </Field>

        <Field
          label="Repuestos usados"
          htmlFor={`repuestosUsados-${orden.id}`}
          hint="Opcional: modelo y cantidad."
        >
          <Input
            id={`repuestosUsados-${orden.id}`}
            value={repuestosUsados}
            onChange={(evento) => setRepuestosUsados(evento.target.value)}
            placeholder="Ej: SSD Kingston 480 GB x1"
          />
        </Field>

        {error ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        ) : null}
        {aviso ? (
          <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {aviso}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] text-zinc-500">
            {orden.solucionProblema.actualizadoEn
              ? `Última actualización: ${formatearFechaHora(
                  orden.solucionProblema.actualizadoEn,
                )} · ${orden.solucionProblema.actualizadoPor ?? "—"}`
              : "Aún sin registrar."}
          </p>
          <Button
            size="sm"
            onClick={() => void guardar()}
            disabled={guardando || sinCambios}
          >
            {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {guardando ? "Guardando…" : "Guardar solución"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
