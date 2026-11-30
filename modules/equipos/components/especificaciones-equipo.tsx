"use client";

import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { META_CATEGORIA_EQUIPO, type CategoriaEquipo } from "@/core/domain/equipo";

export interface EspecificacionesEquipoValores {
  ram: string;
  procesador: string;
  almacenamiento: string;
  tipoImpresora: string;
  estadoConsumible: string;
  observacionesEquipo: string;
}

export const ESPECIFICACIONES_VACIAS: EspecificacionesEquipoValores = {
  ram: "",
  procesador: "",
  almacenamiento: "",
  tipoImpresora: "",
  estadoConsumible: "",
  observacionesEquipo: "",
};

export type CampoEspecificacion = keyof EspecificacionesEquipoValores;

export const TIPOS_IMPRESORA = [
  "Tinta / Sistema continuo",
  "Láser",
  "Térmica",
  "Matricial",
  "Otro / no definido",
] as const;

export const OPCIONES_RAM = ["2 GB", "4 GB", "8 GB", "12 GB", "16 GB", "32 GB", "64 GB"] as const;

export const OPCIONES_ALMACENAMIENTO = [
  "HDD mecánico",
  "SSD SATA",
  "SSD NVMe",
  "eMMC",
  "Disco externo",
] as const;

interface EspecificacionesEquipoProps {
  categoria: CategoriaEquipo;
  valores: EspecificacionesEquipoValores;
  onCambio: (campo: CampoEspecificacion, valor: string) => void;
  idPrefix: string;
}

/**
 * Campos técnicos según la categoría del equipo:
 * - COMPUTO: RAM, procesador y almacenamiento.
 * - IMPRESORA: tipo y estado de cabezal/tóner.
 * - GENERAL: solo las observaciones.
 */
export function EspecificacionesEquipo({
  categoria,
  valores,
  onCambio,
  idPrefix,
}: EspecificacionesEquipoProps) {
  const esComputo = categoria === "COMPUTO";
  const esImpresora = categoria === "IMPRESORA";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          Especificaciones · {META_CATEGORIA_EQUIPO[categoria].etiqueta}
        </p>
        <span className="text-[10px] text-zinc-600">{META_CATEGORIA_EQUIPO[categoria].descripcion}</span>
      </div>

      {esComputo ? (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="RAM" htmlFor={`${idPrefix}-ram`}>
            <Input
              id={`${idPrefix}-ram`}
              list={`${idPrefix}-ram-opciones`}
              value={valores.ram}
              onChange={(evento) => onCambio("ram", evento.target.value)}
              placeholder="Ej: 8 GB"
            />
            <datalist id={`${idPrefix}-ram-opciones`}>
              {OPCIONES_RAM.map((opcion) => (
                <option key={opcion} value={opcion} />
              ))}
            </datalist>
          </Field>

          <Field label="Procesador" htmlFor={`${idPrefix}-procesador`}>
            <Input
              id={`${idPrefix}-procesador`}
              value={valores.procesador}
              onChange={(evento) => onCambio("procesador", evento.target.value)}
              placeholder="Ej: Intel Core i5-1135G7"
            />
          </Field>

          <Field label="Almacenamiento / Disco" htmlFor={`${idPrefix}-almacenamiento`}>
            <Input
              id={`${idPrefix}-almacenamiento`}
              list={`${idPrefix}-almacenamiento-opciones`}
              value={valores.almacenamiento}
              onChange={(evento) => onCambio("almacenamiento", evento.target.value)}
              placeholder="Ej: SSD 480 GB"
            />
            <datalist id={`${idPrefix}-almacenamiento-opciones`}>
              {OPCIONES_ALMACENAMIENTO.map((opcion) => (
                <option key={opcion} value={opcion} />
              ))}
            </datalist>
          </Field>
        </div>
      ) : null}

      {esImpresora ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tipo de impresora" htmlFor={`${idPrefix}-tipo-impresora`}>
            <Select
              id={`${idPrefix}-tipo-impresora`}
              value={valores.tipoImpresora}
              onChange={(evento) => onCambio("tipoImpresora", evento.target.value)}
            >
              <option value="">Seleccione…</option>
              {TIPOS_IMPRESORA.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Estado cabezal / tóner"
            htmlFor={`${idPrefix}-estado-consumible`}
            hint="Ej: cabezal limpio, tóner al 30 %, cartucho seco."
          >
            <Input
              id={`${idPrefix}-estado-consumible`}
              value={valores.estadoConsumible}
              onChange={(evento) => onCambio("estadoConsumible", evento.target.value)}
              placeholder="Estado del consumible o cabezal"
            />
          </Field>
        </div>
      ) : null}

      <Field
        label={
          esImpresora
            ? "Observaciones del equipo"
            : esComputo
              ? "Observaciones / detalles no estándar"
              : "Especificaciones / observaciones del equipo"
        }
        htmlFor={`${idPrefix}-observaciones-equipo`}
        hint={
          esComputo
            ? "Ej: disco mecánico lento, bisagras flojas, batería dura 20 min, teclado con teclas fallando."
            : esImpresora
              ? "Ej: atascos de papel, rodillos gastados, imprime con líneas, bandeja rota."
              : "Cualquier detalle físico o funcional relevante para el diagnóstico."
        }
      >
        <Textarea
          id={`${idPrefix}-observaciones-equipo`}
          rows={2}
          value={valores.observacionesEquipo}
          onChange={(evento) => onCambio("observacionesEquipo", evento.target.value)}
          placeholder="Detalles que no entran en los campos anteriores…"
        />
      </Field>
    </div>
  );
}
