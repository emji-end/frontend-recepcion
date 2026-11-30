import {
  categoriaTipoEquipo,
  esCategoriaEquipo,
  etiquetaTipoEquipo,
  type CategoriaEquipo,
} from "./equipo";
import type { EstadoOrden } from "./estados";
import type { ImportMetadata } from "./importacion";

/**
 * Entidades del dominio de COMPMASTER.
 * No dependen de React, de Next.js ni de localStorage: describen únicamente
 * la boleta física y su ciclo de vida.
 */

/** Id del catálogo de equipos (`LAPTOP`, `PC`, `IMPRESORA`, `OTRO` o personalizado). */
export type EquipoTipo = string;
export type TipoItemServicio = "PREVENTIVO" | "REPARACION" | "VENTA";
export type NivelDificultad = "" | "Básico" | "Intermedio" | "Avanzado";

/** Tipos base; los personalizados viven en el repositorio de equipos. */
export const EQUIPO_TIPOS: readonly EquipoTipo[] = ["LAPTOP", "PC", "IMPRESORA", "OTRO"];
export const TIPOS_ITEM: readonly TipoItemServicio[] = ["PREVENTIVO", "REPARACION", "VENTA"];

export const ETIQUETA_EQUIPO: Record<string, string> = {
  LAPTOP: "Laptop",
  PC: "PC de escritorio",
  IMPRESORA: "Impresora",
  OTRO: "Otro equipo",
};

export const ETIQUETA_ITEM: Record<TipoItemServicio, string> = {
  PREVENTIVO: "Preventivo",
  REPARACION: "Reparación",
  VENTA: "Venta",
};

/* ------------------------------------------------------------------ */
/* Mano de obra en la cotización                                       */
/* ------------------------------------------------------------------ */

export const MODOS_MANO_OBRA = ["SIN_DESGLOSE", "MONTO", "PORCENTAJE"] as const;

export type ModoManoObra = (typeof MODOS_MANO_OBRA)[number];

export const ETIQUETA_MANO_OBRA: Record<ModoManoObra, string> = {
  SIN_DESGLOSE: "Sin desglose",
  MONTO: "Monto fijo (Bs.)",
  PORCENTAJE: "Porcentaje (%)",
};

function redondear2(valor: number): number {
  return Math.round((Number.isFinite(valor) ? valor : 0) * 100) / 100;
}

export function esModoManoObra(valor: unknown): valor is ModoManoObra {
  return typeof valor === "string" && (MODOS_MANO_OBRA as readonly string[]).includes(valor);
}

/** Valor de mano de obra en Bs. a partir del precio total y el modo elegido. */
export function calcularManoObraBs(
  precioBs: number,
  modo: ModoManoObra,
  valor: number,
): number {
  const precio = Math.max(0, Number.isFinite(precioBs) ? precioBs : 0);
  const dato = Math.max(0, Number.isFinite(valor) ? valor : 0);

  if (modo === "MONTO") return redondear2(Math.min(dato, precio));
  if (modo === "PORCENTAJE") return redondear2((precio * Math.min(dato, 100)) / 100);
  return 0;
}

/** Porcentaje equivalente de mano de obra sobre el precio total. */
export function calcularPorcentajeManoObra(precioBs: number, manoObraBs: number): number {
  if (!Number.isFinite(precioBs) || precioBs <= 0) return 0;
  return redondear2((Math.max(0, manoObraBs) / precioBs) * 100);
}

export interface DesgloseItem {
  precioBs: number;
  manoObraBs: number;
  insumoBs: number;
  porcentaje: number;
}

/** Separa el precio total del cliente en mano de obra e insumo/repuesto. */
export function desglosarItem(item: ItemServicio): DesgloseItem {
  const precio = redondear2(Math.max(0, item.precioBs));
  const manoObra = redondear2(Math.min(Math.max(0, item.manoObraBs), precio));
  return {
    precioBs: precio,
    manoObraBs: manoObra,
    insumoBs: redondear2(precio - manoObra),
    porcentaje: calcularPorcentajeManoObra(precio, manoObra),
  };
}

export interface TotalesCotizacion {
  /** Suma de ítems aprobados. */
  totalAprobado: number;
  /** Suma de ítems pendientes de aprobación. */
  totalPendiente: number;
  /** Mano de obra de los ítems aprobados. */
  manoObraAprobada: number;
  /** Insumos/repuestos de los ítems aprobados. */
  insumosAprobados: number;
  /** Mano de obra de los ítems pendientes. */
  manoObraPendiente: number;
  /** Insumos/repuestos de los ítems pendientes. */
  insumosPendientes: number;
  /** Monto de ítems marcados como venta adicional (aprobados o no). */
  ventasAdicionales: number;
  cantidadVentasAdicionales: number;
}

