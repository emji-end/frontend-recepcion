"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  FilterX,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  TrendingUp,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/components/ui/utils";
import { FLUJO_ESTADOS, META_ESTADO, type EstadoOrden } from "@/core/domain/estados";
import {
  calcularSaldo,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  calcularAlertaTiempo,
  estadoActualDe,
  esEditadaRecientemente,
  esOrdenActiva,
  formatearFecha,
} from "@/core/utils/tiempos";
import { OrdenesTable } from "@/modules/seguimiento/components/ordenes-table";

interface Filtros {
  sucursal: string;
  tecnico: string;
  tipoEquipo: string;
  desde: string;
  hasta: string;
}

const FILTROS_VACIOS: Filtros = {
  sucursal: "TODAS",
  tecnico: "TODOS",
  tipoEquipo: "TODOS",
  desde: "",
  hasta: "",
};

type OrdenTablero = "RECIENTES" | "ANTIGUAS" | "EDITADAS" | "ENTREGA" | "TOTAL";

function fechaMs(valor?: string): number {
  if (!valor) return 0;
  const ms = new Date(valor).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/** Última actividad: edición, registro en sistema o recepción. */
function fechaActividad(orden: OrdenServicio): number {
  const recepcion = fechaMs(orden.fechaRecepcion);
  // Los registros importados conservan su fecha histórica de recepción; no se
  // deben saltar al inicio solo porque se importaron hoy.
  const base = orden.origen ? recepcion : Math.max(fechaMs(orden.creadoEn), recepcion);
  return Math.max(fechaMs(orden.actualizadoEn), base);
}

/** Registros incompletos (sin cliente o sin N° de servicio) van siempre al final. */
function registroIncompleto(orden: OrdenServicio): boolean {
  const numero = orden.numeroServicio.trim();
  const nombre = orden.clienteNombre.trim().toLowerCase();
  const sinNombre =
    !nombre || nombre === "-" || nombre === "—" || nombre.startsWith("sin nombre");
  const sinNumero =
    !numero ||
    numero === "-" ||
    numero === "—" ||
    /^s\s*\/?\s*t\b/i.test(numero);
  return sinNombre || sinNumero;
}

function ordenarOrdenes(
  ordenes: readonly OrdenServicio[],
  criterio: OrdenTablero,
): OrdenServicio[] {
  return [...ordenes].sort((a, b) => {
    const incompletoA = registroIncompleto(a);
    const incompletoB = registroIncompleto(b);
    if (incompletoA !== incompletoB) return incompletoA ? 1 : -1;

    if (criterio === "RECIENTES") {
      // Primero lo editado en las últimas 24 h; luego la actividad más reciente.
      const editadaA = esEditadaRecientemente(a);
      const editadaB = esEditadaRecientemente(b);
      if (editadaA !== editadaB) return editadaA ? -1 : 1;
      if (editadaA && editadaB) {
        return fechaMs(b.actualizadoEn) - fechaMs(a.actualizadoEn);
      }
      return fechaActividad(b) - fechaActividad(a);
    }

    if (criterio === "ANTIGUAS") {
      const fechaA = fechaMs(a.fechaRecepcion);
      const fechaB = fechaMs(b.fechaRecepcion);
      if (fechaA === 0 && fechaB !== 0) return 1;
      if (fechaB === 0 && fechaA !== 0) return -1;
      return fechaA - fechaB;
    }

    if (criterio === "EDITADAS") {
      return (
        fechaMs(b.actualizadoEn) - fechaMs(a.actualizadoEn) ||
        fechaActividad(b) - fechaActividad(a)
      );
    }

    if (criterio === "ENTREGA") {
      const fechaA = a.fechaEntregaEstimada
        ? fechaMs(a.fechaEntregaEstimada)
        : Number.POSITIVE_INFINITY;
      const fechaB = b.fechaEntregaEstimada
        ? fechaMs(b.fechaEntregaEstimada)
        : Number.POSITIVE_INFINITY;
      return fechaA - fechaB;
    }

    return b.totalBs - a.totalBs || fechaActividad(b) - fechaActividad(a);
  });
}

function rangoFechas(ordenes: readonly OrdenServicio[]): { desde?: string; hasta?: string } {
  let minimo = Number.POSITIVE_INFINITY;
  let maximo = Number.NEGATIVE_INFINITY;
  for (const orden of ordenes) {
    const valor = new Date(orden.fechaRecepcion).getTime();
    if (!Number.isFinite(valor)) continue;
    minimo = Math.min(minimo, valor);
    maximo = Math.max(maximo, valor);
  }
  if (!Number.isFinite(minimo) || !Number.isFinite(maximo)) return {};
  return {
    desde: new Date(minimo).toISOString(),
    hasta: new Date(maximo).toISOString(),
  };
}

const ETIQUETA_CRITERIO: Record<OrdenTablero, string> = {
  RECIENTES: "editados y nuevos primero",
  ANTIGUAS: "registro más antiguo primero",
  EDITADAS: "última edición primero",
  ENTREGA: "entrega estimada más próxima",
  TOTAL: "mayor total primero",
};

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

  const filtradas = useMemo(() => {
    return ordenes.filter((orden) => {
      if (filtros.sucursal !== "TODAS" && orden.sucursal !== filtros.sucursal) return false;
      if (filtros.tipoEquipo !== "TODOS" && orden.equipoTipo !== filtros.tipoEquipo) return false;
      if (
        filtros.tecnico !== "TODOS" &&
        !orden.tecnicos.includes(filtros.tecnico) &&
        orden.tecnicoAsignado !== filtros.tecnico
      ) {
        return false;
      }
      const dia = orden.fechaRecepcion.slice(0, 10);
      if (filtros.desde && dia < filtros.desde) return false;
      if (filtros.hasta && dia > filtros.hasta) return false;
      return true;
    });
  }, [ordenes, filtros]);

  /** El tablero muestra por defecto el registro más reciente primero. */
  const ordenadas = useMemo(() => ordenarOrdenes(filtradas, criterio), [filtradas, criterio]);

  const resumen = useMemo(() => {
    const activas = filtradas.filter(esOrdenActiva);
    const porEstado = new Map<EstadoOrden, number>();
    for (const estado of FLUJO_ESTADOS) porEstado.set(estado, 0);
    for (const orden of filtradas) {
      const estado = estadoActualDe(orden);
      porEstado.set(estado, (porEstado.get(estado) ?? 0) + 1);
    }

    const porSucursal = new Map<string, number>();
    for (const orden of activas) {
      porSucursal.set(orden.sucursal, (porSucursal.get(orden.sucursal) ?? 0) + 1);
    }

    const porEquipo = new Map<string, { etiqueta: string; total: number }>();
    for (const orden of filtradas) {
      const actual = porEquipo.get(orden.equipoTipo);
      if (actual) {
        actual.total += 1;
      } else {
        porEquipo.set(orden.equipoTipo, {
          etiqueta: orden.equipoTipoEtiqueta || orden.equipoTipo,
          total: 1,
        });
      }
    }

    const porTecnico = new Map<string, number>();
    for (const orden of activas) {
      for (const nombre of orden.tecnicos) {
        porTecnico.set(nombre, (porTecnico.get(nombre) ?? 0) + 1);
      }
    }

    return {
      activos: activas.length,
      enDiagnostico: porEstado.get("EN_DIAGNOSTICO") ?? 0,
      enQa: porEstado.get("EN_QA") ?? 0,
      listos: porEstado.get("LISTO_PARA_ENTREGAR") ?? 0,
      retrasadas: activas.filter((orden) => calcularAlertaTiempo(orden) === "retrasado").length,
      sinSolucion: porEstado.get("SIN_SOLUCION") ?? 0,
      editadas: filtradas.filter((orden) => esEditadaRecientemente(orden)).length,
      ingresos: filtradas.reduce((total, orden) => total + orden.totalBs, 0),
      cobrado: filtradas.reduce((total, orden) => total + orden.totalCobrado, 0),
      saldo: filtradas.reduce((total, orden) => total + Math.max(0, calcularSaldo(orden)), 0),
      porEstado,
      porSucursal: [...porSucursal.entries()].sort((a, b) => b[1] - a[1]),
      porEquipo: [...porEquipo.values()].sort((a, b) => b.total - a.total),
      topTecnicos: [...porTecnico.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [filtradas]);

  const hayFiltros =
    filtros.sucursal !== "TODAS" ||
    filtros.tecnico !== "TODOS" ||
    filtros.tipoEquipo !== "TODOS" ||
    Boolean(filtros.desde) ||
    Boolean(filtros.hasta);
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

      <Card className="p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[8.5rem] flex-1">
            <label htmlFor="f-sucursal" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Sucursal
            </label>
            <Select
              id="f-sucursal"
              value={filtros.sucursal}
              onChange={(e) => setFiltros((f) => ({ ...f, sucursal: e.target.value }))}
            >
              <option value="TODAS">Todas</option>
              {sucursales.map((sucursal) => (
                <option key={sucursal} value={sucursal}>
                  {sucursal}
                </option>
              ))}
            </Select>
          </div>
          <div className="min-w-[10rem] flex-1">
            <label htmlFor="f-tecnico" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Técnico
            </label>
            <Select
              id="f-tecnico"
              value={filtros.tecnico}
              onChange={(e) => setFiltros((f) => ({ ...f, tecnico: e.target.value }))}
            >
              <option value="TODOS">Todos</option>
              {tecnicos.map((tecnico) => (
                <option key={tecnico} value={tecnico}>
                  {tecnico}
                </option>
              ))}
            </Select>
          </div>
          <div className="min-w-[8rem]">
            <label htmlFor="f-equipo" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Equipo
            </label>
            <Select
              id="f-equipo"
              value={filtros.tipoEquipo}
              onChange={(e) => setFiltros((f) => ({ ...f, tipoEquipo: e.target.value }))}
            >
              <option value="TODOS">Todos</option>
              {tiposEquipo.map((tipo) => (
                <option key={tipo.id} value={tipo.id}>
                  {tipo.etiqueta}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="f-desde" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Desde
            </label>
            <Input
              id="f-desde"
              type="date"
              value={filtros.desde}
              onChange={(e) => setFiltros((f) => ({ ...f, desde: e.target.value }))}
              className="w-[9.5rem]"
            />
          </div>
          <div>
            <label htmlFor="f-hasta" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Hasta
            </label>
            <Input
              id="f-hasta"
              type="date"
              value={filtros.hasta}
              onChange={(e) => setFiltros((f) => ({ ...f, hasta: e.target.value }))}
              className="w-[9.5rem]"
            />
          </div>
          <div className="min-w-[11rem]">
            <label htmlFor="f-orden" className="mb-1 block text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              Orden
            </label>
            <Select
              id="f-orden"
              value={criterio}
              onChange={(e) => setCriterio(e.target.value as OrdenTablero)}
            >
              <option value="RECIENTES">Actividad reciente (editados/nuevos)</option>
              <option value="ANTIGUAS">Registro más antiguo</option>
              <option value="EDITADAS">Última edición</option>
              <option value="ENTREGA">Entrega estimada</option>
              <option value="TOTAL">Mayor total</option>
            </Select>
          </div>
          {hayFiltros ? (
            <Button variant="ghost" size="sm" onClick={() => setFiltros(FILTROS_VACIOS)}>
              <FilterX aria-hidden /> Limpiar
            </Button>
          ) : null}
          <p className="ml-auto text-[11px] text-zinc-500">
            {filtradas.length} de {ordenes.length} órdenes
          </p>
        </div>
        <p className="mt-2 border-t border-zinc-800 pt-2 text-[10px] text-zinc-600">
          <span className="text-zinc-500">Orden por actividad:</span> primero los editados en las
          últimas 24 h y los registros nuevos; los registros sin nombre o sin N° de servicio quedan
          siempre al final.
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Órdenes activas" valor={String(resumen.activos)} detalle="En taller" icono={Wrench} />
        <Kpi etiqueta="En diagnóstico" valor={String(resumen.enDiagnostico)} detalle="Evaluación" icono={Activity} tono="sky" />
        <Kpi etiqueta="En QA" valor={String(resumen.enQa)} detalle="Verificación" icono={ClipboardCheck} tono="cyan" />
        <Kpi etiqueta="Listos para entregar" valor={String(resumen.listos)} detalle="Esperando cliente" icono={PackageCheck} tono="emerald" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Retrasadas" valor={String(resumen.retrasadas)} detalle="SLA vencido o +24 h" icono={AlertTriangle} tono="red" />
        <Kpi etiqueta="Sin solución" valor={String(resumen.sinSolucion)} detalle="Cerradas sin reparación" icono={Activity} />
        <Kpi etiqueta="Ingresos aprobados" valor={formatearBs(resumen.ingresos)} detalle={`Cobrado: ${formatearBs(resumen.cobrado)}`} icono={TrendingUp} tono="emerald" />
        <Kpi etiqueta="Saldo pendiente" valor={formatearBs(resumen.saldo)} detalle="Total - anticipo - cobrado" icono={Banknote} tono="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Servicios por estado
            </h2>
            <span className="text-[10px] text-zinc-500">
              Filtros aplicados · {resumen.editadas} editada(s) en 24 h
            </span>
          </div>
          <ul className="space-y-2">
            {FLUJO_ESTADOS.map((estado) => {
              const valor = resumen.porEstado.get(estado) ?? 0;
              const total = Math.max(1, filtradas.length);
              return (
                <li key={estado} className="flex items-center gap-2 text-xs">
                  <span className={cn("size-1.5 shrink-0 rounded-full", META_ESTADO[estado].punto)} />
                  <span className="w-40 shrink-0 text-zinc-400">{META_ESTADO[estado].etiqueta}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-800">
                    <span
                      className={cn("block h-full rounded-full", META_ESTADO[estado].punto)}
                      style={{ width: `${(valor / total) * 100}%` }}
                    />
                  </span>
                  <span className="w-8 text-right tabular-nums text-zinc-300">{valor}</span>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Activas por sucursal
          </h2>
          {resumen.porSucursal.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin datos.</p>
          ) : (
            <ul className="space-y-2">
              {resumen.porSucursal.map(([sucursal, valor]) => {
                const max = Math.max(1, ...resumen.porSucursal.map(([, n]) => n));
                return (
                  <li key={sucursal} className="text-xs">
                    <div className="mb-1 flex justify-between text-zinc-400">
                      <span>{sucursal}</span>
                      <span className="tabular-nums text-zinc-300">{valor}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(valor / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Por tipo de equipo
          </h2>
          <ul className="space-y-1 text-xs text-zinc-400">
            {resumen.porEquipo.map((equipo) => (
              <li key={equipo.etiqueta} className="flex justify-between">
                <span>{equipo.etiqueta}</span>
                <span className="tabular-nums text-zinc-300">{equipo.total}</span>
              </li>
            ))}
          </ul>

          <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">
            Carga por técnico
          </h2>
          {resumen.topTecnicos.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin datos.</p>
          ) : (
            <ul className="space-y-1 text-xs text-zinc-400">
              {resumen.topTecnicos.map(([nombre, valor]) => (
                <li key={nombre} className="flex justify-between">
                  <span>{nombre}</span>
                  <span className="tabular-nums text-zinc-300">{valor}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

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

function Kpi({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono = "zinc",
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  icono: typeof Wrench;
  tono?: "zinc" | "sky" | "cyan" | "emerald" | "red" | "amber";
}) {
  const estilos: Record<string, string> = {
    zinc: "border-zinc-700 bg-zinc-800/70 text-zinc-200",
    sky: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    cyan: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
    emerald: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    red: "border-red-500/40 bg-red-500/10 text-red-300",
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  };

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 truncate text-2xl font-bold tabular-nums text-zinc-50">{valor}</p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{detalle}</p>
        </div>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg border", estilos[tono])}>
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}
