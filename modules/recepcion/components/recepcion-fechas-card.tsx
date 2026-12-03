"use client";

import { CalendarClock, CalendarDays, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
      <CardHeader>
        <CardTitle>
          <CalendarClock className="size-4 text-emerald-400" aria-hidden />
          Fechas de recepción y entrega
        </CardTitle>
        <CardDescription>
          La recepción arranca el control de tiempos. Por defecto es ahora, pero puede editarla si
          la boleta es de otro momento.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Fecha y hora de recepción"
            htmlFor="fechaRecepcion"
            required
            error={errores.fechaRecepcion}
            hint="Se usa para calcular el tiempo en taller y las alertas de SLA."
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
            hint="Puede quedar vacía si todavía no hay fecha prometida."
          >
            <Input
              id="fechaEntregaEstimada"
              type="datetime-local"
              value={formulario.fechaEntregaEstimada}
              onChange={(evento) => onCambiar("fechaEntregaEstimada", evento.target.value)}
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            <Clock className="size-3" aria-hidden />
            Atajos
          </span>
          <Button
            type="button"
            variant={entregaHoy ? "default" : "outline"}
            size="sm"
            onClick={() => onCambiar("fechaEntregaEstimada", hoyMismo())}
          >
            <CalendarDays aria-hidden />
            Hoy mismo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCambiar("fechaEntregaEstimada", enDias(1))}
          >
            Mañana
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onCambiar("fechaEntregaEstimada", enDias(2))}
          >
            +2 días
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onCambiar("fechaEntregaEstimada", "")}
          >
            Sin fecha
          </Button>
        </div>

        {formulario.fechaEntregaEstimada ? (
          <p className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
            <Badge variant={entregaHoy ? "success" : "neutral"}>
              {entregaHoy ? "Entrega hoy" : "Entrega prometida"}
            </Badge>
            {formatearFechaHora(new Date(formulario.fechaEntregaEstimada).toISOString())}
            <span className="text-zinc-600">·</span>
            Recepción {formulario.fechaRecepcion
              ? formatearFechaHora(new Date(formulario.fechaRecepcion).toISOString())
              : "—"}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
