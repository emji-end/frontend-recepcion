"use client";

import { Check, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ETIQUETA_MANO_OBRA,
  formatearBs,
  MODOS_MANO_OBRA,
  type ItemServicio,
  type ModoManoObra,
} from "@/core/domain/orden";
import type {
  DesgloseItem,
  EdicionItem,
} from "@/modules/diagnostico/utils/cotizador";

interface CotizadorEdicionItemProps {
  item: ItemServicio;
  edicion: EdicionItem;
  previewEdicion: DesgloseItem | null;
  onCambiarEdicion: (actualizador: (previo: EdicionItem | null) => EdicionItem | null) => void;
  onCerrarEdicion: () => void;
  onAplicar: () => void;
}

export function CotizadorEdicionItem({
  item,
  edicion,
  previewEdicion,
  onCambiarEdicion,
  onCerrarEdicion,
  onAplicar,
}: CotizadorEdicionItemProps) {
  return (
    <div className="mt-3 space-y-3 rounded-lg border border-zinc-700 bg-zinc-900 p-3.5">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span className="font-semibold text-zinc-200">Editar línea</span>
        {previewEdicion && (
          <span className="font-mono">
            M.O.: {formatearBs(previewEdicion.manoObraBs)} · Ins.:{" "}
            {formatearBs(previewEdicion.insumoBs)}
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="Precio (Bs.)" htmlFor={`precio-${item.id}`}>
          <Input
            id={`precio-${item.id}`}
            inputMode="decimal"
            value={edicion.precio}
            onChange={(e) =>
              onCambiarEdicion((prev) =>
                prev ? { ...prev, precio: e.target.value } : prev,
              )
            }
            className="h-9 border-zinc-700 bg-zinc-950 font-mono text-sm"
          />
        </Field>

        <Field label="Modo" htmlFor={`modo-${item.id}`}>
          <Select
            id={`modo-${item.id}`}
            value={edicion.modo}
            onChange={(e) =>
              onCambiarEdicion((prev) =>
                prev
                  ? {
                      ...prev,
                      modo: e.target.value as ModoManoObra,
                      valor: "",
                    }
                  : prev,
              )
            }
            className="h-9 border-zinc-700 bg-zinc-950 text-sm"
          >
            {MODOS_MANO_OBRA.map((op) => (
              <option key={op} value={op}>
                {ETIQUETA_MANO_OBRA[op]}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label={edicion.modo === "PORCENTAJE" ? "Valor (%)" : "Valor (Bs.)"}
          htmlFor={`valor-${item.id}`}
        >
          <Input
            id={`valor-${item.id}`}
            inputMode="decimal"
            value={edicion.valor}
            disabled={edicion.modo === "SIN_DESGLOSE"}
            onChange={(e) =>
              onCambiarEdicion((prev) =>
                prev ? { ...prev, valor: e.target.value } : prev,
              )
            }
            className="h-9 border-zinc-700 bg-zinc-950 font-mono text-sm"
          />
        </Field>

        <div className="flex items-end gap-2">
          <Button size="sm" onClick={onAplicar} className="h-9 flex-1 text-sm">
            <Check className="size-3.5" />
            Aplicar
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={onCerrarEdicion}
            className="size-9"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
