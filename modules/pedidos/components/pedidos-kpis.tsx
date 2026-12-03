"use client";

import { Card } from "@/components/ui/card";
import type { PedidoComponente } from "@/core/domain/pedido";

interface PedidosKpisProps {
  pedidos: readonly PedidoComponente[];
  pendientes: number;
  filtrados: readonly PedidoComponente[];
}

export function PedidosKpis({ pedidos, pendientes, filtrados }: PedidosKpisProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Pedidos</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{pedidos.length}</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">En curso</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-amber-300">{pendientes}</p>
      </Card>
      <Card className="p-4">
        <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Mostrando</p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{filtrados.length}</p>
      </Card>
    </div>
  );
}
