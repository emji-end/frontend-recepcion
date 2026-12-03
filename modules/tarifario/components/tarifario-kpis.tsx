"use client";

import { Card } from "@/components/ui/card";
import type { TarifaItem } from "@/core/domain/tarifario";

interface TarifarioKpisProps {
  items: TarifaItem[];
  categorias: [string, number][];
  filtrados: TarifaItem[];
}

export function TarifarioKpis({ items, categorias, filtrados }: TarifarioKpisProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Ítems activos</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">
          {items.filter((item) => item.activo).length}
        </p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Categorías</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{categorias.length}</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Resultados</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{filtrados.length}</p>
      </Card>
    </div>
  );
}
