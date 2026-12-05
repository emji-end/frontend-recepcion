import type { OrdenServicio } from "@/core/domain/orden";

export interface Filtros {
  sucursal: string;
  tecnico: string;
  tipoEquipo: string;
  desde: string;
  hasta: string;
}

export const FILTROS_VACIOS: Filtros = {
  sucursal: "TODAS",
  tecnico: "TODOS",
  tipoEquipo: "TODOS",
  desde: "",
  hasta: "",
};

export type OrdenTablero = "RECIENTES" | "ANTIGUAS" | "EDITADAS" | "ENTREGA" | "TOTAL";

export function fechaMs(valor?: string): number {
  if (!valor) return 0;
  const ms = new Date(valor).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Última actividad de una orden: lo más reciente entre su edición, su registro
 * en el sistema y su recepción.
 *
 * - `ahora` llega desde la página (no se lee el reloj aquí). Una fecha de
 *   recepción posterior a `ahora` (error de captura o de importación) no cuenta:
 *   nunca debe colocar una orden por encima de lo que pasó hoy.
 *   Con `ahora = 0` (antes de montar en el navegador) no se descarta ninguna.
 * - Los registros importados conservan su fecha histórica de recepción; no se
 *   deben saltar al inicio solo porque se importaron hoy.
 */
export function fechaActividad(orden: OrdenServicio, ahora = 0): number {
  const limite = ahora > 0 ? ahora : Number.POSITIVE_INFINITY;
  const recepcion = fechaMs(orden.fechaRecepcion);
  const recepcionValida = recepcion > limite ? 0 : recepcion;
  const base = orden.origen
    ? recepcionValida
    : Math.max(fechaMs(orden.creadoEn), recepcionValida);
  return Math.max(fechaMs(orden.actualizadoEn), base);
}

/** Registros incompletos (sin cliente o sin N° de servicio) van siempre al final. */
export function registroIncompleto(orden: OrdenServicio): boolean {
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

export function ordenarOrdenes(
  ordenes: readonly OrdenServicio[],
  criterio: OrdenTablero,
  ahora = 0,
): OrdenServicio[] {
  return [...ordenes].sort((a, b) => {
    const incompletoA = registroIncompleto(a);
    const incompletoB = registroIncompleto(b);
    if (incompletoA !== incompletoB) return incompletoA ? 1 : -1;

    if (criterio === "RECIENTES") {
      // Un solo criterio: lo último que pasó, sea un registro nuevo o una edición.
      return fechaActividad(b, ahora) - fechaActividad(a, ahora);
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
        fechaActividad(b, ahora) - fechaActividad(a, ahora)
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

    return b.totalBs - a.totalBs || fechaActividad(b, ahora) - fechaActividad(a, ahora);
  });
}

export function filtrarOrdenes(
  ordenes: readonly OrdenServicio[],
  filtros: Filtros,
): OrdenServicio[] {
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
}

export function rangoFechas(ordenes: readonly OrdenServicio[]): { desde?: string; hasta?: string } {
  let minimo = Number.POSITIVE_INFINITY;
  let maximo = Number.NEGATIVE_INFINITY;
  for (const orden of ordenes) {
    const valor = fechaMs(orden.fechaRecepcion);
    if (valor <= 0) continue;
    minimo = Math.min(minimo, valor);
    maximo = Math.max(maximo, valor);
  }
  if (!Number.isFinite(minimo) || !Number.isFinite(maximo)) return {};
  return {
    desde: new Date(minimo).toISOString(),
    hasta: new Date(maximo).toISOString(),
  };
}

export const ETIQUETA_CRITERIO: Record<OrdenTablero, string> = {
  RECIENTES: "editados y nuevos primero",
  ANTIGUAS: "registro más antiguo primero",
  EDITADAS: "última edición primero",
  ENTREGA: "entrega estimada más próxima",
  TOTAL: "mayor total primero",
};