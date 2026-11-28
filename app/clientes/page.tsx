"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Loader2, Phone, Search, Users } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFecha } from "@/core/utils/tiempos";
import { construirClientes } from "@/modules/clientes/utils/construir-clientes";

export default function ClientesPage() {
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");

  useEffect(() => {
    let activo = true;
    const cargar = () =>
      void ordenRepository.getAll().then((lista) => {
        if (!activo) return;
        setOrdenes(lista);
        setCargando(false);
      });
    const temporizador = setTimeout(cargar, 0);
    window.addEventListener(EVENTO_ORDENES, cargar);
    return () => {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_ORDENES, cargar);
    };
  }, []);

  const clientes = useMemo(() => construirClientes(ordenes), [ordenes]);
  const filtrados = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    if (!busqueda) return clientes;
    return clientes.filter(
      (cliente) =>
        cliente.nombre.toLowerCase().includes(busqueda) ||
        cliente.celular.toLowerCase().includes(busqueda) ||
        cliente.equipos.some((equipo) => equipo.toLowerCase().includes(busqueda)),
    );
  }, [clientes, texto]);

  const conSaldo = clientes.filter((cliente) => cliente.saldo > 0).length;
  const activos = clientes.filter((cliente) => cliente.activas > 0).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
            <Users className="size-5 text-emerald-400" aria-hidden />
            Clientes
          </h1>
          <p className="text-xs text-zinc-500">
            Derivados de las órdenes. Se agrupan por celular normalizado + nombre, sin fusiones
            automáticas.
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <Input
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            placeholder="Buscar cliente, celular o equipo…"
            className="pl-9"
            aria-label="Buscar clientes"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <MiniKpi etiqueta="Clientes" valor={clientes.length} detalle="Con al menos una orden" />
        <MiniKpi etiqueta="Con servicio activo" valor={activos} detalle="Órdenes en taller" />
        <MiniKpi etiqueta="Con saldo pendiente" valor={conSaldo} detalle="Total - anticipo - cobrado" />
      </div>

      <Card className="overflow-hidden">
        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando clientes…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-3 py-2.5 font-semibold">Cliente</th>
                  <th className="px-3 py-2.5 font-semibold">Celular</th>
                  <th className="px-3 py-2.5 font-semibold">Equipos</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Órdenes</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Aprobado</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
                  <th className="px-3 py-2.5 font-semibold">Última visita</th>
                  <th className="px-2 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {filtrados.map((cliente) => (
                  <tr key={cliente.id} className="transition-colors hover:bg-zinc-800/40">
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/clientes/${encodeURIComponent(cliente.id)}`}
                        className="font-medium text-zinc-100 hover:text-emerald-300"
                      >
                        {cliente.nombre}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-zinc-400">
                      {cliente.celular ? (
                        <a
                          href={`tel:${cliente.celular}`}
                          className="inline-flex items-center gap-1 hover:text-emerald-300"
                        >
                          <Phone className="size-3" aria-hidden />
                          {cliente.celular}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="max-w-[16rem] px-3 py-2.5">
                      <p className="truncate text-xs text-zinc-400">
                        {cliente.equipos.slice(0, 2).join(" · ") || "—"}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {cliente.totalOrdenes}
                      {cliente.activas > 0 ? (
                        <span className="ml-1 text-[10px] text-emerald-400">
                          {cliente.activas} activa(s)
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {formatearBs(cliente.totalAprobado)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-amber-300">
                      {cliente.saldo > 0 ? formatearBs(cliente.saldo) : "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-500">
                      {formatearFecha(cliente.ultimaVisita)}
                    </td>
                    <td className="px-2 py-2.5 text-right">
                      <Link
                        href={`/clientes/${encodeURIComponent(cliente.id)}`}
                        className="inline-flex items-center text-xs text-zinc-500 hover:text-emerald-300"
                        aria-label={`Ver ${cliente.nombre}`}
                      >
                        <ChevronRight className="size-4" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-sm text-zinc-500">
                      No hay clientes que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-[10px] text-zinc-600">
        Los clientes sin celular se agrupan por nombre normalizado; si hay teléfonos distintos no se
        fusionan aunque el nombre sea parecido.
      </p>
    </div>
  );
}

function MiniKpi({
  etiqueta,
  valor,
  detalle,
}: {
  etiqueta: string;
  valor: number;
  detalle: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{valor}</p>
      <p className="text-[11px] text-zinc-500">{detalle}</p>
    </Card>
  );
}
