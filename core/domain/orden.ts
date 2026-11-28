import type { EstadoOrden } from "./estados";
import type { ImportMetadata } from "./importacion";

/**
 * Entidades del dominio de COMPMASTER.
 * No dependen de React, de Next.js ni de localStorage: describen únicamente
 * la boleta física y su ciclo de vida.
 */

export type EquipoTipo = "LAPTOP" | "PC" | "OTRO";
export type TipoItemServicio = "PREVENTIVO" | "REPARACION" | "VENTA";
export type NivelDificultad = "" | "Básico" | "Intermedio" | "Avanzado";

export const EQUIPO_TIPOS: readonly EquipoTipo[] = ["LAPTOP", "PC", "OTRO"];
export const TIPOS_ITEM: readonly TipoItemServicio[] = ["PREVENTIVO", "REPARACION", "VENTA"];

export const ETIQUETA_EQUIPO: Record<EquipoTipo, string> = {
  LAPTOP: "Laptop",
  PC: "PC de escritorio",
  OTRO: "Otro equipo",
};

export const ETIQUETA_ITEM: Record<TipoItemServicio, string> = {
  PREVENTIVO: "Preventivo",
  REPARACION: "Reparación",
  VENTA: "Venta",
};

export interface ItemServicio {
  id: string;
  tipo: TipoItemServicio;
  descripcion: string;
  precioBs: number;
  aprobado: boolean;
}

export interface ChecklistQa {
  problemaOriginalResuelto: boolean;
  driversOk: boolean;
  windowsOfficeActivado: boolean;
  sonidoOk: boolean;
  wifiRedOk: boolean;
  observacionesQa: string;
}

export interface HistorialEstado {
  estado: EstadoOrden;
  fecha: string;
  usuarioId: string;
  nota?: string;
}

export interface NotaSeguimiento {
  id: string;
  fecha: string;
  texto: string;
}

/* ------------------------------------------------------------------ */
/* Módulos internos (solo técnicos y encargados)                       */
/* ------------------------------------------------------------------ */

export const TIPOS_SUGERENCIA = ["SUGERENCIA", "OBSERVACION"] as const;
export type TipoSugerencia = (typeof TIPOS_SUGERENCIA)[number];

export const ETIQUETA_SUGERENCIA: Record<TipoSugerencia, string> = {
  SUGERENCIA: "Sugerencia",
  OBSERVACION: "Observación",
};

/** Solución técnica del problema: qué falló y cómo se resolvió. */
export interface SolucionProblema {
  causaRaiz: string;
  trabajoRealizado: string;
  repuestosUsados: string;
  actualizadoEn?: string;
  actualizadoPor?: string;
}

/** Sugerencia u observación interna del personal técnico. */
export interface Sugerencia {
  id: string;
  tipo: TipoSugerencia;
  texto: string;
  autor: string;
  fecha: string;
  atendida: boolean;
}

export interface NuevaSugerencia {
  tipo: TipoSugerencia;
  texto: string;
}

export interface OrdenServicio {
  id: string;
  numeroServicio: string;
  sucursal: string;
  fechaRecepcion: string;
  fechaDiagnostico?: string;
  fechaEntregaEstimada?: string;
  fechaEntregaReal?: string;
  clienteId: string;
  clienteNombre: string;
  clienteCelular: string;
  clienteCelularOriginal: string;
  clienteCelularNormalizado: string;
  equipoTipo: EquipoTipo;
  equipoDetalle: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  accesorios: string;
  ubicacion: string;
  reporteProblema: string;
  diagnosticoObservaciones: string;
  nivelDificultad: NivelDificultad;
  tecnicoAsignado: string;
  tecnicos: string[];
  estadoActual: EstadoOrden;
  /** Estado tal como venía en el Excel, sin normalizar. */
  estadoOriginal: string;
  items: ItemServicio[];
  totalBs: number;
  costoServicio: number;
  costoProducto: number;
  anticipo: number;
  totalCobrado: number;
  garantiaMeses: number | null;
  garantiaRealizada: boolean;
  checklistQa: ChecklistQa;
  historialEstados: HistorialEstado[];
  notasSeguimiento: NotaSeguimiento[];
  /** Uso interno: no se envía al cliente ni se imprime en la boleta. */
  solucionProblema: SolucionProblema;
  /** Uso interno: no se envía al cliente ni se imprime en la boleta. */
  sugerencias: Sugerencia[];
  /** Trazabilidad cuando el registro vino de un Excel. */
  origen?: ImportMetadata;
  requiereRevision: boolean;
  motivosRevision: string[];
}

