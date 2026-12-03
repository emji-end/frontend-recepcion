"use client";

import { CalendarClock } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { Formulario } from "@/modules/recepcion/utils/editar-orden-formulario";

interface EditarOrdenFechasCardProps {
  formulario: Formulario;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
}

export function EditarOrdenFechasCard({ formulario, onCambiar }: EditarOrdenFechasCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <CalendarClock className="size-4 text-emerald-400" aria-hidden />
          Fechas
        </CardTitle>
        <CardDescription>Puede corregir la recepción o reprogramar la entrega.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <Field label="Fecha y hora de recepción" htmlFor="editar-fechaRecepcion">
          <Input
            id="editar-fechaRecepcion"
            type="datetime-local"
            value={formulario.fechaRecepcion}
            onChange={(evento) => onCambiar("fechaRecepcion", evento.target.value)}
          />
        </Field>
        <Field
          label="Entrega estimada"
          htmlFor="editar-fechaEntrega"
          hint="Vacía = sin fecha prometida."
        >
          <Input
            id="editar-fechaEntrega"
            type="datetime-local"
            value={formulario.fechaEntregaEstimada}
            onChange={(evento) => onCambiar("fechaEntregaEstimada", evento.target.value)}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
