"use client";

import { useState } from "react";
import { Loader2, Save, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import type { Usuario } from "@/core/domain/usuario";

interface EvaluacionTecnicaCardProps {
  orden: OrdenServicio;
  usuario: Usuario;
  onGuardada: (orden: OrdenServicio, mensaje: string) => void;
  onError: (mensaje: string | null) => void;
}

export function EvaluacionTecnicaCard({
  orden,
  usuario,
  onGuardada,
  onError,
}: EvaluacionTecnicaCardProps) {
  const [tecnico, setTecnico] = useState(
    orden.tecnicos.length > 0 ? orden.tecnicos.join(", ") : orden.tecnicoAsignado,
  );
  const [diagnostico, setDiagnostico] = useState(orden.diagnosticoObservaciones);
  const [guardandoTecnico, setGuardandoTecnico] = useState(false);
  const [guardandoDiagnostico, setGuardandoDiagnostico] = useState(false);

  async function guardarTecnico(): Promise<void> {
    setGuardandoTecnico(true);
    onError(null);
    try {
      const nombres = tecnico
        .split(",")
        .map((nombre) => nombre.trim())
        .filter(Boolean);
      const actualizada = await ordenRepository.update(
        orden.id,
        {
          tecnicoAsignado: nombres[0] ?? "",
          tecnicos: nombres,
        },
        {
          usuarioId: usuario.id,
          descripcion: "Evaluación técnica: técnicos asignados",
        },
      );
      onGuardada(actualizada, "Técnico actualizado.");
      setTecnico(actualizada.tecnicos.join(", "));
    } catch (problema) {
      onError(problema instanceof Error ? problema.message : "No se pudo asignar el técnico.");
    } finally {
      setGuardandoTecnico(false);
    }
  }

  async function guardarDiagnostico(): Promise<void> {
    setGuardandoDiagnostico(true);
    onError(null);
    try {
      const actualizada = await ordenRepository.update(
        orden.id,
        { diagnosticoObservaciones: diagnostico.trim() },
        {
          usuarioId: usuario.id,
          descripcion: "Diagnóstico técnico actualizado",
        },
      );
      onGuardada(actualizada, "Diagnóstico guardado.");
      setDiagnostico(actualizada.diagnosticoObservaciones);
    } catch (problema) {
      onError(problema instanceof Error ? problema.message : "No se pudo guardar el diagnóstico.");
    } finally {
      setGuardandoDiagnostico(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <UserRound className="size-4 text-emerald-400" aria-hidden />
          Evaluación técnica
        </CardTitle>
        <CardDescription>
          Asigne el técnico y registre el diagnóstico. Queda en el historial de la orden.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field
          label="Técnicos asignados"
          htmlFor="tecnico"
          hint="Separe varios nombres con coma."
        >
          <div className="flex gap-2">
            <Input
              id="tecnico"
              value={tecnico}
              onChange={(evento) => setTecnico(evento.target.value)}
              placeholder="Ej: Felix, Mateo"
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void guardarTecnico()}
              disabled={
                guardandoTecnico || tecnico.trim() === orden.tecnicos.join(", ")
              }
            >
              {guardandoTecnico ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Save aria-hidden />
              )}
              Guardar
            </Button>
          </div>
        </Field>

        <Field
          label="Diagnóstico / observaciones"
          htmlFor="diagnostico"
          hint="Se incluye en el mensaje de WhatsApp y en el reporte Excel."
        >
          <Textarea
            id="diagnostico"
            rows={4}
            value={diagnostico}
            onChange={(evento) => setDiagnostico(evento.target.value)}
            placeholder="Ej: Disco con sectores dañados, se recomienda cambio de SSD…"
          />
        </Field>
        <div className="flex justify-end">
          <Button
            size="sm"
            onClick={() => void guardarDiagnostico()}
            disabled={
              guardandoDiagnostico ||
              diagnostico.trim() === orden.diagnosticoObservaciones
            }
          >
            {guardandoDiagnostico ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Save aria-hidden />
            )}
            Guardar diagnóstico
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