/** Datos mínimos que pide el mostrador al crear una orden. */
export interface NuevaOrdenInput {
  numeroServicio: string;
  sucursal?: string;
  fechaRecepcion?: string;
  fechaEntregaEstimada?: string;
  clienteNombre: string;
  clienteCelular: string;
  equipoTipo: EquipoTipo;
  equipoDetalle: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  accesorios?: string;
  ubicacion?: string;
  reporteProblema: string;
  nivelDificultad?: NivelDificultad;
  diagnosticoObservaciones?: string;
  tecnicoAsignado?: string;
  tecnicos?: string[];
  usuarioId?: string;
  items?: ItemServicio[];
}

/** Campos editables después de creada la orden (el historial es inmutable). */
export type CambiosOrden = Partial<
  Pick<
    OrdenServicio,
    | "numeroServicio"
    | "sucursal"
    | "clienteNombre"
    | "clienteCelular"
    | "equipoTipo"
    | "equipoDetalle"
    | "marca"
    | "modelo"
    | "numeroSerie"
    | "accesorios"
    | "ubicacion"
    | "reporteProblema"
    | "diagnosticoObservaciones"
    | "nivelDificultad"
    | "tecnicoAsignado"
    | "tecnicos"
    | "fechaEntregaEstimada"
    | "fechaEntregaReal"
    | "garantiaMeses"
    | "garantiaRealizada"
    | "costoServicio"
    | "costoProducto"
    | "anticipo"
    | "totalCobrado"
  >
>;

export function generarId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cmp-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

/** Celular boliviano a formato 591XXXXXXXX (sin + ni espacios). */
export function normalizarCelularBolivia(celular: string): string {
  const digitos = celular.replace(/\D/g, "");
  if (!digitos) return "";
  if (digitos.startsWith("591") && digitos.length > 8) return digitos;
  return `591${digitos.replace(/^0+/, "")}`;
}

/** Identificador estable de cliente: prioriza celular; si no hay, el nombre. */
export function generarClienteId(celular: string, nombre: string): string {
  const numero = normalizarCelularBolivia(celular);
  if (numero.length >= 11) return `cli-${numero}`;
  const slug = nombre
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `cli-${slug || "sin-nombre"}`;
}

/** Saldo pendiente = total de la orden - anticipo - cobrado. */
export function calcularSaldo(orden: OrdenServicio): number {
  return Math.round((orden.totalBs - orden.anticipo - orden.totalCobrado) * 100) / 100;
}

export function crearChecklistQaVacio(): ChecklistQa {
  return {
    problemaOriginalResuelto: false,
    driversOk: false,
    windowsOfficeActivado: false,
    sonidoOk: false,
    wifiRedOk: false,
    observacionesQa: "",
  };
}

/** Solución técnica vacía (módulo interno). */
export function crearSolucionProblemaVacia(): SolucionProblema {
  return {
    causaRaiz: "",
    trabajoRealizado: "",
    repuestosUsados: "",
  };
}

/** Crea una sugerencia/observación interna con su autor y fecha. */
export function crearSugerencia(datos: NuevaSugerencia, autor: string): Sugerencia {
  return {
    id: generarId(),
    tipo: datos.tipo,
    texto: datos.texto.trim(),
    autor: autor.trim() || "técnico",
    fecha: new Date().toISOString(),
    atendida: false,
  };
}

/** El total solo suma ítems aprobados por el cliente. */
export function calcularTotalBs(items: readonly ItemServicio[]): number {
  return items.reduce((total, item) => (item.aprobado ? total + item.precioBs : total), 0);
}