export function calcularTotalesCotizacion(
  items: readonly ItemServicio[],
): TotalesCotizacion {
  const totales: TotalesCotizacion = {
    totalAprobado: 0,
    totalPendiente: 0,
    manoObraAprobada: 0,
    insumosAprobados: 0,
    manoObraPendiente: 0,
    insumosPendientes: 0,
    ventasAdicionales: 0,
    cantidadVentasAdicionales: 0,
  };

  for (const item of items) {
    const desglose = desglosarItem(item);
    if (item.ventaAdicional) {
      totales.ventasAdicionales += desglose.precioBs;
      totales.cantidadVentasAdicionales += 1;
    }
    if (item.aprobado) {
      totales.totalAprobado += desglose.precioBs;
      totales.manoObraAprobada += desglose.manoObraBs;
      totales.insumosAprobados += desglose.insumoBs;
    } else {
      totales.totalPendiente += desglose.precioBs;
      totales.manoObraPendiente += desglose.manoObraBs;
      totales.insumosPendientes += desglose.insumoBs;
    }
  }

  return {
    totalAprobado: redondear2(totales.totalAprobado),
    totalPendiente: redondear2(totales.totalPendiente),
    manoObraAprobada: redondear2(totales.manoObraAprobada),
    insumosAprobados: redondear2(totales.insumosAprobados),
    manoObraPendiente: redondear2(totales.manoObraPendiente),
    insumosPendientes: redondear2(totales.insumosPendientes),
    ventasAdicionales: redondear2(totales.ventasAdicionales),
    cantidadVentasAdicionales: totales.cantidadVentasAdicionales,
  };
}

/* ------------------------------------------------------------------ */
/* Ítems, QA e historial                                               */
/* ------------------------------------------------------------------ */

