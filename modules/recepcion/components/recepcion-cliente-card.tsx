"use client";

import { UserRound } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ClienteSugerencias } from "@/modules/clientes/components/cliente-sugerencias";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";
import type {
  Errores,
  Formulario,
} from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionClienteCardProps {
  formulario: Formulario;
  errores: Errores;
  sugerencias: ClienteResumen[];
  vinculado: ClienteResumen | null;
  buscandoCliente: boolean;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  onVincular: (cliente: ClienteResumen) => void;
  onDesvincular: () => void;
}

export function RecepcionClienteCard({
  formulario,
  errores,
  sugerencias,
  vinculado,
  buscandoCliente,
  onCambiar,
  onVincular,
  onDesvincular,
}: RecepcionClienteCardProps) {
  return (
    <Card className="h-full">
      <CardContent className="pt-4 pb-4 space-y-3">
        {/* Título compacto */}
        <div className="flex items-center gap-2">
          <UserRound className="size-4 text-emerald-400" aria-hidden />
          <h3 className="text-sm font-medium text-zinc-100">Cliente</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Nombre del cliente"
            htmlFor="clienteNombre"
            required
            error={errores.clienteNombre}
          >
            <Input
              id="clienteNombre"
              placeholder="Nombre y apellido"
              value={formulario.clienteNombre}
              onChange={(evento) => onCambiar("clienteNombre", evento.target.value)}
            />
          </Field>

          <Field
            label="Celular"
            htmlFor="clienteCelular"
            required
            error={errores.clienteCelular}
            hint="Se añade 591 automáticamente"
          >
            <Input
              id="clienteCelular"
              inputMode="tel"
              placeholder="71234567"
              value={formulario.clienteCelular}
              onChange={(evento) => onCambiar("clienteCelular", evento.target.value)}
            />
          </Field>
        </div>

        <ClienteSugerencias
          sugerencias={sugerencias}
          vinculado={vinculado}
          onVincular={onVincular}
          onDesvincular={onDesvincular}
          buscando={buscandoCliente}
        />
      </CardContent>
    </Card>
  );
}