/** Monto cotizado pendiente de aprobación. */
export function calcularPendienteBs(items: readonly ItemServicio[]): number {
  return items.reduce((total, item) => (item.aprobado ? total : total + item.precioBs), 0);
}

export function crearItemServicio(datos: {
  tipo: TipoItemServicio;
  descripcion: string;
  precioBs: number;
}): ItemServicio {
  return {
    id: generarId(),
    tipo: datos.tipo,
    descripcion: datos.descripcion.trim(),
    precioBs: Number.isFinite(datos.precioBs) ? datos.precioBs : 0,
    aprobado: false,
  };
}

export function checklistCompleto(checklist: ChecklistQa): boolean {
  return (
    checklist.problemaOriginalResuelto &&
    checklist.driversOk &&
    checklist.windowsOfficeActivado &&
    checklist.sonidoOk &&
    checklist.wifiRedOk
  );
}

export function contarChecklist(checklist: ChecklistQa): number {
  return [
    checklist.problemaOriginalResuelto,
    checklist.driversOk,
    checklist.windowsOfficeActivado,
    checklist.sonidoOk,
    checklist.wifiRedOk,
  ].filter(Boolean).length;
}

/** Crea una orden nueva con su primer registro de historial en RECIBIDO. */
export function crearOrdenServicio(input: NuevaOrdenInput): OrdenServicio {
  const fechaRecepcion = input.fechaRecepcion ?? new Date().toISOString();
  const items = input.items ?? [];
  const clienteNombre = input.clienteNombre.trim();
  const clienteCelular = input.clienteCelular.trim();
  const tecnicos = input.tecnicos ?? (input.tecnicoAsignado ? [input.tecnicoAsignado] : []);

  return {
    id: generarId(),
    numeroServicio: input.numeroServicio.trim(),
    sucursal: input.sucursal?.trim() || "CENTRAL",
    fechaRecepcion,
    fechaEntregaEstimada: input.fechaEntregaEstimada,
    clienteId: generarClienteId(clienteCelular, clienteNombre),
    clienteNombre,
    clienteCelular,
    clienteCelularOriginal: clienteCelular,
    clienteCelularNormalizado: normalizarCelularBolivia(clienteCelular),
    equipoTipo: input.equipoTipo,
    equipoDetalle: input.equipoDetalle.trim(),
    marca: input.marca?.trim() ?? "",
    modelo: input.modelo?.trim() ?? "",
    numeroSerie: input.numeroSerie?.trim() ?? "",
    accesorios: input.accesorios?.trim() ?? "",
    ubicacion: input.ubicacion?.trim() ?? "",
    reporteProblema: input.reporteProblema.trim(),
    diagnosticoObservaciones: input.diagnosticoObservaciones?.trim() ?? "",
    nivelDificultad: input.nivelDificultad ?? "",
    tecnicoAsignado: input.tecnicoAsignado?.trim() ?? tecnicos[0] ?? "",
    tecnicos,
    estadoActual: "RECIBIDO",
    estadoOriginal: "RECIBIDO",
    items,
    totalBs: calcularTotalBs(items),
    costoServicio: 0,
    costoProducto: 0,
    anticipo: 0,
    totalCobrado: 0,
    garantiaMeses: null,
    garantiaRealizada: false,
    checklistQa: crearChecklistQaVacio(),
    historialEstados: [
      {
        estado: "RECIBIDO",
        fecha: fechaRecepcion,
        usuarioId: input.usuarioId ?? "mostrador",
      },
    ],
    notasSeguimiento: [],
    solucionProblema: crearSolucionProblemaVacia(),
    sugerencias: [],
    requiereRevision: false,
    motivosRevision: [],
  };
}

/** Formato monetario boliviano: Bs. 1.250,00 */
export function formatearBs(valor: number): string {
  const seguro = Number.isFinite(valor) ? valor : 0;
  const [entero, decimales] = Math.abs(seguro).toFixed(2).split(".");
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${seguro < 0 ? "-" : ""}Bs. ${conMiles},${decimales}`;
}
