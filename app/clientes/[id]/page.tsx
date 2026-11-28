"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MessageCircle, Phone, User, Wrench } from "lucide-react";

import { EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { estadoActualDe, formatearFecha, formatearFechaHora } from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp } from "@/core/utils/whatsapp";
import { construirClientes } from "@/modules/clientes/utils/construir-clientes";

export default function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    void ordenRepository.getAll().then((lista) => {
      if (!activo) return;
      setOrdenes(lista);
      setCargando(false);
    });
    return () => {
      activo = false;
    };
  }, []);

  if (cargando) return <Cargando />;

  const cliente = construirClientes(ordenes).find((item) => item.id === id) ?? null;

  if (!cliente) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <User className="mx-auto size-8 text-zinc-500" aria-hidden />
        <h1 className="text-lg font-semibold text-zinc-100">Cliente no encontrado</h1>
        <p className="text-sm text-zinc-400">
          No hay órdenes asociadas a este identificador de cliente.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/clientes">
            <ArrowLeft aria-hidden /> Volver a clientes
          </Link>
        </Button>
      </div>
    );
  }

  const whatsapp = cliente.celular
    ? generarEnlaceWhatsapp(
        cliente.celular,
        `Hola ${cliente.nombre}, le escribimos de *COMPMASTER · Servicio Técnico*.`,
      )
    : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/clientes"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> Volver a clientes
          </Link>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-50">
            {cliente.nombre}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
            {cliente.celular ? (
              <a href={`tel:${cliente.celular}`} className="inline-flex items-center gap-1">
                <Phone className="size-3" aria-hidden /> {cliente.celular}
              </a>
            ) : (
              <span>Sin celular</span>
            )}
            <span>Cliente desde {formatearFecha(cliente.primeraVisita)}</span>
          </p>
        </div>
        {whatsapp ? (
          <Button asChild variant="whatsapp" size="sm">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden /> WhatsApp
            </a>
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Dato etiqueta="Órdenes" valor={String(cliente.totalOrdenes)} detalle={`${cliente.activas} activas`} />
        <Dato etiqueta="Total aprobado" valor={formatearBs(cliente.totalAprobado)} />
        <Dato etiqueta="Total cobrado" valor={formatearBs(cliente.totalCobrado)} />
        <Dato etiqueta="Saldo" valor={formatearBs(cliente.saldo)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <Wrench className="size-4 text-emerald-400" aria-hidden />
            Equipos registrados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {cliente.equipos.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin equipos registrados.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {cliente.equipos.map((equipo) => (
                <li
                  key={equipo}
                  className="rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-300"
                >
                  {equipo}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Historial de servicios</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">N° Servicio</th>
                <th className="px-3 py-2.5 font-semibold">Ingreso</th>
                <th className="px-3 py-2.5 font-semibold">Equipo</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 font-semibold">Técnico</th>
                <th className="px-3 py-2.5 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {cliente.ordenes.map((orden) => (
                <tr key={orden.id} className="hover:bg-zinc-800/40">
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/ordenes/${orden.id}`}
                      className="font-medium text-zinc-100 hover:text-emerald-300"
                    >
                      {orden.numeroServicio || "S/T"}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {formatearFechaHora(orden.fechaRecepcion)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-300">
                    {orden.equipoDetalle || orden.marca || "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <EstadoBadge estado={estadoActualDe(orden)} />
                  </td>
                  <td className="px-3 py-2.5 text-xs text-zinc-400">
                    {orden.tecnicos.join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                    {formatearBs(orden.totalBs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Dato({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-zinc-50">{valor}</p>
      {detalle ? <p className="text-[11px] text-zinc-500">{detalle}</p> : null}
    </Card>
  );
}

function Cargando() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-2 text-zinc-500">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-xs uppercase tracking-[0.2em]">Cargando cliente…</p>
    </div>
  );
}
