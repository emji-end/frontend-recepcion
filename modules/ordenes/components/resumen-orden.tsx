"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Cpu,
  ExternalLink,
  HardDrive,
  MapPin,
  MemoryStick,
  Pencil,
  Phone,
  Printer,
  UserRound,
  Wallet,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import { META_CATEGORIA_EQUIPO } from "@/core/domain/equipo";
import {
  calcularSaldo,
  calcularTotalesCotizacion,
  categoriaEquipoDe,
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import { estadoActualDe, formatearFechaHora } from "@/core/utils/tiempos";

interface ResumenOrdenProps {
  orden: OrdenServicio;
  onEditar: () => void;
}

/**
 * Pestaña "Resumen y Edición": datos de la boleta, cliente, equipo,
 * especificaciones dinámicas y estado financiero.
 */
export function ResumenOrden({ orden, onEditar }: ResumenOrdenProps) {
  const totales = calcularTotalesCotizacion(orden.items);
  const saldo = Math.max(0, calcularSaldo(orden));
  const categoria = categoriaEquipoDe(orden);

  return (
    <div className="space-y-4">
      {orden.requiereRevision ? (
        <Card className="border-amber-500/40 bg-amber-500/[0.04]">
          <CardContent className="space-y-1 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <AlertTriangle className="size-4" aria-hidden />
              Este registro necesita revisión
            </p>
            <ul className="list-inside list-disc text-[11px] text-amber-200/90">
              {orden.motivosRevision.map((motivo) => (
                <li key={motivo}>{motivo}</li>
              ))}
            </ul>
            {orden.origen ? (
              <p className="pt-1 text-[10px] text-zinc-500">
                Origen: {orden.origen.sourceFile} · {orden.origen.sourceSheet} · fila{" "}
                {orden.origen.sourceRow}
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <CardTitle>
                <ClipboardList className="size-4 text-emerald-400" aria-hidden />
                Datos de recepción
              </CardTitle>
              <CardDescription>Copia digital de la boleta física.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onEditar}>
              <Pencil aria-hidden />
              Editar
            </Button>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <Dato etiqueta="N° Servicio" valor={orden.numeroServicio || "—"} />
              <Dato etiqueta="Sucursal" valor={orden.sucursal} />
              <Dato etiqueta="Recepción" valor={formatearFechaHora(orden.fechaRecepcion)} />
              <Dato
                etiqueta="Entrega estimada"
                valor={formatearFechaHora(orden.fechaEntregaEstimada)}
              />
              <Dato etiqueta="Entrega real" valor={formatearFechaHora(orden.fechaEntregaReal)} />
              <Dato etiqueta="Registro en sistema" valor={formatearFechaHora(orden.creadoEn)} />
              <Dato
                etiqueta="Técnico(s)"
                valor={orden.tecnicos.length > 0 ? orden.tecnicos.join(", ") : "Sin asignar"}
              />
              <Dato
                etiqueta="Ubicación física"
                valor={
                  orden.ubicacion ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3 text-zinc-500" aria-hidden />
                      {orden.ubicacion}
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
              <Dato
                etiqueta="Problema reportado"
                valor={orden.reporteProblema || "—"}
                className="sm:col-span-2"
              />
              <Dato
                etiqueta="Última edición"
                valor={
                  orden.actualizadoEn
                    ? `${formatearFechaHora(orden.actualizadoEn)} · ${
                        orden.actualizadoPor ?? "usuario"
                      }`
                    : "Sin ediciones posteriores"
                }
                className="sm:col-span-2"
              />
            </dl>
            {orden.origen ? (
              <p className="mt-3 border-t border-zinc-800 pt-2 text-[10px] text-zinc-500">
                Importado desde <span className="text-zinc-400">{orden.origen.sourceFile}</span> ·
                hoja {orden.origen.sourceSheet} · fila {orden.origen.sourceRow} · lote{" "}
                {orden.origen.importBatchId}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <UserRound className="size-4 text-emerald-400" aria-hidden />
              Cliente
            </CardTitle>
            <CardDescription>Contacto y acceso a su historial.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-zinc-100">{orden.clienteNombre}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-400">
                <Phone className="size-3" aria-hidden />
                {orden.clienteCelular ? (
                  <a href={`tel:${orden.clienteCelular}`} className="hover:text-emerald-300">
                    {orden.clienteCelular}
                  </a>
                ) : (
                  "Sin celular"
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <EstadoBadge estado={estadoActualDe(orden)} />
              <Badge variant="neutral">{orden.items.length} ítem(s) cotizado(s)</Badge>
            </div>
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href={`/clientes/${encodeURIComponent(orden.clienteId)}`}>
                <ExternalLink aria-hidden />
                Ver ficha e historial
              </Link>
            </Button>
            <p className="text-[10px] text-zinc-600">
              Cliente ID: <span className="font-mono text-zinc-500">{orden.clienteId}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>
              <Wrench className="size-4 text-emerald-400" aria-hidden />
              Equipo y especificaciones
            </CardTitle>
            <CardDescription>
              {etiquetaEquipoDe(orden)} · {META_CATEGORIA_EQUIPO[categoria].etiqueta}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
              <Dato etiqueta="Marca" valor={orden.marca || "—"} />
              <Dato etiqueta="Modelo" valor={orden.modelo || "—"} />
              <Dato etiqueta="N° de serie" valor={orden.numeroSerie || "—"} />
              <Dato
                etiqueta="Detalle"
                valor={orden.equipoDetalle || "—"}
                className="sm:col-span-3"
              />
            </dl>

            {categoria === "COMPUTO" ? (
              <div className="grid gap-2 sm:grid-cols-3">
                <Especificacion icono={MemoryStick} etiqueta="RAM" valor={orden.ram} />
                <Especificacion icono={Cpu} etiqueta="Procesador" valor={orden.procesador} />
                <Especificacion
                  icono={HardDrive}
                  etiqueta="Almacenamiento"
                  valor={orden.almacenamiento}
                />
              </div>
            ) : null}

            {categoria === "IMPRESORA" ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Especificacion
                  icono={Printer}
                  etiqueta="Tipo de impresora"
                  valor={orden.tipoImpresora}
                />
                <Especificacion
                  icono={ClipboardList}
                  etiqueta="Estado cabezal / tóner"
                  valor={orden.estadoConsumible}
                />
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <Dato etiqueta="Accesorios" valor={orden.accesorios || "—"} />
              <Dato etiqueta="Observaciones del equipo" valor={orden.observacionesEquipo || "—"} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              <Wallet className="size-4 text-emerald-400" aria-hidden />
              Estado financiero
            </CardTitle>
            <CardDescription>Totales de la orden y saldo pendiente.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                Total aprobado
              </p>
              <p className="text-2xl font-bold tabular-nums text-emerald-400">
                {formatearBs(orden.totalBs)}
              </p>
              <p className="text-[10px] text-zinc-500">
                Mano de obra {formatearBs(totales.manoObraAprobada)} · Insumos{" "}
                {formatearBs(totales.insumosAprobados)}
              </p>
            </div>
            <div className="grid gap-1.5 border-t border-zinc-800 pt-2 text-xs text-zinc-400">
              <Linea etiqueta="Costo servicio" valor={formatearBs(orden.costoServicio)} />
              <Linea etiqueta="Costo repuestos" valor={formatearBs(orden.costoProducto)} />
              <Linea etiqueta="Anticipo" valor={formatearBs(orden.anticipo)} />
              <Linea etiqueta="Total cobrado" valor={formatearBs(orden.totalCobrado)} />
              <Linea
                etiqueta="Saldo pendiente"
                valor={formatearBs(saldo)}
                destacado={saldo > 0}
              />
            </div>
            {totales.totalPendiente > 0 ? (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-300">
                {formatearBs(totales.totalPendiente)} en ítems pendientes de aprobación.
              </p>
            ) : null}
            <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
              <CalendarClock className="size-3" aria-hidden />
              El saldo se calcula: total - anticipo - cobrado.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Dato({
  etiqueta,
  valor,
  className,
}: {
  etiqueta: string;
  valor: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {etiqueta}
      </dt>
      <dd className="mt-0.5 break-words text-sm text-zinc-200">{valor}</dd>
    </div>
  );
}

function Especificacion({
  icono: Icono,
  etiqueta,
  valor,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-zinc-800 bg-zinc-950/40 px-2.5 py-2">
      <Icono className="mt-0.5 size-3.5 shrink-0 text-zinc-500" aria-hidden />
      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
          {etiqueta}
        </p>
        <p className="truncate text-xs text-zinc-200">{valor || "No registrado"}</p>
      </div>
    </div>
  );
}

function Linea({
  etiqueta,
  valor,
  destacado = false,
}: {
  etiqueta: string;
  valor: string;
  destacado?: boolean;
}) {
  return (
    <p className="flex items-center justify-between gap-2">
      <span>{etiqueta}</span>
      <span className={cn("tabular-nums", destacado ? "font-semibold text-amber-300" : "text-zinc-300")}>
        {valor}
      </span>
    </p>
  );
}
