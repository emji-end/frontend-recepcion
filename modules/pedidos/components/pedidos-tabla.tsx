"use client";

import { Loader2 } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import {
  ESTADOS_PEDIDO,
  ETIQUETA_PEDIDO,
  type EstadoPedido,
  type PedidoComponente,
} from "@/core/domain/pedido";
import { formatearBs } from "@/core/domain/orden";
import { formatearFecha } from "@/core/utils/tiempos";

interface PedidosTablaProps {
  filtrados: readonly PedidoComponente[];
  cargando: boolean;
  cambiarEstado: (id: string, nuevo: EstadoPedido) => Promise<void>;
}

export function PedidosTabla({ filtrados, cargando, cambiarEstado }: PedidosTablaProps) {
  return (
    <Card className="overflow-hidden">
      {cargando ? (
        <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando pedidos…
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">N° Pedido</th>
                <th className="px-3 py-2.5 font-semibold">Componente</th>
                <th className="px-3 py-2.5 font-semibold">Ticket</th>
                <th className="px-3 py-2.5 font-semibold">Proveedor</th>
                <th className="px-3 py-2.5 font-semibold">Pedido</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 text-right font-semibold">Costo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtrados.map((pedido) => (
                <tr key={pedido.id} className="hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5 text-xs text-zinc-400">{pedido.numeroPedido}</td>
                  <td className="px-3 py-2.5">
                    <p className="text-zinc-200">{pedido.componente}</p>
                    {pedido.especificacion ? (
                      <p className="max-w-[18rem] truncate text-[11px] text-zinc-500">
                        {pedido.especificacion}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {pedido.ticketAsociado || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {pedido.proveedor || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {formatearFecha(pedido.fechaPedido ?? undefined)}
                  </td>
                  <td className="px-3 py-2.5">
                    <Select
                      value={pedido.estado}
                      onChange={(e) => void cambiarEstado(pedido.id, e.target.value as EstadoPedido)}
                      aria-label={`Estado del pedido ${pedido.numeroPedido}`}
                      className="h-8 w-[10.5rem] text-xs"
                    >
                      {ESTADOS_PEDIDO.map((valor) => (
                        <option key={valor} value={valor}>
                          {ETIQUETA_PEDIDO[valor]}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {pedido.costoFinal === null ? "—" : formatearBs(pedido.costoFinal)}
                  </td>
                </tr>
              ))}
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No hay pedidos que coincidan. Importe la hoja “Pedidos Componentes”.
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
