"use client";

import type { Dispatch, SetStateAction } from "react";
import { Search, Tags } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CATEGORIAS_TARIFA } from "@/core/domain/tarifario";

interface TarifarioCabeceraProps {
  texto: string;
  setTexto: Dispatch<SetStateAction<string>>;
  categoria: string;
  setCategoria: Dispatch<SetStateAction<string>>;
}

export function TarifarioCabecera({
  texto,
  setTexto,
  categoria,
  setCategoria,
}: TarifarioCabeceraProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
          <Tags className="size-5 text-emerald-400" aria-hidden />
          Tarifario
        </h1>
        <p className="text-xs text-zinc-500">
          Servicios, reparaciones, repuestos y productos. El cotizador puede tomar estos precios.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
          <Input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar en el tarifario…"
            className="pl-9 sm:w-64"
            aria-label="Buscar tarifa"
          />
        </div>
        <Select
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          aria-label="Filtrar por categoría"
          className="sm:w-52"
        >
          <option value="TODAS">Todas las categorías</option>
          {CATEGORIAS_TARIFA.map((valor) => (
            <option key={valor} value={valor}>
              {valor}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
