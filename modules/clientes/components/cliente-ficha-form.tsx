"use client";

import { useState } from "react";
import { Loader2, Save, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Cliente } from "@/core/domain/cliente";
import { clienteRepository } from "@/core/repositories/local-cliente.repository";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";

interface ClienteFichaFormProps {
  cliente: ClienteResumen;
  onActualizado: (cliente: Cliente) => void;
  onGuardada: () => void;
  onCancelar: () => void;
  onError: (mensaje: string | null) => void;
}

export function ClienteFichaForm({
  cliente,
  onActualizado,
  onGuardada,
  onCancelar,
  onError,
}: ClienteFichaFormProps) {
  const [nombre, setNombre] = useState(cliente.nombre);
  const [celular, setCelular] = useState(cliente.celular);
  const [notas, setNotas] = useState(cliente.notas);
  const [guardando, setGuardando] = useState(false);

  async function guardar(): Promise<void> {
    if (nombre.trim().length < 3) {
      onError("Ingrese el nombre completo del cliente.");
      return;
    }
    if (celular.replace(/\D/g, "").length < 7) {
      onError("Ingrese un celular válido (mínimo 7 dígitos).");
      return;
    }

    setGuardando(true);
    onError(null);
    try {
      const actualizado = cliente.registrado
        ? await clienteRepository.actualizar(cliente.id, { nombre, celular, notas })
        : await clienteRepository.guardar({
            id: cliente.id,
            nombre,
            celular,
            celularNormalizado: cliente.celularNormalizado,
            notas,
            creadoEn: cliente.creadoEn,
            actualizadoEn: new Date().toISOString(),
          });
      onActualizado(actualizado);
      onGuardada();
    } catch (problema) {
      onError(
        problema instanceof Error ? problema.message : "No se pudo guardar la ficha del cliente.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la ficha</CardTitle>
        <CardDescription>
          Estos datos se usan en recepciones, avisos de WhatsApp y reportes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="cliente-nombre" required>
            <Input
              id="cliente-nombre"
              value={nombre}
              onChange={(evento) => setNombre(evento.target.value)}
            />
          </Field>
          <Field label="Celular" htmlFor="cliente-celular" required>
            <Input
              id="cliente-celular"
              inputMode="tel"
              value={celular}
              onChange={(evento) => setCelular(evento.target.value)}
            />
          </Field>
        </div>
        <Field
          label="Notas internas"
          htmlFor="cliente-notas"
          hint="Preferencias, acuerdos, historial de contacto."
        >
          <Textarea
            id="cliente-notas"
            rows={3}
            value={notas}
            onChange={(evento) => setNotas(evento.target.value)}
            placeholder="Ej: prefiere que le avisen por WhatsApp después de las 18:00…"
          />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancelar} disabled={guardando}>
            <X aria-hidden />
            Cancelar
          </Button>
          <Button size="sm" onClick={() => void guardar()} disabled={guardando}>
            {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {guardando ? "Guardando…" : "Guardar ficha"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
