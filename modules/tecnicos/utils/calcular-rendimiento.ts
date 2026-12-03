"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import type { RendimientoTecnico, Tecnico } from "@/core/domain/tecnico";
import { normalizarNombreTecnico } from "@/core/domain/tecnico";
import { estadoActualDe, esOrdenActiva } from "@/core/utils/tiempos";

export interface ResumenTiempos {
  activos: number;
  entregados: number;
  promedio: number | null;
}

/** Rendimiento por técnico calculado desde las órdenes (nombres normalizados). */
export function calcularRendimiento(
  tecnicos: readonly Tecnico[],
  ordenes: readonly OrdenServicio[],
): RendimientoTecnico[] {
  return tecnicos.map((tecnico) => {
    const clave = normalizarNombreTecnico(tecnico.nombre);
    const asignadas = ordenes.filter((orden) =>
      orden.tecnicos.some((nombre) => normalizarNombreTecnico(nombre) === clave) ||
      normalizarNombreTecnico(orden.tecnicoAsignado) === clave,
    );
    const entregadas = asignadas.filter((orden) => estadoActualDe(orden) === "ENTREGADO");
    const conFecha = entregadas.filter((orden) => orden.fechaEntregaReal);
    const promedioDias =
      conFecha.length === 0
        ? null
        : conFecha.reduce((total, orden) => {
            const inicio = new Date(orden.fechaRecepcion).getTime();
            const fin = new Date(orden.fechaEntregaReal ?? "").getTime();
            return total + Math.max(0, (fin - inicio) / 86_400_000);
          }, 0) / conFecha.length;

    return {
      tecnico,
      asignados: asignadas.length,
      activos: asignadas.filter(esOrdenActiva).length,
      entregados: entregadas.length,
      sinSolucion: asignadas.filter((orden) => estadoActualDe(orden) === "SIN_SOLUCION").length,
      totalAprobadoBs: asignadas.reduce((total, orden) => total + orden.totalBs, 0),
      promedioDias,
    };
  });
}

/** Totales de carga activa, entregas y promedio de días del rendimiento. */
export function resumirTiempos(rendimiento: readonly RendimientoTecnico[]): ResumenTiempos {
  const activos = rendimiento.reduce((total, fila) => total + fila.activos, 0);
  const entregados = rendimiento.reduce((total, fila) => total + fila.entregados, 0);
  const promedios = rendimiento
    .map((fila) => fila.promedioDias)
    .filter((valor): valor is number => valor !== null);
  return {
    activos,
    entregados,
    promedio: promedios.length
      ? promedios.reduce((total, valor) => total + valor, 0) / promedios.length
      : null,
  };
}
