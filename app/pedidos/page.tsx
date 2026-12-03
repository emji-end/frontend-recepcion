"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { type EstadoPedido, type PedidoComponente } from "@/core/domain/pedido";
import { pedidoRepository } from "@/core/repositories/local-pedido.repository";
import { PedidosCabecera } from "@/modules/pedidos/components/pedidos-cabecera";
import { PedidosKpis } from "@/modules/pedidos/components/pedidos-kpis";
import { PedidosTabla } from "@/modules/pedidos/components/pedidos-tabla";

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
      <PedidosCabecera texto={texto} setTexto={setTexto} estado={estado} setEstado={setEstado} />
      <PedidosKpis pedidos={pedidos} pendientes={pendientes} filtrados={filtrados} />
      <PedidosTabla filtrados={filtrados} cargando={cargando} cambiarEstado={cambiarEstado} />
    </div>
  );
}
