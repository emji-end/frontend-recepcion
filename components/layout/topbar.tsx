"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calendar,
  ClipboardCheck,
  Menu,
  UserRound,
  X,
} from "lucide-react";

import { Select } from "@/components/ui/select";
import { formatearBs, type OrdenServicio } from "@/core/domain/orden";
import {
  EVENTO_ORDENES,
  ordenRepository,
} from "@/core/repositories/local-orden.repository";
import {
  META_ROL,
  USUARIOS_DEMO,
  usuarioPorId,
} from "@/core/domain/usuario";
import { guardarUsuario } from "@/core/utils/sesion";
import { estadoActualDe } from "@/core/utils/tiempos";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import { BusquedaGlobal } from "./busqueda-global";

function tituloDeRuta(pathname: string): string {
  if (pathname === "/") return "Tablero";
  if (pathname === "/ordenes/nueva") return "Nueva recepción";
  if (pathname.startsWith("/ordenes/")) return "Detalle de orden";
  if (pathname.startsWith("/clientes/")) return "Ficha del cliente";
  if (pathname === "/clientes") return "Clientes";
  if (pathname === "/tecnicos") return "Técnicos y tiempos";
  if (pathname === "/tarifario") return "Tarifario";
  if (pathname === "/pedidos") return "Pedidos / Repuestos";
  if (pathname === "/importar") return "Importar Excel";
  if (pathname === "/taller") return "Área técnica";
  return "COMPMASTER";
}

