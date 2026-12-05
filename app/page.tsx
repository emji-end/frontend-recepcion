"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, ChevronDown, Loader2, Plus, RefreshCw, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Cliente } from "@/core/domain/cliente";
import type { OrdenServicio } from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFecha } from "@/core/utils/tiempos";
import { ClientesEnBusqueda } from "@/modules/clientes/components/clientes-en-busqueda";
import { construirClientes } from "@/modules/clientes/utils/construir-clientes";
import { OrdenesTable } from "@/modules/seguimiento/components/ordenes-table";
import { TableroFiltros } from "@/modules/tablero/components/tablero-filtros";
import { TableroKpis } from "@/modules/tablero/components/tablero-kpis";
import { TableroResumen } from "@/modules/tablero/components/tablero-resumen";
import { calcularResumen, hayFiltrosActivos } from "@/modules/tablero/utils/resumen";
import {
  FILTROS_VACIOS,
  filtrarOrdenes,
  ordenarOrdenes,
  rangoFechas,
  type Filtros,
  type OrdenTablero,
} from "@/modules/tablero/utils/tablero";

/** Botón que despliega o pliega un bloque secundario. */
function BotonPlegable({
  abierto,
  onClick,
  icono,
  children,
  activo = false,
}: {
  abierto: boolean;
  onClick: () => void;
  icono: React.ReactNode;
  children: React.ReactNode;
  activo?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={abierto}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-foreground"
    >
      {icono}
      {children}
      {activo ? <span className="size-1.5 rounded-full bg-brand" aria-label="Hay filtros activos" /> : null}
      <ChevronDown
        className={`size-3.5 transition-transform ${abierto ? "rotate-180" : ""}`}
        aria-hidden
      />
    </button>
  );
}

