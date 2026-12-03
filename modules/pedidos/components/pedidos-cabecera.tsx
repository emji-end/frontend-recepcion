"use client";

import { PackageSearch, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ESTADOS_PEDIDO,
  ETIQUETA_PEDIDO,
  type EstadoPedido,
} from "@/core/domain/pedido";

interface PedidosCabeceraProps {
  texto: string;
  setTexto: (texto: string) => void;
  estado: EstadoPedido | "TODOS";
  setEstado: (estado: EstadoPedido | "TODOS") => void;
}

export function PedidosCabecera({ texto, setTexto, estado, setEstado }: PedidosCabeceraProps) {
  return (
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
  );
}