function claveDiaLocal(ms: number): string {
  const fecha = new Date(ms);
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface TopbarProps {
  onAbrirMenu: () => void;
}

/** Barra superior: [menú] [sección + sucursal] · [búsqueda] · [reporte del día] · [usuario]. */
export function Topbar({ onAbrirMenu }: TopbarProps) {
  const usuario = useUsuario();
  const meta = META_ROL[usuario.rol];
  const ahora = useAhora();
  const [abiertoReporte, setAbiertoReporte] = useState(false);
  const [ordenes, setOrdenes] = useState<readonly OrdenServicio[]>([]);
  const [fechaHoy, setFechaHoy] = useState<string>("");
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>("");

  const cargarOrdenes = useCallback(async () => {
    try {
      const lista = await ordenRepository.getAll();
      setOrdenes(lista);
    } catch {
      setOrdenes([]);
    }
  }, []);

  useEffect(() => {
    if (ahora > 0) {
      const hoyLocal = claveDiaLocal(ahora);
      setFechaHoy(hoyLocal);
      setFechaSeleccionada((actual) => actual || hoyLocal);
    }
  }, [ahora]);

  useEffect(() => {
    if (!abiertoReporte) return;
    const baseMs = ahora > 0 ? ahora : new Date().getTime();
    const hoyLocal = claveDiaLocal(baseMs);
    setFechaHoy(hoyLocal);
    setFechaSeleccionada((actual) => actual || hoyLocal);

    void cargarOrdenes();

    const alCambiarOrdenes = () => {
      void cargarOrdenes();
    };
    window.addEventListener(EVENTO_ORDENES, alCambiarOrdenes);
    return () => {
      window.removeEventListener(EVENTO_ORDENES, alCambiarOrdenes);
    };
  }, [abiertoReporte, ahora, cargarOrdenes]);

  const resumenDia = useMemo(() => {
    if (!fechaSeleccionada) {
      return {
        recibidas: 0,
        entregadas: 0,
        editadas: 0,
        cobrado: 0,
      };
    }

    let recibidas = 0;
    let entregadas = 0;
    let editadas = 0;
    let cobrado = 0;

    for (const orden of ordenes) {
      if (orden.fechaRecepcion?.slice(0, 10) === fechaSeleccionada) {
        recibidas += 1;
      }
      if (
        orden.fechaEntregaReal?.slice(0, 10) === fechaSeleccionada ||
        (estadoActualDe(orden) === "ENTREGADO" &&
          orden.actualizadoEn?.slice(0, 10) === fechaSeleccionada)
      ) {
        entregadas += 1;
      }
      if (orden.actualizadoEn?.slice(0, 10) === fechaSeleccionada) {
        editadas += 1;
      }
      if (
        orden.fechaEntregaReal?.slice(0, 10) === fechaSeleccionada ||
        orden.actualizadoEn?.slice(0, 10) === fechaSeleccionada
      ) {
        cobrado += Number(orden.totalCobrado) || 0;
      }
    }

    return {
      recibidas,
      entregadas,
      editadas,
      cobrado,
    };
  }, [ordenes, fechaSeleccionada]);

  const esHoySeleccionado =
    Boolean(fechaHoy) && fechaSeleccionada === fechaHoy;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-background/80 backdrop-blur-md">
        <div className="flex h-14 items-center gap-3 px-3 sm:px-5 lg:px-8">
          <button
            type="button"
            onClick={onAbrirMenu}
            className="-ml-1 rounded-md p-2 text-muted transition-colors hover:bg-surface-2 hover:text-foreground lg:hidden"
            aria-label="Abrir menú"
          >
            <Menu className="size-5" aria-hidden />
          </button>

          <div className="flex min-w-0 shrink-0 flex-col leading-tight">
            <span className="hidden items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-subtle md:flex">
              <Building2 className="size-3" aria-hidden />
              Sucursal
              <span className="rounded-full border border-brand/30 bg-brand-soft px-1.5 py-px text-[9px] font-semibold text-brand">
                CENTRAL
              </span>
            </span>
            <span className="truncate text-sm font-semibold text-foreground">
              <Suspense fallback="COMPMASTER">
                <TituloSeccion />
              </Suspense>
            </span>
          </div>

          <div className="min-w-0 flex-1 md:mx-4 md:max-w-md lg:max-w-lg">
            <BusquedaGlobal />
          </div>

          <button
            type="button"
            onClick={() => setAbiertoReporte(true)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-muted transition-colors hover:border-brand/40 hover:bg-surface-2 hover:text-foreground md:text-xs"
            title="Ver reporte por fecha"
          >
            <ClipboardCheck className="size-3.5 text-brand" aria-hidden />
            <span className="hidden sm:inline">Reporte del día</span>
          </button>

          <div className="relative ml-auto hidden shrink-0 sm:block md:ml-0">
            <UserRound
              className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <Select
              aria-label="Usuario y rol activo"
              title={`${meta.etiqueta} · ${meta.descripcion}`}
              value={usuario.id}
              onChange={(evento) =>
                guardarUsuario(usuarioPorId(evento.target.value))
              }
              className="h-8 w-[9rem] border-line bg-surface pl-7 text-[11px] text-muted md:w-[11rem] md:text-xs"
            >
              {USUARIOS_DEMO.map((opcion) => (
                <option key={opcion.id} value={opcion.id}>
                  {opcion.nombre} · {META_ROL[opcion.rol].etiqueta}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </header>

      {abiertoReporte ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setAbiertoReporte(false)}
        >
          <div
            className="w-full max-w-md rounded-card border border-line bg-surface p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  Reporte del día
                </h2>
                <p className="text-xs text-subtle">
                  {esHoySeleccionado
                    ? `Resumen de hoy · ${fechaSeleccionada}`
                    : fechaSeleccionada
                      ? `Resumen de la fecha · ${fechaSeleccionada}`
                      : "Selecciona una fecha para consultar"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbiertoReporte(false)}
                className="rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
                aria-label="Cerrar reporte del día"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <label
                htmlFor="fecha-reporte-dia"
                className="relative flex flex-1 items-center"
              >
                <Calendar
                  className="pointer-events-none absolute left-2.5 size-3.5 text-subtle"
                  aria-hidden
                />
                <input
                  id="fecha-reporte-dia"
                  type="date"
                  value={fechaSeleccionada}
                  onChange={(evento) => setFechaSeleccionada(evento.target.value)}
                  className="h-9 w-full rounded-md border border-line bg-surface-2/60 pl-8 pr-3 text-xs text-foreground outline-none transition-colors focus:border-brand"
                />
              </label>

              {fechaHoy && !esHoySeleccionado ? (
                <button
                  type="button"
                  onClick={() => setFechaSeleccionada(fechaHoy)}
                  className="h-9 shrink-0 rounded-md border border-brand/40 bg-brand-soft px-3 text-xs font-medium text-brand transition-colors hover:bg-brand/20"
                >
                  Hoy
                </button>
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-line bg-surface-2/60 p-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                  Ingresadas
                </p>
                <p className="num mt-1 text-lg font-bold text-foreground">
                  {resumenDia.recibidas}
                </p>
              </div>

              <div className="rounded-lg border border-line bg-surface-2/60 p-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                  Entregadas
                </p>
                <p className="num mt-1 text-lg font-bold text-emerald-400">
                  {resumenDia.entregadas}
                </p>
              </div>

              <div className="rounded-lg border border-line bg-surface-2/60 p-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                  Editadas en la fecha
                </p>
                <p className="num mt-1 text-lg font-bold text-foreground">
                  {resumenDia.editadas}
                </p>
              </div>

              <div className="rounded-lg border border-line bg-surface-2/60 p-3">
                <p className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                  Cobrado en la fecha
                </p>
                <p className="num mt-1 text-lg font-bold text-brand">
                  {formatearBs(resumenDia.cobrado)}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Aislado en Suspense para no bloquear el prerender del armazón. */
function TituloSeccion() {
  const pathname = usePathname();
  return <>{tituloDeRuta(pathname)}</>;
}