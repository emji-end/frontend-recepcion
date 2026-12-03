"use client";

import { Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatearBs } from "@/core/domain/orden";
import { precioSugerido, type TarifaItem } from "@/core/domain/tarifario";

interface TarifarioTablaProps {
  cargando: boolean;
  filtrados: TarifaItem[];
}

export function TarifarioTabla({ cargando, filtrados }: TarifarioTablaProps) {
  return (
    <Card className="overflow-hidden">
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando tarifario…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">Categoría</th>
                <th className="px-3 py-2.5 font-semibold">Ítem</th>
                <th className="px-3 py-2.5 text-right font-semibold">Mín.</th>
                <th className="px-3 py-2.5 text-right font-semibold">Máx.</th>
                <th className="px-3 py-2.5 text-right font-semibold">Referencial</th>
                <th className="px-3 py-2.5 text-right font-semibold">Cobrado</th>
                <th className="px-3 py-2.5 font-semibold">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtrados.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5">
                    <Badge variant="neutral">{item.categoria}</Badge>
                    {item.subcategoria ? (
                      <p className="mt-0.5 text-[10px] text-zinc-500">{item.subcategoria}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-zinc-200">{item.nombre}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                    {item.precioMin === null ? "—" : formatearBs(item.precioMin)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                    {item.precioMax === null ? "—" : formatearBs(item.precioMax)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {item.precioReferencial === null ? "—" : formatearBs(item.precioReferencial)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-emerald-300">
                    {formatearBs(precioSugerido(item))}
                  </td>
                  <td className="max-w-[18rem] truncate px-3 py-2.5 text-xs text-zinc-500">
                    {item.notas || "—"}
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No hay ítems en el tarifario. Importe la hoja “Tarifario”.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
