"use client";

import { Wrench } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { CategoriaEquipo, TipoEquipo } from "@/core/domain/equipo";
import { SelectorTipoEquipo } from "@/modules/equipos/components/selector-tipo-equipo";
import type { Formulario } from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionEquipoCardProps {
  formulario: Formulario;
  categoria: CategoriaEquipo;
  onCambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  onElegirTipoEquipo: (tipo: TipoEquipo) => void;
}

export function RecepcionEquipoCard({
  formulario,
  categoria,
  onCambiar,
  onElegirTipoEquipo,
}: RecepcionEquipoCardProps) {
  return (
    <Card className="h-full">
      <CardContent className="space-y-3 pb-4 pt-4">
        <div className="flex items-center gap-2">
          <Wrench className="size-4 text-emerald-400" aria-hidden />
          <h3 className="text-sm font-medium text-zinc-100">Datos del equipo</h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="¿Qué equipo es?" htmlFor="equipoTipo">
            <SelectorTipoEquipo
              id="equipoTipo"
              value={formulario.equipoTipo}
              etiquetaActual={formulario.equipoTipoEtiqueta}
              onChange={onElegirTipoEquipo}
            />
          </Field>

          <Field label="Detalle corto" htmlFor="equipoDetalle">
            <Input
              id="equipoDetalle"
              placeholder="Ej. Carcasa rayada, sin batería..."
              value={formulario.equipoDetalle}
              onChange={(evento) => onCambiar("equipoDetalle", evento.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Marca" htmlFor="marca">
            <Input
              id="marca"
              placeholder="Ej. Lenovo, HP, Epson..."
              value={formulario.marca}
              onChange={(evento) => onCambiar("marca", evento.target.value)}
            />
          </Field>

          <Field label="Modelo" htmlFor="modelo">
            <Input
              id="modelo"
              placeholder="Ej. IdeaPad 3..."
              value={formulario.modelo}
              onChange={(evento) => onCambiar("modelo", evento.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Número de serie" htmlFor="numeroSerie">
            <Input
              id="numeroSerie"
              placeholder="Opcional"
              value={formulario.numeroSerie}
              onChange={(evento) => onCambiar("numeroSerie", evento.target.value)}
            />
          </Field>

          <Field
            label={categoria === "IMPRESORA" ? "Cables y bandejas" : "Accesorios"}
            htmlFor="accesorios"
          >
            <Input
              id="accesorios"
              placeholder="Cargador, bolso..."
              value={formulario.accesorios}
              onChange={(evento) => onCambiar("accesorios", evento.target.value)}
            />
          </Field>
        </div>

        <Field label="Ubicación en taller" htmlFor="ubicacion">
          <Input
            id="ubicacion"
            placeholder="Estante B - Nivel 2"
            value={formulario.ubicacion}
            onChange={(evento) => onCambiar("ubicacion", evento.target.value)}
          />
        </Field>
      </CardContent>
    </Card>
  );
}