export default function TableroPage() {
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [fechaHoy, setFechaHoy] = useState("");
  /** Hora actual en ms. Se fija en el navegador (0 hasta que monta). */
  const [ahoraMs, setAhoraMs] = useState(0);
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [criterio, setCriterio] = useState<OrdenTablero>("RECIENTES");
  const [verFiltros, setVerFiltros] = useState(false);
  const [verResumen, setVerResumen] = useState(false);
  const [clienteSel, setClienteSel] = useState<string | null>(null);

  const cargar = useCallback(async (mostrarCarga = false): Promise<void> => {
    if (mostrarCarga) setActualizando(true);
    try {
      const [listaOrdenes, listaClientes] = await Promise.all([
        ordenRepository.getAll(),
        clienteRepository.getAll(),
      ]);
      setOrdenes(listaOrdenes);
      setClientes(listaClientes);
      // Al refrescar, también se actualiza la referencia de "ahora".
      setAhoraMs(Date.now());
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    void Promise.all([ordenRepository.getAll(), clienteRepository.getAll()]).then(
      ([listaOrdenes, listaClientes]) => {
        if (!activo) return;
        setOrdenes(listaOrdenes);
        setClientes(listaClientes);
        setCargando(false);
      },
    );
    const alCambiar = () => void cargar();
    window.addEventListener(EVENTO_ORDENES, alCambiar);
    window.addEventListener(EVENTO_CLIENTES, alCambiar);
    return () => {
      activo = false;
      window.removeEventListener(EVENTO_ORDENES, alCambiar);
      window.removeEventListener(EVENTO_CLIENTES, alCambiar);
    };
  }, [cargar]);

  useEffect(() => {
    const temporizador = setTimeout(() => {
      const ahora = new Date();
      setAhoraMs(ahora.getTime());
      setFechaHoy(
        new Intl.DateTimeFormat("es-BO", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(ahora),
      );
    }, 0);
    return () => clearTimeout(temporizador);
  }, []);

  const sucursales = useMemo(
    () => [...new Set(ordenes.map((orden) => orden.sucursal).filter(Boolean))].sort(),
    [ordenes],
  );
  const tecnicos = useMemo(() => {
    const nombres = new Set<string>();
    for (const orden of ordenes) {
      for (const nombre of orden.tecnicos) if (nombre.trim()) nombres.add(nombre.trim());
    }
    return [...nombres].sort((a, b) => a.localeCompare(b));
  }, [ordenes]);

  const tiposEquipo = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const orden of ordenes) {
      if (!mapa.has(orden.equipoTipo)) {
        mapa.set(orden.equipoTipo, orden.equipoTipoEtiqueta || orden.equipoTipo);
      }
    }
    return [...mapa.entries()]
      .map(([id, etiqueta]) => ({ id, etiqueta }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
  }, [ordenes]);

  /** Clientes con ficha + derivados de órdenes, para la ficha rápida. */
  const resumenesClientes = useMemo(
    () => construirClientes(clientes, ordenes),
    [clientes, ordenes],
  );

  const filtradas = useMemo(() => filtrarOrdenes(ordenes, filtros), [ordenes, filtros]);

  /** Lo último que pasó (registro nuevo o edición) va primero. */
  const ordenadas = useMemo(
    () => ordenarOrdenes(filtradas, criterio, ahoraMs),
    [filtradas, criterio, ahoraMs],
  );

  const resumen = useMemo(() => calcularResumen(filtradas), [filtradas]);

  const hayFiltros = hayFiltrosActivos(filtros);
  const rango = rangoFechas(filtradas);

  return (
    <div className="space-y-5">
      {/* Cabecera */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Órdenes de servicio
          </h1>
          <p className="text-xs capitalize text-subtle">{fechaHoy || "Cargando fecha…"}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void cargar(true)}
            disabled={actualizando}
            aria-label="Actualizar datos"
          >
            {actualizando ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw aria-hidden />
            )}
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
          <Button asChild size="sm">
            <Link href="/ordenes/nueva">
              <Plus aria-hidden />
              <span className="hidden sm:inline">Nueva recepción</span>
              <span className="sm:hidden">Nueva</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Herramientas secundarias, plegadas por defecto */}
      <div className="flex flex-wrap items-center gap-2">
        <BotonPlegable
          abierto={verFiltros}
          onClick={() => setVerFiltros((v) => !v)}
          icono={<SlidersHorizontal className="size-3.5" aria-hidden />}
          activo={hayFiltros}
        >
          Filtros
        </BotonPlegable>
        <BotonPlegable
          abierto={verResumen}
          onClick={() => setVerResumen((v) => !v)}
          icono={<BarChart3 className="size-3.5" aria-hidden />}
        >
          Resumen
        </BotonPlegable>
      </div>

      {verFiltros ? (
        <TableroFiltros
          filtros={filtros}
          onCambiar={(campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))}
          criterio={criterio}
          onCriterio={setCriterio}
          sucursales={sucursales}
          tecnicos={tecnicos}
          tiposEquipo={tiposEquipo}
          hayFiltros={hayFiltros}
          onLimpiar={() => setFiltros(FILTROS_VACIOS)}
          mostradas={filtradas.length}
          total={ordenes.length}
        />
      ) : null}

      {verResumen ? (
        <div className="space-y-5">
          <TableroKpis resumen={resumen} />
          <TableroResumen resumen={resumen} totalFiltradas={filtradas.length} />
        </div>
      ) : null}

      {/* Lo principal: buscador, ficha del cliente y tabla de órdenes */}
      <section className="space-y-3">
        <p className="text-xs text-subtle">
          {formatearFecha(rango.desde)} — {formatearFecha(rango.hasta)}
        </p>
        <OrdenesTable
          ordenes={ordenadas}
          cargando={cargando}
          clienteId={clienteSel}
          onCambiarTexto={() => setClienteSel(null)}
          renderBusqueda={(texto, coincidencias) => (
            <ClientesEnBusqueda
              texto={texto}
              clientes={resumenesClientes}
              coincidenOrdenes={coincidencias}
              seleccionadoId={clienteSel}
              onSeleccionar={setClienteSel}
            />
          )}
        />
      </section>
    </div>
  );
}