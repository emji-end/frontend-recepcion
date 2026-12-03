"use client";

import { Plus, ShoppingCart, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatearBs } from "@/core/domain/orden";
import type { VentaAdicional } from "@/modules/recepcion/utils/recepcion-formulario";

interface RecepcionVentasCardProps {
  ventas: VentaAdicional[];
  errorVentas?: string;
  totalVentas: number;
  onAgregar: () => void;
  onActualizar: (id: string, campo: "descripcion" | "precio", valor: string) => void;
  onEliminar: (id: string) => void;
}

export function RecepcionVentasCard({
  ventas,
  errorVentas,
  totalVentas,
  onAgregar,
  onActualizar,
  onEliminar,
}: RecepcionVentasCardProps) {
  return (
    <Card className="border-amber-500/25 bg-amber-500/[0.02]">
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>
            <ShoppingCart className="size-4 text-amber-400" aria-hidden />
            Ventas adicionales / upgrades
          </CardTitle>
          <CardDescription>
            Insumos o mejoras que el cliente acepta al dejar el equipo (ej. RAM de 4 GB para llegar
            a 8 GB). Se suman al total de la orden como venta adicional.
          </CardDescription>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAgregar} className="shrink-0">
          <Plus aria-hidden />
          Agregar venta
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {ventas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-700 bg-zinc-950/40 px-3 py-4 text-center text-xs text-zinc-500">
            Sin ventas adicionales. La cotización de servicios se completa en el detalle de la orden.
          </p>
        ) : (
          <ul className="space-y-2">
            {ventas.map((venta) => (
              <li key={venta.id} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
                <Input
                  aria-label="Descripción de la venta adicional"
                  placeholder="Ej: Memoria RAM 4 GB DDR4"
                  value={venta.descripcion}
                  onChange={(evento) =>
                    onActualizar(venta.id, "descripcion", evento.target.value)
                  }
                />
                <Input
                  aria-label="Precio de la venta adicional en bolivianos"
                  inputMode="decimal"
                  placeholder="Bs."
                  value={venta.precio}
                  onChange={(evento) => onActualizar(venta.id, "precio", evento.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEliminar(venta.id)}
                  aria-label="Eliminar venta adicional"
                  className="text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}

        {errorVentas ? (
          <p className="text-[11px] font-medium text-red-400">{errorVentas}</p>
        ) : null}

        {totalVentas > 0 ? (
          <p className="flex items-center justify-between border-t border-amber-500/20 pt-2 text-xs">
            <span className="text-zinc-400">
              {ventas.length} venta(s) adicional(es) · se registran aprobadas
            </span>
            <span className="font-semibold tabular-nums text-amber-300">
              {formatearBs(totalVentas)}
            </span>
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
