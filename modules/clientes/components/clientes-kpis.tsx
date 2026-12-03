"use client";

import { Card } from "@/components/ui/card";

interface ClientesKpisProps {
  /** Total de clientes (fichas + históricos). */
  total: number;
  /** Clientes con ficha propia en el maestro. */
  registrados: number;
  /** Clientes con al menos una orden activa. */
  activos: number;
  /** Clientes con saldo pendiente. */
  conSaldo: number;
}

/** Las cuatro tarjetas de resumen del listado de clientes. */
export function ClientesKpis({ total, registrados, activos, conSaldo }: ClientesKpisProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MiniKpi etiqueta="Clientes" valor={total} detalle="Fichas + históricos" />
      <MiniKpi
        etiqueta="Fichas registradas"
        valor={registrados}
        detalle="Con datos editables y notas"
        tono="emerald"
      />
      <MiniKpi etiqueta="Con servicio activo" valor={activos} detalle="Órdenes en taller" />
      <MiniKpi
        etiqueta="Con saldo pendiente"
        valor={conSaldo}
        detalle="Total - anticipo - cobrado"
        tono="amber"
      />
    </div>
  );
}

function MiniKpi({
  etiqueta,
  valor,
  detalle,
  tono = "zinc",
}: {
  etiqueta: string;
  valor: number;
  detalle: string;
  tono?: "zinc" | "emerald" | "amber";
}) {
  const estilos: Record<"zinc" | "emerald" | "amber", string> = {
    zinc: "text-zinc-50",
    emerald: "text-emerald-400",
    amber: "text-amber-300",
  };
  return (
    <Card className="p-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums ${estilos[tono]}`}>{valor}</p>
      <p className="text-[11px] text-zinc-500">{detalle}</p>
    </Card>
  );
}
