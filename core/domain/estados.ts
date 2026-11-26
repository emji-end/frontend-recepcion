/**
 * Máquina de estados del flujo de servicio técnico de COMPMASTER.
 * Este archivo es el único lugar donde se definen los estados, sus etiquetas
 * y las transiciones válidas. La UI y el repositorio importan desde aquí.
 */

export const ESTADOS_ORDEN = [
  "RECIBIDO",
  "EN_DIAGNOSTICO",
  "ESPERANDO_APROBACION",
  "EN_REPARACION",
  "EN_QA",
  "LISTO_PARA_ENTREGAR",
  "ENTREGADO",
] as const;

export type EstadoOrden = (typeof ESTADOS_ORDEN)[number];

export interface EstadoMeta {
  /** Identificador del estado. */
  id: EstadoOrden;
  /** Etiqueta visible en la interfaz. */
  etiqueta: string;
  /** Descripción corta para tooltips o ayuda. */
  descripcion: string;
  /** Clases de Tailwind para el badge (fondo + borde + texto). */
  badge: string;
  /** Clase del punto de color. */
  punto: string;
  /** Clase del texto del estado. */
  texto: string;
  /** Posición dentro del flujo. */
  orden: number;
}

export const META_ESTADO: Record<EstadoOrden, EstadoMeta> = {
  RECIBIDO: {
    id: "RECIBIDO",
    etiqueta: "Recibido",
    descripcion: "Equipo ingresado al taller, pendiente de diagnóstico.",
    badge: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
    punto: "bg-zinc-400",
    texto: "text-zinc-300",
    orden: 0,
  },
  EN_DIAGNOSTICO: {
    id: "EN_DIAGNOSTICO",
    etiqueta: "En diagnóstico",
    descripcion: "El técnico está evaluando el equipo y preparando el preventivo.",
    badge: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    punto: "bg-sky-400",
    texto: "text-sky-300",
    orden: 1,
  },
  ESPERANDO_APROBACION: {
    id: "ESPERANDO_APROBACION",
    etiqueta: "Esperando aprobación",
    descripcion: "Cotización enviada al cliente, a la espera de su respuesta.",
    badge: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    punto: "bg-amber-400",
    texto: "text-amber-300",
    orden: 2,
  },
  EN_REPARACION: {
    id: "EN_REPARACION",
    etiqueta: "En reparación",
    descripcion: "Reparación o mantenimiento en curso.",
    badge: "border-violet-500/40 bg-violet-500/10 text-violet-300",
    punto: "bg-violet-400",
    texto: "text-violet-300",
    orden: 3,
  },
  EN_QA: {
    id: "EN_QA",
    etiqueta: "En QA",
    descripcion: "Revisión de calidad antes de avisar al cliente.",
    badge: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
    punto: "bg-cyan-400",
    texto: "text-cyan-300",
    orden: 4,
  },
  LISTO_PARA_ENTREGAR: {
    id: "LISTO_PARA_ENTREGAR",
    etiqueta: "Listo para entregar",
    descripcion: "Equipo verificado y cliente notificado.",
    badge: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    punto: "bg-emerald-400",
    texto: "text-emerald-300",
    orden: 5,
  },
  ENTREGADO: {
    id: "ENTREGADO",
    etiqueta: "Entregado",
    descripcion: "Equipo entregado al cliente. Orden cerrada.",
    badge: "border-teal-500/30 bg-teal-500/10 text-teal-200",
    punto: "bg-teal-300",
    texto: "text-teal-200",
    orden: 6,
  },
};

/** Orden canónico del flujo. */
export const FLUJO_ESTADOS: readonly EstadoOrden[] = ESTADOS_ORDEN;

/** Estados a los que se puede pasar desde cada estado. */
export const TRANSICIONES_PERMITIDAS: Record<EstadoOrden, readonly EstadoOrden[]> = {
  RECIBIDO: ["EN_DIAGNOSTICO"],
  EN_DIAGNOSTICO: ["ESPERANDO_APROBACION", "EN_REPARACION"],
  ESPERANDO_APROBACION: ["EN_REPARACION", "EN_DIAGNOSTICO"],
  EN_REPARACION: ["EN_QA"],
  EN_QA: ["LISTO_PARA_ENTREGAR", "EN_REPARACION"],
  LISTO_PARA_ENTREGAR: ["ENTREGADO", "EN_QA"],
  ENTREGADO: [],
};

export function esEstadoOrden(valor: unknown): valor is EstadoOrden {
  return typeof valor === "string" && (ESTADOS_ORDEN as readonly string[]).includes(valor);
}

export function transicionesDe(estado: EstadoOrden): readonly EstadoOrden[] {
  return TRANSICIONES_PERMITIDAS[estado];
}

export function puedeTransicionar(desde: EstadoOrden, hacia: EstadoOrden): boolean {
  return TRANSICIONES_PERMITIDAS[desde].includes(hacia);
}

export function esEstadoFinal(estado: EstadoOrden): boolean {
  return estado === "ENTREGADO";
}
