"use client";

import { FilterX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { Filtros, OrdenTablero } from "@/modules/tablero/utils/tablero";

interface TableroFiltrosProps {
  filtros: Filtros;
  onCambiar: (campo: keyof Filtros, valor: string) => void;
  criterio: OrdenTablero;
  onCriterio: (criterio: OrdenTablero) => void;
  sucursales: readonly string[];
  tecnicos: readonly string[];
  tiposEquipo: readonly { id: string; etiqueta: string }[];
  hayFiltros: boolean;
  onLimpiar: () => void;
  mostradas: number;
  total: number;
}

export function TableroFiltros({
  filtros,
  onCambiar,
  criterio,
  onCriterio,
  sucursales,
  tecnicos,
  tiposEquipo,
  hayFiltros,
  onLimpiar,
  mostradas,
  total,
}: TableroFiltrosProps) {
  return (
    <Card className="p-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[8.5rem] flex-1">
          <label htmlFor="f-sucursal" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Sucursal
          </label>
          <Select
            id="f-sucursal"
            value={filtros.sucursal}
            onChange={(e) => onCambiar("sucursal", e.target.value)}
          >
            <option value="TODAS">Todas</option>
            {sucursales.map((sucursal) => (
              <option key={sucursal} value={sucursal}>
                {sucursal}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-[10rem] flex-1">
          <label htmlFor="f-tecnico" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Técnico
          </label>
          <Select
            id="f-tecnico"
            value={filtros.tecnico}
            onChange={(e) => onCambiar("tecnico", e.target.value)}
          >
            <option value="TODOS">Todos</option>
            {tecnicos.map((tecnico) => (
              <option key={tecnico} value={tecnico}>
                {tecnico}
              </option>
            ))}
          </Select>
        </div>
        <div className="min-w-[8rem]">
          <label htmlFor="f-equipo" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Equipo
          </label>
          <Select
            id="f-equipo"
            value={filtros.tipoEquipo}
            onChange={(e) => onCambiar("tipoEquipo", e.target.value)}
          >
            <option value="TODOS">Todos</option>
            {tiposEquipo.map((tipo) => (
              <option key={tipo.id} value={tipo.id}>
                {tipo.etiqueta}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="f-desde" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Desde
          </label>
          <Input
            id="f-desde"
            type="date"
            value={filtros.desde}
            onChange={(e) => onCambiar("desde", e.target.value)}
            className="w-[9.5rem]"
          />
        </div>
        <div>
          <label htmlFor="f-hasta" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Hasta
          </label>
          <Input
            id="f-hasta"
            type="date"
            value={filtros.hasta}
            onChange={(e) => onCambiar("hasta", e.target.value)}
            className="w-[9.5rem]"
          />
        </div>
        <div className="min-w-[11rem]">
          <label htmlFor="f-orden" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
            Orden
          </label>
          <Select
            id="f-orden"
            value={criterio}
            onChange={(e) => onCriterio(e.target.value as OrdenTablero)}
          >
            <option value="RECIENTES">Actividad reciente (editados/nuevos)</option>
            <option value="ANTIGUAS">Registro más antiguo</option>
            <option value="EDITADAS">Última edición</option>
            <option value="ENTREGA">Entrega estimada</option>
            <option value="TOTAL">Mayor total</option>
          </Select>
        </div>
        {hayFiltros ? (
          <Button variant="ghost" size="sm" onClick={onLimpiar}>
            <FilterX aria-hidden /> Limpiar
          </Button>
        ) : null}
        <p className="ml-auto text-[11px] text-zinc-500">
          {mostradas} de {total} órdenes
        </p>
      </div>
      <p className="mt-2 border-t border-zinc-800 pt-2 text-[10px] text-zinc-600">
        <span className="text-zinc-500">Orden por actividad:</span> primero los editados en las
        últimas 24 h y los registros nuevos; los registros sin nombre o sin N° de servicio quedan
        siempre al final.
      </p>
    </Card>
  );
}
