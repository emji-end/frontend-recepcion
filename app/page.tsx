"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { OrdenServicio } from "@/core/domain/orden";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { formatearFecha } from "@/core/utils/tiempos";
import { OrdenesTable } from "@/modules/seguimiento/components/ordenes-table";
import { TableroFiltros } from "@/modules/tablero/components/tablero-filtros";
import { TableroKpis } from "@/modules/tablero/components/tablero-kpis";
import { TableroResumen } from "@/modules/tablero/components/tablero-resumen";
import { calcularResumen, hayFiltrosActivos } from "@/modules/tablero/utils/resumen";
import {
  ETIQUETA_CRITERIO,
  FILTROS_VACIOS,
  filtrarOrdenes,
  ordenarOrdenes,
  rangoFechas,
  type Filtros,
  type OrdenTablero,
} from "@/modules/tablero/utils/tablero";

export default function TableroPage() {
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [fechaHoy, setFechaHoy] = useState("");
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [criterio, setCriterio] = useState<OrdenTablero>("RECIENTES");

  const cargar = useCallback(async (mostrarCarga = false): Promise<void> => {
    if (mostrarCarga) setActualizando(true);
    try {
      setOrdenes(await ordenRepository.getAll());
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    void ordenRepository.getAll().then((lista) => {
      if (!activo) return;
      setOrdenes(lista);
      setCargando(false);
    });
    const alCambiar = () => void cargar();
    window.addEventListener(EVENTO_ORDENES, alCambiar);
    return () => {
      activo = false;
      window.removeEventListener(EVENTO_ORDENES, alCambiar);
    };
  }, [cargar]);

  useEffect(() => {
    const temporizador = setTimeout(() => {
      setFechaHoy(
        new Intl.DateTimeFormat("es-BO", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date()),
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

  const filtradas = useMemo(() => filtrarOrdenes(ordenes, filtros), [ordenes, filtros]);

  /** El tablero muestra por defecto el registro más reciente primero. */
  const ordenadas = useMemo(() => ordenarOrdenes(filtradas, criterio), [filtradas, criterio]);

  const resumen = useMemo(() => calcularResumen(filtradas), [filtradas]);

  const hayFiltros = hayFiltrosActivos(filtros);
  const rango = rangoFechas(filtradas);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            Tablero de control
          </h1>
          <p className="text-xs capitalize text-zinc-500">{fechaHoy || "Cargando fecha…"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void cargar(true)}
            disabled={actualizando}
          >
            {actualizando ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw aria-hidden />
            )}
            Actualizar
          </Button>
          <Button asChild size="sm">
            <Link href="/ordenes/nueva">
              <Plus aria-hidden /> Nueva recepción
            </Link>
          </Button>
        </div>
      </div>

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

      <TableroKpis resumen={resumen} />

      <TableroResumen resumen={resumen} totalFiltradas={filtradas.length} />

      <div className="flex flex-col gap-1 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <p>
          {formatearFecha(rango.desde)} — {formatearFecha(rango.hasta)} · {filtradas.length}{" "}
          órdenes · <span className="text-zinc-400">{ETIQUETA_CRITERIO[criterio]}</span>
        </p>
        <Link href="/clientes" className="shrink-0 text-emerald-400 hover:text-emerald-300">
          Ver clientes →
        </Link>
      </div>

      <OrdenesTable ordenes={ordenadas} cargando={cargando} />
    </div>
  );
}
