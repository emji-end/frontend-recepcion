"use client";

import { Wrench } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CategoriaEquipo, TipoEquipo } from "@/core/domain/equipo";
import {
  EspecificacionesEquipo,
  type CampoEspecificacion,
} from "@/modules/equipos/components/especificaciones-equipo";
import { SelectorTipoEquipo } from "@/modules/equipos/components/selector-tipo-equipo";
import type { Formulario } from "@/modules/recepcion/utils/editar-orden-formulario";

interface EditarOrdenEquipoCardProps {
  formulario: Formulario;
  categoria: CategoriaEquipo;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  onCambiarEspecificacion: (campo: CampoEspecificacion, valor: string) => void;
  onElegirTipoEquipo: (tipo: TipoEquipo) => void;
}

export function EditarOrdenEquipoCard({
  formulario,
  categoria,
  onCambiar,
  onCambiarEspecificacion,
  onElegirTipoEquipo,
}: EditarOrdenEquipoCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Wrench className="size-4 text-emerald-400" aria-hidden />
          Equipo y especificaciones
        </CardTitle>
        <CardDescription>
          Tipo, marca, serie, accesorios y campos técnicos según la categoría.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Tipo de equipo" htmlFor="editar-equipoTipo">
            <SelectorTipoEquipo
              id="editar-equipoTipo"
              value={formulario.equipoTipo}
              etiquetaActual={formulario.equipoTipoEtiqueta}
              onChange={onElegirTipoEquipo}
            />
          </Field>
          <Field label="Detalle corto" htmlFor="editar-equipoDetalle">
            <Input
              id="editar-equipoDetalle"
              value={formulario.equipoDetalle}
              onChange={(evento) => onCambiar("equipoDetalle", evento.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Marca" htmlFor="editar-marca">
            <Input
              id="editar-marca"
              value={formulario.marca}
              onChange={(evento) => onCambiar("marca", evento.target.value)}
            />
          </Field>
          <Field label="Modelo" htmlFor="editar-modelo">
            <Input
              id="editar-modelo"
              value={formulario.modelo}
              onChange={(evento) => onCambiar("modelo", evento.target.value)}
            />
          </Field>
          <Field label="N° de serie" htmlFor="editar-serie">
            <Input
              id="editar-serie"
              value={formulario.numeroSerie}
              onChange={(evento) => onCambiar("numeroSerie", evento.target.value)}
            />
          </Field>
        </div>

        <EspecificacionesEquipo
          categoria={categoria}
          valores={formulario.especificaciones}
          onCambio={onCambiarEspecificacion}
          idPrefix="editar"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={categoria === "IMPRESORA" ? "Accesorios / cables" : "Accesorios"}
            htmlFor="editar-accesorios"
          >
            <Input
              id="editar-accesorios"
              value={formulario.accesorios}
              onChange={(evento) => onCambiar("accesorios", evento.target.value)}
            />
          </Field>
          <Field label="Ubicación física" htmlFor="editar-ubicacion">
            <Input
              id="editar-ubicacion"
              value={formulario.ubicacion}
              onChange={(evento) => onCambiar("ubicacion", evento.target.value)}
            />
          </Field>
        </div>

        <Field label="Problema reportado" htmlFor="editar-problema">
          <Textarea
            id="editar-problema"
            rows={3}
            value={formulario.reporteProblema}
            onChange={(evento) => onCambiar("reporteProblema", evento.target.value)}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
