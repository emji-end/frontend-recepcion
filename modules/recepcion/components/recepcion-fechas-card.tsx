"use client";

import { CalendarClock, CalendarDays, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { formatearFechaHora } from "@/core/utils/tiempos";
import {
  enDias,
  hoyMismo,
  type Errores,
  type Formulario,
} from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionFechasCardProps {
  formulario: Formulario;
  errores: Errores;
  entregaHoy: boolean;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
}

export function RecepcionFechasCard({
  formulario,
  errores,
  entregaHoy,
  onCambiar,
}: RecepcionFechasCardProps) {
  return (
    <Card className="border-emerald-500/25 bg-emerald-500/[0.03]">
      <CardContent className="pt-4 pb-4 space-y-3">
        {/* Título compacto */}
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 text-emerald-400" aria-hidden />
          <h3 className="text-sm font-medium text-zinc-100">Fechas de recepción y entrega</h3>
        </div>

        {/* Campos de fecha */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Fecha y hora de recepción"
            htmlFor="fechaRecepcion"
            required
            error={errores.fechaRecepcion}
          >
            <Input
              id="fechaRecepcion"
              type="datetime-local"
              value={formulario.fechaRecepcion}
              onChange={(evento) => onCambiar("fechaRecepcion", evento.target.value)}
            />
          </Field>

          <Field
            label="Fecha y hora de entrega estimada"
            htmlFor="fechaEntregaEstimada"
            error={errores.fechaEntregaEstimada}
          >
            <Input
              id="fechaEntregaEstimada"
              type="datetime-local"
              value={formulario.fechaEntregaEstimada}
              onChange={(evento) => onCambiar("fechaEntregaEstimada", evento.target.value)}
            />
          </Field>
        </div>

        {/* Atajos + resumen en una sola línea */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
            <Clock className="size-3" aria-hidden />
            Atajos
          </span>

          <Button
            type="button"
            variant={entregaHoy ? "default" : "outline"}
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => onCambiar("fechaEntregaEstimada", hoyMismo())}
          >
            <CalendarDays className="size-3.5" aria-hidden />
            Hoy
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => onCambiar("fechaEntregaEstimada", enDias(1))}
          >
            Mañana
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => onCambiar("fechaEntregaEstimada", enDias(2))}
          >
            +2 días
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs"
            onClick={() => onCambiar("fechaEntregaEstimada", "")}
          >
            Sin fecha
          </Button>

          {/* Resumen a la derecha */}
          {formulario.fechaEntregaEstimada && (
            <div className="ml-auto flex items-center gap-2 text-[11px] text-zinc-400">
              <Badge variant={entregaHoy ? "success" : "neutral"} className="h-5 px-1.5 text-[10px]">
                {entregaHoy ? "Hoy" : "Prometida"}
              </Badge>
              <span>
                {formatearFechaHora(new Date(formulario.fechaEntregaEstimada).toISOString())}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}