"use client";

import type { Dispatch, SetStateAction } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CATEGORIAS_TARIFA } from "@/core/domain/tarifario";

export interface NuevaTarifaItem {
  nombre: string;
  categoria: string;
  subcategoria: string;
  precio: string;
  notas: string;
}

interface NuevaTarifaFormProps {
  nuevo: NuevaTarifaItem;
  setNuevo: Dispatch<SetStateAction<NuevaTarifaItem>>;
  agregar: () => Promise<void>;
}

export function NuevaTarifaForm({ nuevo, setNuevo, agregar }: NuevaTarifaFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
          Agregar ítem
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 lg:grid-cols-[1fr_11rem_10rem_7rem_auto]">
        <Input
          placeholder="Servicio o repuesto"
          value={nuevo.nombre}
          onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))}
          aria-label="Nombre del ítem"
        />
        <Select
          value={nuevo.categoria}
          onChange={(e) => setNuevo((n) => ({ ...n, categoria: e.target.value }))}
          aria-label="Categoría"
        >
          {CATEGORIAS_TARIFA.map((valor) => (
            <option key={valor} value={valor}>
              {valor}
            </option>
          ))}
        </Select>
        <Input
          placeholder="Subcategoría"
          value={nuevo.subcategoria}
          onChange={(e) => setNuevo((n) => ({ ...n, subcategoria: e.target.value }))}
          aria-label="Subcategoría"
        />
        <Input
          placeholder="Bs."
          inputMode="decimal"
          value={nuevo.precio}
          onChange={(e) => setNuevo((n) => ({ ...n, precio: e.target.value }))}
          aria-label="Precio"
        />
        <Button onClick={() => void agregar()}>
          <Plus aria-hidden /> Agregar
        </Button>
      </CardContent>
    </Card>
  );
}
