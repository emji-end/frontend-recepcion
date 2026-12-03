"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Cpu, Wrench } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { CategoriaEquipo, TipoEquipo } from "@/core/domain/equipo";
import {
  EspecificacionesEquipo,
  type CampoEspecificacion,
} from "@/modules/equipos/components/especificaciones-equipo";
import { SelectorTipoEquipo } from "@/modules/equipos/components/selector-tipo-equipo";
import type { Formulario } from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionEquipoCardProps {
  formulario: Formulario;
  categoria: CategoriaEquipo;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  onCambiarEspecificacion: (campo: CampoEspecificacion, valor: string) => void;
  onElegirTipoEquipo: (tipo: TipoEquipo) => void;
}

export function RecepcionEquipoCard({
  formulario,
  categoria,
  onCambiar,
  onCambiarEspecificacion,
  onElegirTipoEquipo,
}: RecepcionEquipoCardProps) {
  const [mostrarSpecs, setMostrarSpecs] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Wrench className="size-4 text-emerald-400" aria-hidden />
          Datos del equipo
        </CardTitle>
        <CardDescription>
          Identifica el dispositivo y registra qué elementos deja el cliente.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="¿Qué equipo es?" htmlFor="equipoTipo">
            <SelectorTipoEquipo
              id="equipoTipo"
              value={formulario.equipoTipo}
              etiquetaActual={formulario.equipoTipoEtiqueta}
              onChange={onElegirTipoEquipo}
            />
          </Field>

          <Field label="Marca" htmlFor="marca">
            <Input
              id="marca"
              placeholder="Ej. Lenovo, HP, Epson..."
              value={formulario.marca}
              onChange={(evento) => onCambiar("marca", evento.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Modelo" htmlFor="modelo">
            <Input
              id="modelo"
              placeholder="Ej. IdeaPad 3, LaserJet Pro..."
              value={formulario.modelo}
              onChange={(evento) => onCambiar("modelo", evento.target.value)}
            />
          </Field>

          <Field label="Número de serie (S/N)" htmlFor="numeroSerie">
            <Input
              id="numeroSerie"
              placeholder="Opcional — útil para garantía"
              value={formulario.numeroSerie}
              onChange={(evento) => onCambiar("numeroSerie", evento.target.value)}
            />
          </Field>
        </div>

        {/* Desplegable sin borde blanco al abrir o enfocar */}
        <div className="overflow-hidden rounded-md border border-border/60 bg-background/40 ring-0 outline-none focus-within:ring-0 focus-within:outline-none">
          <button
            type="button"
            onClick={() => setMostrarSpecs((prev) => !prev)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium tracking-wide text-muted-foreground ring-0 shadow-none outline-none transition-colors hover:bg-muted/30 hover:text-foreground focus:ring-0 focus:shadow-none focus:outline-none focus-visible:ring-0 focus-visible:shadow-none focus-visible:outline-none"
          >
            <span className="flex items-center gap-2">
              <Cpu className="size-4 text-emerald-400" aria-hidden />
              Especificaciones técnicas (RAM, disco, etc.)
            </span>
            {mostrarSpecs ? (
              <ChevronUp className="size-4 shrink-0" aria-hidden />
            ) : (
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            )}
          </button>

          {mostrarSpecs && (
            <div className="border-t border-border/60 p-3.5">
              <EspecificacionesEquipo
                categoria={categoria}
                valores={formulario.especificaciones}
                onCambio={onCambiarEspecificacion}
                idPrefix="recepcion"
              />
            </div>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label={categoria === "IMPRESORA" ? "Cables y bandejas" : "Accesorios incluidos"}
            htmlFor="accesorios"
          >
            <Input
              id="accesorios"
              placeholder="Cargador, bolso, mouse..."
              value={formulario.accesorios}
              onChange={(evento) => onCambiar("accesorios", evento.target.value)}
            />
          </Field>

          <Field label="Ubicación en taller" htmlFor="ubicacion">
            <Input
              id="ubicacion"
              placeholder="Ej. Estante B - Nivel 2"
              value={formulario.ubicacion}
              onChange={(evento) => onCambiar("ubicacion", evento.target.value)}
            />
          </Field>
        </div>
      </CardContent>
    </Card>
  );
}