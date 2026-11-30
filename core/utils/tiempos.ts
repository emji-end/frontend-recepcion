import { esEstadoFinal, META_ESTADO, type EstadoOrden } from "../domain/estados";
import type { OrdenServicio } from "../domain/orden";

/**
 * Cálculo de tiempos de permanencia y alertas de SLA.
 * Todo se calcula en el cliente a partir de los timestamps ISO del historial.
 */

export type NivelAlerta = "normal" | "advertencia" | "retrasado";

export interface AlertaMeta {
  etiqueta: string;
  badge: string;
  punto: string;
  texto: string;
}

export const META_ALERTA: Record<NivelAlerta, AlertaMeta> = {
  normal: {
    etiqueta: "En tiempo",
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    punto: "bg-emerald-400",
    texto: "text-emerald-300",
  },
  advertencia: {
    etiqueta: "Por vencer",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    punto: "bg-amber-400",
    texto: "text-amber-300",
  },
  retrasado: {
    etiqueta: "Retrasado",
    badge: "border-red-500/30 bg-red-500/10 text-red-300",
    punto: "bg-red-400",
    texto: "text-red-300",
  },
};

export interface TiempoEstado {
  estado: EstadoOrden;
  desde: string;
  ms: number;
  /** Ej: "Hace 3h 20m". */
  texto: string;
  alerta: NivelAlerta;
}

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

export function estadoActualDe(orden: OrdenServicio): EstadoOrden {
  return orden.estadoActual ?? orden.historialEstados.at(-1)?.estado ?? "RECIBIDO";
}

/** Órdenes que siguen en el taller (no entregadas, canceladas ni dadas de baja). */
export function esOrdenActiva(orden: OrdenServicio): boolean {
  return !esEstadoFinal(estadoActualDe(orden));
}

export function fechaEstadoActualDe(orden: OrdenServicio): string {
  return orden.historialEstados.at(-1)?.fecha ?? orden.fechaRecepcion;
}

export function formatearDuracion(ms: number): string {
  const total = Math.max(0, ms);
  const minutosTotales = Math.floor(total / MINUTO);
  const dias = Math.floor(minutosTotales / 1440);
  const horas = Math.floor((minutosTotales % 1440) / 60);
  const minutos = minutosTotales % 60;

  if (dias > 0) return `${dias}d ${horas}h`;
  if (horas > 0) return `${horas}h ${minutos}m`;
  return `${minutos}m`;
}

/**
 * Alerta de la orden:
 * - ENTREGADO nunca alerta.
 * - Fecha de entrega estimada vencida => retrasado.
 * - Más de 24 h en el mismo estado => retrasado; más de 12 h => advertencia.
 * - Menos de 4 h para la entrega estimada => advertencia.
 */
export function calcularAlertaTiempo(orden: OrdenServicio, ahora: number = Date.now()): NivelAlerta {
  const estado = estadoActualDe(orden);
  if (estado === "ENTREGADO") return "normal";

  if (orden.fechaEntregaEstimada) {
    const estimada = new Date(orden.fechaEntregaEstimada).getTime();
    if (Number.isFinite(estimada)) {
      if (ahora > estimada) return "retrasado";
      if (estimada - ahora <= 4 * HORA) return "advertencia";
    }
  }

  const desde = new Date(fechaEstadoActualDe(orden)).getTime();
  if (!Number.isFinite(desde)) return "normal";

  const enEstado = ahora - desde;
  if (enEstado >= DIA) return "retrasado";
  if (enEstado >= 12 * HORA) return "advertencia";
  return "normal";
}

export function calcularTiempoEstado(orden: OrdenServicio, ahora: number = Date.now()): TiempoEstado {
  const desde = fechaEstadoActualDe(orden);
  const inicio = new Date(desde).getTime();
  const ms = Number.isFinite(inicio) ? Math.max(0, ahora - inicio) : 0;

  return {
    estado: estadoActualDe(orden),
    desde,
    ms,
    texto: `Hace ${formatearDuracion(ms)}`,
    alerta: calcularAlertaTiempo(orden, ahora),
  };
}

/** Tiempo restante (o excedido) hasta la entrega estimada. */
export function tiempoHastaEntregaEstimada(
  orden: OrdenServicio,
  ahora: number = Date.now(),
): { texto: string; vencido: boolean } | null {
  if (!orden.fechaEntregaEstimada) return null;
  const estimada = new Date(orden.fechaEntregaEstimada).getTime();
  if (!Number.isFinite(estimada)) return null;

  const diferencia = estimada - ahora;
  if (diferencia >= 0) {
    return { texto: `Entrega en ${formatearDuracion(diferencia)}`, vencido: false };
  }
  return { texto: `Entrega vencida hace ${formatearDuracion(Math.abs(diferencia))}`, vencido: true };
}

const FORMATO_FECHA = new Intl.DateTimeFormat("es-BO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat("es-BO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatearFecha(iso?: string): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  return FORMATO_FECHA.format(fecha);
}

export function formatearFechaHora(iso?: string): string {
  if (!iso) return "—";
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "—";
  return FORMATO_FECHA_HORA.format(fecha);
}

/** Valor compatible con `<input type="datetime-local">`. */
export function aDatetimeLocal(fecha: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}T${pad(
    fecha.getHours(),
  )}:${pad(fecha.getMinutes())}`;
}

export function etiquetaEstado(estado: EstadoOrden): string {
  return META_ESTADO[estado].etiqueta;
}

/**
 * Una orden se considera "editada recientemente" si sus datos se modificaron
 * después de crearla y dentro de la ventana indicada (24 h por defecto).
 * Los cambios de estado no cuentan: para eso está el historial de estados.
 */
export function esEditadaRecientemente(
  orden: OrdenServicio,
  ahora: number = Date.now(),
  horas = 24,
): boolean {
  if (!orden.actualizadoEn) return false;
  const editada = new Date(orden.actualizadoEn).getTime();
  if (!Number.isFinite(editada)) return false;
  if (ahora < editada) return false;
  return ahora - editada <= horas * HORA;
}

/** Texto relativo de la última edición, p. ej. "Editado hace 2h 15m". */
export function textoUltimaEdicion(
  orden: OrdenServicio,
  ahora: number = Date.now(),
): string | null {
  if (!orden.actualizadoEn) return null;
  const editada = new Date(orden.actualizadoEn).getTime();
  if (!Number.isFinite(editada)) return null;
  return `Editado hace ${formatearDuracion(Math.max(0, ahora - editada))}`;
}

/** Eventos de edición registrados en el historial, del más reciente al más antiguo. */
export function edicionesDeOrden(orden: OrdenServicio): number {
  return orden.eventos.filter((evento) => evento.tipo === "EDICION").length;
}
