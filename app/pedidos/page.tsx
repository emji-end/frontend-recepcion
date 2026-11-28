"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, PackageSearch, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ESTADOS_PEDIDO,
  ETIQUETA_PEDIDO,
  type EstadoPedido,
  type PedidoComponente,
} from "@/core/domain/pedido";
import { formatearBs } from "@/core/domain/orden";
import { pedidoRepository } from "@/core/repositories/local-pedido.repository";
import { formatearFecha } from "@/core/utils/tiempos";

export default function PedidosPage() {
  const [pedidos, setPedidos] = useState<PedidoComponente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<EstadoPedido | "TODOS">("TODOS");

  const cargar = useCallback(async (): Promise<void> => {
    setPedidos(await pedidoRepository.getAll());
    setCargando(false);
  }, []);

  useEffect(() => {
    const temporizador = setTimeout(() => void cargar(), 0);
    return () => clearTimeout(temporizador);
  }, [cargar]);

  const filtrados = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    return pedidos.filter((pedido) => {
      if (estado !== "TODOS" && pedido.estado !== estado) return false;
      if (!busqueda) return true;
      return (
        pedido.numeroPedido.toLowerCase().includes(busqueda) ||
        pedido.componente.toLowerCase().includes(busqueda) ||
        pedido.ticketAsociado.toLowerCase().includes(busqueda) ||
        pedido.proveedor.toLowerCase().includes(busqueda)
      );
    });
  }, [pedidos, texto, estado]);

  async function cambiarEstado(id: string, nuevo: EstadoPedido): Promise<void> {
    const actualizado = await pedidoRepository.actualizarEstado(id, nuevo);
    if (actualizado) {
      setPedidos((previos) => previos.map((pedido) => (pedido.id === id ? actualizado : pedido)));
    }
  }

  const pendientes = pedidos.filter(
    (pedido) => pedido.estado !== "RECIBIDO" && pedido.estado !== "ENTREGADO_AL_CLIENTE" && pedido.estado !== "CANCELADO",
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
            <PackageSearch className="size-5 text-emerald-400" aria-hidden />
            Pedidos de componentes
          </h1>
          <p className="text-xs text-zinc-500">
            Repuestos y componentes pedidos a proveedores. El ticket asociado solo se relaciona si
            coincide exactamente con una orden.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
            <Input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Buscar pedido, componente, ticket…"
              className="pl-9 sm:w-72"
              aria-label="Buscar pedidos"
            />
          </div>
          <Select
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoPedido | "TODOS")}
            aria-label="Filtrar pedidos por estado"
            className="sm:w-52"
          >
            <option value="TODOS">Todos los estados</option>
            {ESTADOS_PEDIDO.map((valor) => (
              <option key={valor} value={valor}>
                {ETIQUETA_PEDIDO[valor]}
              </option>
            ))}
          </Select>
        </div>
      </div>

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
    </div>
  );
}
