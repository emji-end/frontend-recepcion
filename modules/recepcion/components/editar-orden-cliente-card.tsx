"use client";

import { UserRound } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { Formulario } from "@/modules/recepcion/utils/editar-orden-formulario";

interface EditarOrdenClienteCardProps {
  formulario: Formulario;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
}

export function EditarOrdenClienteCard({
  formulario,
  onCambiar,
}: EditarOrdenClienteCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <UserRound className="size-4 text-emerald-400" aria-hidden />
          Cliente y N° de servicio
        </CardTitle>
        <CardDescription>
          Si el cliente ya existe, los datos también se actualizan en su ficha.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        <Field label="N° Servicio" htmlFor="editar-numero">
          <Input
            id="editar-numero"
            value={formulario.numeroServicio}
            onChange={(evento) => onCambiar("numeroServicio", evento.target.value)}
          />
        </Field>
        <Field label="Cliente" htmlFor="editar-cliente">
          <Input
            id="editar-cliente"
            value={formulario.clienteNombre}
            onChange={(evento) => onCambiar("clienteNombre", evento.target.value)}
          />
        </Field>
        <Field label="Celular" htmlFor="editar-celular">
          <Input
            id="editar-celular"
            inputMode="tel"
            value={formulario.clienteCelular}
            onChange={(evento) => onCambiar("clienteCelular", evento.target.value)}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