export interface ItemServicio {
  id: string;
  tipo: TipoItemServicio;
  descripcion: string;
  /** Precio total que paga el cliente por este ítem. */
  precioBs: number;
  manoObraModo: ModoManoObra;
  /** Monto en Bs. o porcentaje, según `manoObraModo`. */
  manoObraValor: number;
  /** Mano de obra equivalente en Bs. (calculada). */
  manoObraBs: number;
  /** Resto del precio: insumos y repuestos (calculado). */
  insumoBs: number;
  aprobado: boolean;
  /** Venta/upgrade agregado en recepción o diagnóstico. */
  ventaAdicional: boolean;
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

export const TIPOS_EVENTO_ORDEN = [
  "CREACION",
  "ESTADO",
  "EDICION",
  "COTIZACION",
  "QA",
  "NOTA",
  "SOLUCION",
  "SUGERENCIA",
] as const;

export type TipoEventoOrden = (typeof TIPOS_EVENTO_ORDEN)[number];

export const ETIQUETA_EVENTO: Record<TipoEventoOrden, string> = {
  CREACION: "Recepción",
  ESTADO: "Cambio de estado",
  EDICION: "Edición",
  COTIZACION: "Cotización",
  QA: "Control QA",
  NOTA: "Nota",
  SOLUCION: "Solución técnica",
  SUGERENCIA: "Sugerencia",
};

/**
 * Evento auditable de la orden. Complementa `historialEstados` (que solo
 * registra estados) con ediciones, cotizaciones, QA y notas.
 */
export interface EventoOrden {
  id: string;
  tipo: TipoEventoOrden;
  fecha: string;
  usuarioId: string;
  descripcion: string;
  detalle?: string;
  /** Solo para eventos de tipo ESTADO. */
  estado?: EstadoOrden;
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
  /** Momento en que se registró el documento (puede diferir de la recepción). */
  creadoEn: string;
  /** Última edición de datos (recepción, equipo, diagnóstico, cotización o QA). */
  actualizadoEn?: string;
  actualizadoPor?: string;
  fechaDiagnostico?: string;
  fechaEntregaEstimada?: string;
  fechaEntregaReal?: string;
  clienteId: string;
  clienteNombre: string;
  clienteCelular: string;
  clienteCelularOriginal: string;
  clienteCelularNormalizado: string;
  equipoTipo: EquipoTipo;
  /** Etiqueta del tipo al momento de registrar (protege históricos). */
  equipoTipoEtiqueta: string;
  /** Categoría efectiva: define qué especificaciones se muestran. */
  equipoCategoria: CategoriaEquipo;
  equipoDetalle: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  accesorios: string;
  ubicacion: string;
  /** Especificaciones de cómputo. */
  ram: string;
  procesador: string;
  almacenamiento: string;
  /** Especificaciones de impresora. */
  tipoImpresora: string;
  estadoConsumible: string;
  /** Observaciones específicas del equipo (bisagras, batería, ruidos, etc.). */
  observacionesEquipo: string;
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
  /** Historial auditable completo: creación, estados, ediciones, QA, etc. */
  eventos: EventoOrden[];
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
  creadoEn?: string;
  fechaEntregaEstimada?: string;
  clienteId?: string;
  clienteNombre: string;
  clienteCelular: string;
  equipoTipo: EquipoTipo;
  equipoTipoEtiqueta?: string;
  equipoCategoria?: CategoriaEquipo;
  equipoDetalle: string;
  marca?: string;
  modelo?: string;
  numeroSerie?: string;
  accesorios?: string;
  ubicacion?: string;
  ram?: string;
  procesador?: string;
  almacenamiento?: string;
  tipoImpresora?: string;
  estadoConsumible?: string;
  observacionesEquipo?: string;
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
    | "fechaRecepcion"
    | "fechaEntregaEstimada"
    | "fechaEntregaReal"
    | "clienteId"
    | "clienteNombre"
    | "clienteCelular"
    | "clienteCelularOriginal"
    | "equipoTipo"
    | "equipoTipoEtiqueta"
    | "equipoCategoria"
    | "equipoDetalle"
    | "marca"
    | "modelo"
    | "numeroSerie"
    | "accesorios"
    | "ubicacion"
    | "ram"
    | "procesador"
    | "almacenamiento"
    | "tipoImpresora"
    | "estadoConsumible"
    | "observacionesEquipo"
    | "reporteProblema"
    | "diagnosticoObservaciones"
    | "nivelDificultad"
    | "tecnicoAsignado"
    | "tecnicos"
    | "garantiaMeses"
    | "garantiaRealizada"
    | "costoServicio"
    | "costoProducto"
    | "anticipo"
    | "totalCobrado"
  >
>;

export interface OpcionesEdicion {
  usuarioId?: string;
  /** Texto corto que aparece en el historial, p. ej. "Edición de recepción". */
  descripcion?: string;
  detalle?: string;
  /** Si es false no marca `actualizadoEn` (p. ej. notas internas). */
  marcarActualizacion?: boolean;
}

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

/** Etiqueta visible del equipo, respetando la registrada en la orden. */
export function etiquetaEquipoDe(
  orden: Pick<OrdenServicio, "equipoTipo" | "equipoTipoEtiqueta">,
): string {
  return orden.equipoTipoEtiqueta || etiquetaTipoEquipo(orden.equipoTipo);
}

export function categoriaEquipoDe(
  orden: Pick<OrdenServicio, "equipoTipo" | "equipoCategoria">,
): CategoriaEquipo {
  return esCategoriaEquipo(orden.equipoCategoria)
    ? orden.equipoCategoria
    : categoriaTipoEquipo(orden.equipoTipo);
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
  return redondear2(
    items.reduce((total, item) => (item.aprobado ? total + item.precioBs : total), 0),
  );
}

/** Monto cotizado pendiente de aprobación. */
export function calcularPendienteBs(items: readonly ItemServicio[]): number {
  return redondear2(
    items.reduce((total, item) => (item.aprobado ? total : total + item.precioBs), 0),
  );
}

export interface NuevoItemServicio {
  tipo: TipoItemServicio;
  descripcion: string;
  precioBs: number;
  manoObraModo?: ModoManoObra;
  manoObraValor?: number;
  aprobado?: boolean;
  ventaAdicional?: boolean;
}

export function crearItemServicio(datos: NuevoItemServicio): ItemServicio {
  const precio = redondear2(Math.max(0, Number.isFinite(datos.precioBs) ? datos.precioBs : 0));
  const modo = datos.manoObraModo ?? "SIN_DESGLOSE";
  const valor = Math.max(0, Number.isFinite(datos.manoObraValor) ? (datos.manoObraValor ?? 0) : 0);
  const manoObraBs = calcularManoObraBs(precio, modo, valor);

  return {
    id: generarId(),
    tipo: datos.tipo,
    descripcion: datos.descripcion.trim(),
    precioBs: precio,
    manoObraModo: modo,
    manoObraValor: valor,
    manoObraBs,
    insumoBs: redondear2(precio - manoObraBs),
    aprobado: datos.aprobado ?? false,
    ventaAdicional: datos.ventaAdicional ?? datos.tipo === "VENTA",
  };
}

/** Recalcula el desglose cuando cambia el precio o la mano de obra. */
export function recalcularItem(
  item: ItemServicio,
  cambios: Partial<Pick<ItemServicio, "precioBs" | "manoObraModo" | "manoObraValor" | "aprobado" | "descripcion" | "tipo">>,
): ItemServicio {
  const precio = Math.max(
    0,
    Number.isFinite(cambios.precioBs ?? item.precioBs) ? (cambios.precioBs ?? item.precioBs) : 0,
  );
  const modo = cambios.manoObraModo ?? item.manoObraModo;
  const valor = Math.max(
    0,
    Number.isFinite(cambios.manoObraValor ?? item.manoObraValor)
      ? (cambios.manoObraValor ?? item.manoObraValor)
      : 0,
  );
  const manoObraBs = calcularManoObraBs(precio, modo, valor);

  return {
    ...item,
    ...cambios,
    tipo: cambios.tipo ?? item.tipo,
    descripcion: (cambios.descripcion ?? item.descripcion).trim(),
    precioBs: redondear2(precio),
    manoObraModo: modo,
    manoObraValor: valor,
    manoObraBs,
    insumoBs: redondear2(precio - manoObraBs),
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

/** Crea una orden nueva con su primer registro de historial y evento. */
export function crearOrdenServicio(input: NuevaOrdenInput): OrdenServicio {
  const ahora = new Date().toISOString();
  const creadoEn = input.creadoEn ?? ahora;
  const fechaRecepcion = input.fechaRecepcion ?? ahora;
  const items = input.items ?? [];
  const clienteNombre = input.clienteNombre.trim();
  const clienteCelular = input.clienteCelular.trim();
  const tecnicos = input.tecnicos ?? (input.tecnicoAsignado ? [input.tecnicoAsignado] : []);
  const usuarioId = input.usuarioId?.trim() || "mostrador";
  const equipoTipo = input.equipoTipo || "OTRO";
  const equipoTipoEtiqueta =
    input.equipoTipoEtiqueta?.trim() || etiquetaTipoEquipo(equipoTipo);
  const equipoCategoria = esCategoriaEquipo(input.equipoCategoria)
    ? input.equipoCategoria
    : categoriaTipoEquipo(equipoTipo);

  return {
    id: generarId(),
    numeroServicio: input.numeroServicio.trim(),
    sucursal: input.sucursal?.trim() || "CENTRAL",
    fechaRecepcion,
    creadoEn,
    fechaEntregaEstimada: input.fechaEntregaEstimada,
    clienteId:
      input.clienteId?.trim() || generarClienteId(clienteCelular, clienteNombre),
    clienteNombre,
    clienteCelular,
    clienteCelularOriginal: clienteCelular,
    clienteCelularNormalizado: normalizarCelularBolivia(clienteCelular),
    equipoTipo,
    equipoTipoEtiqueta,
    equipoCategoria,
    equipoDetalle: input.equipoDetalle.trim(),
    marca: input.marca?.trim() ?? "",
    modelo: input.modelo?.trim() ?? "",
    numeroSerie: input.numeroSerie?.trim() ?? "",
    accesorios: input.accesorios?.trim() ?? "",
    ubicacion: input.ubicacion?.trim() ?? "",
    ram: input.ram?.trim() ?? "",
    procesador: input.procesador?.trim() ?? "",
    almacenamiento: input.almacenamiento?.trim() ?? "",
    tipoImpresora: input.tipoImpresora?.trim() ?? "",
    estadoConsumible: input.estadoConsumible?.trim() ?? "",
    observacionesEquipo: input.observacionesEquipo?.trim() ?? "",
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
        usuarioId,
      },
    ],
    eventos: [
      {
        id: generarId(),
        tipo: "CREACION",
        fecha: creadoEn,
        usuarioId,
        descripcion: "Recepción registrada",
        detalle: `${clienteNombre} · ${equipoTipoEtiqueta} · N° ${input.numeroServicio.trim()}`,
        estado: "RECIBIDO",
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
