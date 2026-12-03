"use client";

import { Calculator, Plus, Tags } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/components/ui/utils";
import { precioSugerido, type TarifaItem } from "@/core/domain/tarifario";
import {
  ETIQUETA_ITEM,
  formatearBs,
  MODOS_MANO_OBRA,
  TIPOS_ITEM,
  type ModoManoObra,
  type TipoItemServicio,
} from "@/core/domain/orden";
import {
  ESTILO_BOTON_TIPO,
  ETIQUETA_MODO,
  type DesgloseItem,
} from "@/modules/diagnostico/utils/cotizador";

interface CotizadorNuevoConceptoProps {
  tipo: TipoItemServicio;
  catalogo: TarifaItem[];
  catalogoId: string;
  descripcion: string;
  precio: string;
  valor: string;
  modo: ModoManoObra;
  preview: DesgloseItem;
  error: string | null;
  onCambiarTipo: (tipo: TipoItemServicio) => void;
  onCargarCatalogo: (id: string) => void;
  onCambiarDescripcion: (valor: string) => void;
  onCambiarPrecio: (valor: string) => void;
  onCambiarValor: (valor: string) => void;
  onElegirModo: (modo: ModoManoObra) => void;
  onAgregar: () => void;
}

export function CotizadorNuevoConcepto({
  tipo,
  catalogo,
  catalogoId,
  descripcion,
  precio,
  valor,
  modo,
  preview,
  error,
  onCambiarTipo,
  onCargarCatalogo,
  onCambiarDescripcion,
  onCambiarPrecio,
  onCambiarValor,
  onElegirModo,
  onAgregar,
}: CotizadorNuevoConceptoProps) {
  return (
    <div className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Calculator className="size-4 text-emerald-400" />
          Nuevo concepto
        </span>

        <div className="flex items-center gap-2 sm:w-80">
          <Tags className="size-4 shrink-0 text-zinc-500" />
          <Select
            value={catalogoId}
            onChange={(e) => onCargarCatalogo(e.target.value)}
            className="h-9 border-zinc-800 bg-zinc-900 text-sm"
          >
            <option value="">Tarifario...</option>
            {catalogo.map((item) => (
              <option key={item.id} value={item.id}>
                {item.categoria} · {item.nombre} ({formatearBs(precioSugerido(item))})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Tipo como botones */}
      <div>
        <label className="mb-2 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          Tipo de concepto
        </label>
        <div className="flex flex-wrap gap-2">
          {TIPOS_ITEM.map((opcion) => (
            <button
              key={opcion}
              type="button"
              onClick={() => onCambiarTipo(opcion)}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm font-semibold transition-all",
                tipo === opcion
                  ? ESTILO_BOTON_TIPO[opcion]
                  : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200",
              )}
            >
              {ETIQUETA_ITEM[opcion]}
            </button>
          ))}
        </div>
      </div>

      {/* Descripción + Precio */}
      <div className="grid gap-3 sm:grid-cols-12">
        <div className="sm:col-span-8">
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Descripción
          </label>
          <Input
            placeholder="Ej. Mantenimiento preventivo, SSD 480GB..."
            value={descripcion}
            onChange={(e) => onCambiarDescripcion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onAgregar())}
            className="h-10 border-zinc-800 bg-zinc-900 text-sm"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Precio total (Bs.)
          </label>
          <Input
            inputMode="decimal"
            placeholder="0.00"
            value={precio}
            onChange={(e) => onCambiarPrecio(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onAgregar())}
            className="h-10 border-zinc-800 bg-zinc-900 font-mono text-sm"
          />
        </div>
      </div>

      {/* Mano de obra */}
      <div className="rounded-lg border border-zinc-800/80 bg-zinc-900/40 p-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Desglose de mano de obra
          </span>
          <span className="font-mono text-xs text-zinc-400">
            M.O. <strong className="text-zinc-100">{formatearBs(preview.manoObraBs)}</strong>
            {" · "}
            Ins. <strong className="text-zinc-100">{formatearBs(preview.insumoBs)}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-zinc-700 bg-zinc-950 p-1">
            {MODOS_MANO_OBRA.map((opcion) => (
              <button
                key={opcion}
                type="button"
                onClick={() => onElegirModo(opcion)}
                className={cn(
                  "rounded-md px-3.5 py-2 text-xs font-semibold transition-all",
                  modo === opcion
                    ? "bg-emerald-500 text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
                )}
              >
                {ETIQUETA_MODO[opcion]}
              </button>
            ))}
          </div>

          {modo !== "SIN_DESGLOSE" && (
            <div className="flex items-center gap-2">
              <Input
                inputMode="decimal"
                placeholder={modo === "PORCENTAJE" ? "30" : "0.00"}
                value={valor}
                onChange={(e) => onCambiarValor(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onAgregar())}
                className="h-9 w-24 border-zinc-700 bg-zinc-950 font-mono text-sm"
              />
              {modo === "PORCENTAJE" && (
                <div className="flex gap-1.5">
                  {[20, 30, 40, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onCambiarValor(String(pct))}
                      className={cn(
                        "rounded-md border px-2.5 py-1.5 text-xs font-medium",
                        valor === String(pct)
                          ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-300"
                          : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-zinc-200",
                      )}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onAgregar}
            className="ml-auto h-9 gap-1.5 border border-zinc-700 px-4 text-sm"
          >
            <Plus className="size-4" />
            Agregar
          </Button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
