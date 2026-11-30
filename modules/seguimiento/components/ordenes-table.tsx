"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronRight, Clock, Pencil, Search } from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/components/ui/utils";
import { FLUJO_ESTADOS, META_ESTADO, type EstadoOrden } from "@/core/domain/estados";
import {
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  calcularTiempoEstado,
  esEditadaRecientemente,
  estadoActualDe,
  formatearFecha,
  formatearFechaHora,
  META_ALERTA,
} from "@/core/utils/tiempos";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";

interface OrdenesTableProps {
  ordenes: readonly OrdenServicio[];
  cargando?: boolean;
}

type FiltroEstado = EstadoOrden | "TODOS";

export function OrdenesTable({ ordenes, cargando = false }: OrdenesTableProps) {
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<FiltroEstado>("TODOS");
  const [limite, setLimite] = useState(150);
  const ahora = useAhora();

  const conteos = useMemo(() => {
    const mapa = new Map<EstadoOrden, number>();
    for (const orden of ordenes) {
      const estado = estadoActualDe(orden);
      mapa.set(estado, (mapa.get(estado) ?? 0) + 1);
    }
    return mapa;
  }, [ordenes]);

  const filtradas = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    return ordenes.filter((orden) => {
      if (filtro !== "TODOS" && estadoActualDe(orden) !== filtro) return false;
      if (!busqueda) return true;
      return (
        orden.numeroServicio.toLowerCase().includes(busqueda) ||
        orden.clienteNombre.toLowerCase().includes(busqueda) ||
        orden.clienteCelular.toLowerCase().includes(busqueda) ||
        orden.tecnicoAsignado.toLowerCase().includes(busqueda) ||
        orden.tecnicos.some((nombre) => nombre.toLowerCase().includes(busqueda))
      );
    });
  }, [ordenes, filtro, texto]);

  const visibles = filtradas.slice(0, limite);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <Input
            value={texto}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setLimite(150);
            }}
            placeholder="Buscar por N° servicio, cliente, celular o técnico…"
            className="pl-9"
            aria-label="Buscar órdenes"
          />
        </div>
        <p className="text-xs text-zinc-500">
          {filtradas.length} de {ordenes.length} órdenes
        </p>
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <TabFiltro
          activo={filtro === "TODOS"}
          onClick={() => {
            setFiltro("TODOS");
            setLimite(150);
          }}
          etiqueta="Todas"
          cantidad={ordenes.length}
        />
        {FLUJO_ESTADOS.map((estado) => (
          <TabFiltro
            key={estado}
            activo={filtro === estado}
            onClick={() => {
              setFiltro(estado);
              setLimite(150);
            }}
            etiqueta={META_ESTADO[estado].etiqueta}
            cantidad={conteos.get(estado) ?? 0}
            punto={META_ESTADO[estado].punto}
          />
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-900/80 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-3 py-2.5 font-semibold">N° Servicio</th>
                <th className="px-3 py-2.5 font-semibold">Cliente</th>
                <th className="px-3 py-2.5 font-semibold">Equipo</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 font-semibold">Técnico</th>
                <th className="px-3 py-2.5 font-semibold">Tiempo</th>
                <th className="px-3 py-2.5 font-semibold">Entrega est.</th>
                <th className="px-3 py-2.5 text-right font-semibold">Total</th>
                <th className="px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {cargando ? (
                <FilasEsqueleto />
              ) : filtradas.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-zinc-500">
                    No hay órdenes que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                visibles.map((orden) => {
                  const estado = estadoActualDe(orden);
                  const tiempo = calcularTiempoEstado(orden, ahora);
                  const alerta = META_ALERTA[tiempo.alerta];
                  const editada = esEditadaRecientemente(orden, ahora);
                  return (
                    <tr
                      key={orden.id}
                      className="group transition-colors hover:bg-zinc-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <Link
                          href={`/ordenes/${orden.id}`}
                          className="font-semibold text-zinc-100 hover:text-emerald-300"
                        >
                          {orden.numeroServicio || "S/T"}
                        </Link>
                        {orden.requiereRevision ? (
                          <AlertTriangle
                            className="ml-1 inline size-3 text-amber-400"
                            aria-label="Requiere revisión"
                          />
                        ) : null}
                        <p className="text-[10px] text-zinc-500">{formatearFecha(orden.fechaRecepcion)}</p>
                        {datosIncompletos(orden) ? (
                          <Badge
                            variant="warning"
                            className="mt-1 px-1.5 text-[9px]"
                            title="Falta el nombre del cliente o el N° de servicio"
                          >
                            <AlertTriangle className="size-2.5" aria-hidden />
                            Incompleto
                          </Badge>
                        ) : null}
                        {editada ? (
                          <Badge
                            variant="info"
                            className="mt-1 px-1.5 text-[9px]"
                            title={`Última edición: ${formatearFechaHora(orden.actualizadoEn)}`}
                          >
                            <Pencil className="size-2.5" aria-hidden />
                            Editado
                          </Badge>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="max-w-[16rem] truncate text-zinc-200">{orden.clienteNombre}</p>
                        <p className="text-[11px] text-zinc-500">{orden.clienteCelular}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-zinc-300">{etiquetaEquipoDe(orden)}</p>
                        <p className="max-w-[14rem] truncate text-[11px] text-zinc-500">
                          {orden.equipoDetalle || "—"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <EstadoBadge estado={estado} />
                      </td>
                      <td className="px-3 py-2.5">
                        {orden.tecnicoAsignado ? (
                          <span className="text-zinc-300">{orden.tecnicoAsignado}</span>
                        ) : (
                          <span className="text-xs text-zinc-600">Sin asignar</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <Badge className={alerta.badge}>
                          <Clock className="size-3" aria-hidden />
                          {tiempo.texto}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs text-zinc-400">
                        {formatearFecha(orden.fechaEntregaEstimada)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-zinc-200">
                        {formatearBs(orden.totalBs)}
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <Link
                          href={`/ordenes/${orden.id}`}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-emerald-300"
                          aria-label={`Abrir orden ${orden.numeroServicio}`}
                        >
                          Abrir
                          <ChevronRight className="size-3.5" aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {limite < filtradas.length ? (
          <div className="flex items-center justify-between border-t border-zinc-800 px-3 py-2 text-xs text-zinc-500">
            <span>
              Mostrando {visibles.length} de {filtradas.length}
            </span>
            <button
              type="button"
              onClick={() => setLimite((actual) => actual + 150)}
              className="rounded px-2 py-1 text-emerald-400 transition-colors hover:bg-emerald-500/10"
            >
              Mostrar 150 más
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Mismo criterio que el tablero: sin nombre o sin N° de servicio. */
function datosIncompletos(orden: OrdenServicio): boolean {
  const nombre = orden.clienteNombre.trim().toLowerCase();
  const numero = orden.numeroServicio.trim();
  return (
    !nombre ||
    nombre === "-" ||
    nombre === "—" ||
    nombre.startsWith("sin nombre") ||
    !numero ||
    numero === "-" ||
    numero === "—" ||
    /^s\s*\/?\s*t\b/i.test(numero)
  );
}

function TabFiltro({  activo,
  onClick,
  etiqueta,
  cantidad,
  punto,
}: {
  activo: boolean;
  onClick: () => void;
  etiqueta: string;
  cantidad: number;
  punto?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
        activo
          ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
          : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200",
      )}
    >
      {punto ? <span className={cn("size-1.5 rounded-full", punto)} aria-hidden /> : null}
      {etiqueta}
      <span
        className={cn(
          "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
          activo ? "bg-emerald-500/20 text-emerald-200" : "bg-zinc-800 text-zinc-500",
        )}
      >
        {cantidad}
      </span>
    </button>
  );
}

function FilasEsqueleto() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, indice) => (
        <tr key={indice} className="animate-pulse">
          {Array.from({ length: 9 }).map((__, celda) => (
            <td key={celda} className="px-3 py-3">
              <div className="h-3 rounded bg-zinc-800" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
