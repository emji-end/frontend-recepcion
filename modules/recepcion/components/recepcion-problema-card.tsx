"use client";

import { CheckCircle2 } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  Errores,
  Formulario,
} from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionProblemaCardProps {
  formulario: Formulario;
  errores: Errores;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
}

export function RecepcionProblemaCard({
  formulario,
  errores,
  onCambiar,
}: RecepcionProblemaCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <CheckCircle2 className="size-4 text-emerald-400" aria-hidden />
          Recepción y problema reportado
        </CardTitle>
        <CardDescription>
          Lo que el cliente declara al dejar el equipo. El diagnóstico se completa después.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        <Field label="N° Servicio" htmlFor="numeroServicio" required error={errores.numeroServicio}>
          <Input
            id="numeroServicio"
            inputMode="numeric"
            placeholder="0045"
            value={formulario.numeroServicio}
            onChange={(evento) => onCambiar("numeroServicio", evento.target.value)}
          />
        </Field>

        <Field
          label="Técnico asignado (opcional)"
          htmlFor="tecnicoAsignado"
          hint="Puede asignarlo ahora o después en el detalle."
        >
          <Input
            id="tecnicoAsignado"
            placeholder="Nombre del técnico"
            value={formulario.tecnicoAsignado}
            onChange={(evento) => onCambiar("tecnicoAsignado", evento.target.value)}
          />
        </Field>

        <Field
          label="Problema reportado"
          htmlFor="reporteProblema"
          required
          error={errores.reporteProblema}
          className="md:col-span-2"
        >
          <Textarea
            id="reporteProblema"
            rows={3}
            placeholder="El cliente indica que el equipo no enciende, se apaga solo…"
            value={formulario.reporteProblema}
            onChange={(evento) => onCambiar("reporteProblema", evento.target.value)}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
