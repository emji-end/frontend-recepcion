import { FLUJO_ESTADOS, type EstadoOrden } from "@/core/domain/estados";
import { calcularSaldo, type OrdenServicio } from "@/core/domain/orden";
import {
  calcularAlertaTiempo,
  esEditadaRecientemente,
  esOrdenActiva,
  estadoActualDe,
} from "@/core/utils/tiempos";

export interface ResumenTablero {
  activos: number;
  enDiagnostico: number;
  enQa: number;
  listos: number;
  retrasadas: number;
  sinSolucion: number;
  editadas: number;
  ingresos: number;
  cobrado: number;
  saldo: number;
  porEstado: Map<EstadoOrden, number>;
  porSucursal: [string, number][];
  porEquipo: { etiqueta: string; total: number }[];
  topTecnicos: [string, number][];
}

export function calcularResumen(ordenes: readonly OrdenServicio[]): ResumenTablero {
  const activas = ordenes.filter(esOrdenActiva);
  const porEstado = new Map<EstadoOrden, number>();
  for (const estado of FLUJO_ESTADOS) porEstado.set(estado, 0);
  for (const orden of ordenes) {
    const estado = estadoActualDe(orden);
    porEstado.set(estado, (porEstado.get(estado) ?? 0) + 1);
  }

  const porSucursal = new Map<string, number>();
  for (const orden of activas) {
    porSucursal.set(orden.sucursal, (porSucursal.get(orden.sucursal) ?? 0) + 1);
  }

  const porEquipo = new Map<string, { etiqueta: string; total: number }>();
  for (const orden of ordenes) {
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
    editadas: ordenes.filter((orden) => esEditadaRecientemente(orden)).length,
    ingresos: ordenes.reduce((total, orden) => total + orden.totalBs, 0),
    cobrado: ordenes.reduce((total, orden) => total + orden.totalCobrado, 0),
    saldo: ordenes.reduce((total, orden) => total + Math.max(0, calcularSaldo(orden)), 0),
    porEstado,
    porSucursal: [...porSucursal.entries()].sort((a, b) => b[1] - a[1]),
    porEquipo: [...porEquipo.values()].sort((a, b) => b.total - a.total),
    topTecnicos: [...porTecnico.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}

export function hayFiltrosActivos(filtros: {
  sucursal: string;
  tecnico: string;
  tipoEquipo: string;
  desde: string;
  hasta: string;
}): boolean {
  return (
    filtros.sucursal !== "TODAS" ||
    filtros.tecnico !== "TODOS" ||
    filtros.tipoEquipo !== "TODOS" ||
    Boolean(filtros.desde) ||
    Boolean(filtros.hasta)
  );
}
