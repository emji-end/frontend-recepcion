import { esEstadoOrden, META_ESTADO, type EstadoOrden } from "../domain/estados";
import { etiquetaTipoEquipo, esCategoriaEquipo, categoriaTipoEquipo } from "../domain/equipo";
import {
  calcularManoObraBs,
  calcularTotalesCotizacion,
  calcularTotalBs,
  crearChecklistQaVacio,
  crearOrdenServicio,
  crearSugerencia,
  desglosarItem,
  esModoManoObra,
  generarClienteId,
  generarId,
  normalizarCelularBolivia,
  type CambiosOrden,
  type ChecklistQa,
  type EventoOrden,
  type HistorialEstado,
  type ItemServicio,
  type ModoManoObra,
  type NivelDificultad,
  type NuevaOrdenInput,
  type NuevaSugerencia,
  type NotaSeguimiento,
  type OpcionesEdicion,
  type OrdenServicio,
  type SolucionProblema,
  type Sugerencia,
  type TipoEventoOrden,
  type TipoItemServicio,
  type TipoSugerencia,
} from "../domain/orden";
import type { ImportMetadata } from "../domain/importacion";
import { asegurarEsquema } from "./almacen";
import type { OrdenRepository } from "./orden.repository";

export const CLAVE_ALMACENAMIENTO = "compmaster_ordenes_v1";
/** Evento interno para que el tablero se refresque al cambiar datos. */
export const EVENTO_ORDENES = "compmaster:ordenes";

const USUARIO_POR_DEFECTO = "mostrador";

function leerCrudo(): OrdenServicio[] {
  if (typeof window === "undefined") return [];
  asegurarEsquema();
  try {
    const raw = window.localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const orden = normalizarOrden(item);
      return orden ? [orden] : [];
    });
  } catch {
    return [];
  }
}

function escribirCrudo(ordenes: readonly OrdenServicio[]): void {
  if (typeof window === "undefined") {
    throw new Error("localStorage no está disponible en el servidor.");
  }
  window.localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(ordenes));
  window.dispatchEvent(new Event(EVENTO_ORDENES));
}

function texto(valor: unknown, porDefecto = ""): string {
  return typeof valor === "string" ? valor : porDefecto;
}

function booleano(valor: unknown): boolean {
  return valor === true;
}

function numero(valor: unknown, porDefecto = 0): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : porDefecto;
}

function esModo(valor: unknown): valor is ModoManoObra {
  return esModoManoObra(valor);
}

function normalizarItems(valor: unknown): ItemServicio[] {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((crudo) => {
    if (!crudo || typeof crudo !== "object") return [];
    const item = crudo as Record<string, unknown>;
    if (typeof item.id !== "string" || typeof item.descripcion !== "string") return [];
    const tipo: TipoItemServicio =
      item.tipo === "PREVENTIVO" || item.tipo === "REPARACION" || item.tipo === "VENTA"
        ? item.tipo
        : "REPARACION";
    const precioBs = Math.max(0, numero(item.precioBs));
    const manoObraModo = esModo(item.manoObraModo) ? item.manoObraModo : "SIN_DESGLOSE";
    const manoObraValor = Math.max(0, numero(item.manoObraValor));
    // Compatibilidad: ítems antiguos sin desglose guardan todo como insumo.
    const manoObraBs = calcularManoObraBs(precioBs, manoObraModo, manoObraValor);
    return [
      {
        id: item.id,
        tipo,
        descripcion: item.descripcion,
        precioBs,
        manoObraModo,
        manoObraValor,
        manoObraBs,
        insumoBs: Math.round((precioBs - manoObraBs) * 100) / 100,
        aprobado: booleano(item.aprobado),
        ventaAdicional:
          item.ventaAdicional === undefined ? tipo === "VENTA" : booleano(item.ventaAdicional),
      },
    ];
  });
}

function normalizarChecklist(valor: unknown): ChecklistQa {
  const crudo = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  return {
    problemaOriginalResuelto: booleano(crudo.problemaOriginalResuelto),
    driversOk: booleano(crudo.driversOk),
    windowsOfficeActivado: booleano(crudo.windowsOfficeActivado),
    sonidoOk: booleano(crudo.sonidoOk),
    wifiRedOk: booleano(crudo.wifiRedOk),
    observacionesQa: texto(crudo.observacionesQa),
  };
}

function normalizarHistorial(valor: unknown, fechaRecepcion: string): HistorialEstado[] {
  const eventos: HistorialEstado[] = Array.isArray(valor)
    ? valor.flatMap((crudo) => {
        if (!crudo || typeof crudo !== "object") return [];
        const evento = crudo as Record<string, unknown>;
        if (typeof evento.estado !== "string" || typeof evento.fecha !== "string") return [];
        if (!esEstadoOrden(evento.estado)) return [];
        const estado = evento.estado;
        return [
          {
            estado,
            fecha: evento.fecha,
            usuarioId: texto(evento.usuarioId, USUARIO_POR_DEFECTO),
            nota: typeof evento.nota === "string" ? evento.nota : undefined,
          },
        ];
      })
    : [];

  if (eventos.length === 0) {
    return [{ estado: "RECIBIDO", fecha: fechaRecepcion, usuarioId: USUARIO_POR_DEFECTO }];
  }
  return eventos;
}

function esTipoEvento(valor: unknown): valor is TipoEventoOrden {
  return (
    valor === "CREACION" ||
    valor === "ESTADO" ||
    valor === "EDICION" ||
    valor === "COTIZACION" ||
    valor === "QA" ||
    valor === "NOTA" ||
    valor === "SOLUCION" ||
    valor === "SUGERENCIA"
  );
}

function normalizarEventos(
  valor: unknown,
  historial: readonly HistorialEstado[],
  creadoEn: string,
): EventoOrden[] {
  const eventos: EventoOrden[] = Array.isArray(valor)
    ? valor.flatMap((crudo) => {
        if (!crudo || typeof crudo !== "object") return [];
        const evento = crudo as Record<string, unknown>;
        if (typeof evento.fecha !== "string" || !esTipoEvento(evento.tipo)) return [];
        const estado = esEstadoOrden(evento.estado) ? evento.estado : undefined;
        return [
          {
            id: typeof evento.id === "string" ? evento.id : generarId(),
            tipo: evento.tipo,
            fecha: evento.fecha,
            usuarioId: texto(evento.usuarioId, USUARIO_POR_DEFECTO),
            descripcion: texto(evento.descripcion, "Evento"),
            detalle: typeof evento.detalle === "string" ? evento.detalle : undefined,
            estado,
          },
        ];
      })
    : [];

  if (eventos.length > 0) return eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Órdenes antiguas: se reconstruye el evento inicial y los cambios de estado.
  const reconstruidos: EventoOrden[] = [
    {
      id: generarId(),
      tipo: "CREACION",
      fecha: creadoEn,
      usuarioId: historial[0]?.usuarioId ?? USUARIO_POR_DEFECTO,
      descripcion: "Recepción registrada",
      estado: "RECIBIDO",
    },
  ];
  for (const cambio of historial) {
    if (cambio.estado === "RECIBIDO") continue;
    reconstruidos.push({
      id: generarId(),
      tipo: "ESTADO",
      fecha: cambio.fecha,
      usuarioId: cambio.usuarioId,
      descripcion: `Estado: ${META_ESTADO[cambio.estado].etiqueta}`,
      detalle: cambio.nota,
      estado: cambio.estado,
    });
  }
  return reconstruidos.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

function normalizarNotas(valor: unknown): NotaSeguimiento[] {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((crudo) => {
    if (!crudo || typeof crudo !== "object") return [];
    const nota = crudo as Record<string, unknown>;
    if (typeof nota.texto !== "string") return [];
    return [
      {
        id: typeof nota.id === "string" ? nota.id : generarId(),
        fecha: typeof nota.fecha === "string" ? nota.fecha : new Date().toISOString(),
        texto: nota.texto,
      },
    ];
  });
}

function normalizarSolucion(valor: unknown): SolucionProblema {
  const crudo = (valor && typeof valor === "object" ? valor : {}) as Record<string, unknown>;
  return {
    causaRaiz: texto(crudo.causaRaiz),
    trabajoRealizado: texto(crudo.trabajoRealizado),
    repuestosUsados: texto(crudo.repuestosUsados),
    actualizadoEn:
      typeof crudo.actualizadoEn === "string" ? crudo.actualizadoEn : undefined,
    actualizadoPor:
      typeof crudo.actualizadoPor === "string" ? crudo.actualizadoPor : undefined,
  };
}

function esTipoSugerencia(valor: unknown): valor is TipoSugerencia {
  return valor === "SUGERENCIA" || valor === "OBSERVACION";
}

function normalizarSugerencias(valor: unknown): Sugerencia[] {
  if (!Array.isArray(valor)) return [];
  return valor.flatMap((crudo) => {
    if (!crudo || typeof crudo !== "object") return [];
    const sugerencia = crudo as Record<string, unknown>;
    if (typeof sugerencia.texto !== "string" || !sugerencia.texto.trim()) return [];
    return [
      {
        id: typeof sugerencia.id === "string" ? sugerencia.id : generarId(),
        tipo: esTipoSugerencia(sugerencia.tipo) ? sugerencia.tipo : "OBSERVACION",
        texto: sugerencia.texto,
        autor: texto(sugerencia.autor, "técnico"),
        fecha:
          typeof sugerencia.fecha === "string" ? sugerencia.fecha : new Date().toISOString(),
        atendida: booleano(sugerencia.atendida),
      },
    ];
  });
}

function normalizarNivel(valor: unknown): NivelDificultad {
  return valor === "Básico" || valor === "Intermedio" || valor === "Avanzado" ? valor : "";
}

function normalizarTecnicos(valor: unknown, tecnicoAsignado: string): string[] {
  const lista = Array.isArray(valor)
    ? valor.filter((nombre): nombre is string => typeof nombre === "string" && nombre.trim() !== "")
    : [];
  if (lista.length > 0) return lista;
  return tecnicoAsignado ? [tecnicoAsignado] : [];
}

function normalizarOrigen(valor: unknown): ImportMetadata | undefined {
  if (!valor || typeof valor !== "object") return undefined;
  const crudo = valor as Record<string, unknown>;
  if (typeof crudo.sourceFile !== "string" || typeof crudo.sourceSheet !== "string") {
    return undefined;
  }
  return {
    sourceFile: crudo.sourceFile,
    sourceSheet: crudo.sourceSheet,
    sourceRow: Math.trunc(numero(crudo.sourceRow, 0)),
    originalId: typeof crudo.originalId === "string" ? crudo.originalId : undefined,
    importedAt:
      typeof crudo.importedAt === "string" ? crudo.importedAt : new Date().toISOString(),
    importBatchId:
      typeof crudo.importBatchId === "string" ? crudo.importBatchId : "importacion",
  };
}

/** Convierte datos desconocidos (localStorage viejo o API) en una OrdenServicio válida. */
export function normalizarOrden(crudo: unknown): OrdenServicio | null {
  if (!crudo || typeof crudo !== "object") return null;
  const orden = crudo as Record<string, unknown>;
  if (typeof orden.id !== "string" || typeof orden.numeroServicio !== "string") return null;

  const fechaRecepcion = texto(orden.fechaRecepcion, new Date().toISOString());
  const creadoEn = texto(orden.creadoEn) || fechaRecepcion;
  const items = normalizarItems(orden.items);
  const historialEstados = normalizarHistorial(orden.historialEstados, fechaRecepcion);
  const estadoActual = esEstadoOrden(orden.estadoActual)
    ? orden.estadoActual
    : historialEstados.at(-1)?.estado ?? "RECIBIDO";
  const clienteNombre = texto(orden.clienteNombre);
  const clienteCelular = texto(orden.clienteCelular);
  const tecnicoAsignado = texto(orden.tecnicoAsignado);
  const totalDesdeItems = calcularTotalBs(items);
  const totalGuardado = numero(orden.totalBs);
  const equipoTipo = texto(orden.equipoTipo) || "OTRO";

  return {
    id: orden.id,
    numeroServicio: orden.numeroServicio,
    sucursal: texto(orden.sucursal, "CENTRAL"),
    fechaRecepcion,
    creadoEn,
    actualizadoEn:
      typeof orden.actualizadoEn === "string" ? orden.actualizadoEn : undefined,
    actualizadoPor:
      typeof orden.actualizadoPor === "string" ? orden.actualizadoPor : undefined,
    fechaDiagnostico:
      typeof orden.fechaDiagnostico === "string" ? orden.fechaDiagnostico : undefined,
    fechaEntregaEstimada:
      typeof orden.fechaEntregaEstimada === "string" ? orden.fechaEntregaEstimada : undefined,
    fechaEntregaReal: typeof orden.fechaEntregaReal === "string" ? orden.fechaEntregaReal : undefined,
    clienteId: texto(orden.clienteId) || generarClienteId(clienteCelular, clienteNombre),
    clienteNombre,
    clienteCelular,
    clienteCelularOriginal: texto(orden.clienteCelularOriginal, clienteCelular),
    clienteCelularNormalizado:
      texto(orden.clienteCelularNormalizado) || normalizarCelularBolivia(clienteCelular),
    equipoTipo,
    equipoTipoEtiqueta:
      texto(orden.equipoTipoEtiqueta) || etiquetaTipoEquipo(equipoTipo),
    equipoCategoria: esCategoriaEquipo(orden.equipoCategoria)
      ? orden.equipoCategoria
      : categoriaTipoEquipo(equipoTipo),
    equipoDetalle: texto(orden.equipoDetalle),
    marca: texto(orden.marca),
    modelo: texto(orden.modelo),
    numeroSerie: texto(orden.numeroSerie),
    accesorios: texto(orden.accesorios),
    ubicacion: texto(orden.ubicacion),
    ram: texto(orden.ram),
    procesador: texto(orden.procesador),
    almacenamiento: texto(orden.almacenamiento),
    tipoImpresora: texto(orden.tipoImpresora),
    estadoConsumible: texto(orden.estadoConsumible),
    observacionesEquipo: texto(orden.observacionesEquipo),
    reporteProblema: texto(orden.reporteProblema),
    diagnosticoObservaciones: texto(orden.diagnosticoObservaciones),
    nivelDificultad: normalizarNivel(orden.nivelDificultad),
    tecnicoAsignado,
    tecnicos: normalizarTecnicos(orden.tecnicos, tecnicoAsignado),
    estadoActual,
    estadoOriginal: texto(orden.estadoOriginal, estadoActual),
    items,
    totalBs: totalDesdeItems > 0 ? totalDesdeItems : totalGuardado,
    costoServicio: numero(orden.costoServicio),
    costoProducto: numero(orden.costoProducto),
    anticipo: numero(orden.anticipo),
    totalCobrado: numero(orden.totalCobrado),
    garantiaMeses:
      typeof orden.garantiaMeses === "number" && Number.isFinite(orden.garantiaMeses)
        ? orden.garantiaMeses
        : null,
    garantiaRealizada: booleano(orden.garantiaRealizada),
    checklistQa: normalizarChecklist(orden.checklistQa),
    historialEstados,
    eventos: normalizarEventos(orden.eventos, historialEstados, creadoEn),
    notasSeguimiento: normalizarNotas(orden.notasSeguimiento),
    solucionProblema: normalizarSolucion(orden.solucionProblema),
    sugerencias: normalizarSugerencias(orden.sugerencias),
    origen: normalizarOrigen(orden.origen),
    requiereRevision: booleano(orden.requiereRevision),
    motivosRevision: Array.isArray(orden.motivosRevision)
      ? orden.motivosRevision.filter((motivo): motivo is string => typeof motivo === "string")
      : [],
  };
}

function ordenarPorFecha(ordenes: OrdenServicio[]): OrdenServicio[] {
  return ordenes.sort((a, b) => {
    const diferencia =
      new Date(b.fechaRecepcion).getTime() - new Date(a.fechaRecepcion).getTime();
    if (diferencia !== 0) return diferencia;
    return new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime();
  });
}

function estadoActualDe(orden: OrdenServicio): EstadoOrden {
  return orden.estadoActual ?? orden.historialEstados[orden.historialEstados.length - 1]?.estado ?? "RECIBIDO";
}

function eventoBase(
  tipo: TipoEventoOrden,
  descripcion: string,
  usuarioId: string,
  opciones?: { detalle?: string; estado?: EstadoOrden; fecha?: string },
): EventoOrden {
  return {
    id: generarId(),
    tipo,
    fecha: opciones?.fecha ?? new Date().toISOString(),
    usuarioId,
    descripcion,
    detalle: opciones?.detalle,
    estado: opciones?.estado,
  };
}

function conEvento(orden: OrdenServicio, evento: EventoOrden): OrdenServicio {
  return { ...orden, eventos: [...orden.eventos, evento] };
}

function camposCambiados(actual: OrdenServicio, cambios: CambiosOrden): string[] {
  const registro = actual as unknown as Record<string, unknown>;
  const propuestos = cambios as Record<string, unknown>;
  return Object.keys(cambios).filter(
    (clave) => JSON.stringify(propuestos[clave]) !== JSON.stringify(registro[clave]),
  );
}

export class LocalOrdenRepository implements OrdenRepository {
  async getAll(): Promise<OrdenServicio[]> {
    return ordenarPorFecha(leerCrudo());
  }

  async getById(id: string): Promise<OrdenServicio | null> {
    return leerCrudo().find((orden) => orden.id === id) ?? null;
  }

  async save(orden: OrdenServicio): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const normalizada = normalizarOrden(orden);
    if (!normalizada) throw new Error("La orden no tiene los campos mínimos requeridos.");
    const indice = ordenes.findIndex((actual) => actual.id === normalizada.id);
    if (indice >= 0) ordenes[indice] = normalizada;
    else ordenes.unshift(normalizada);
    escribirCrudo(ordenes);
    return normalizada;
  }

  async saveMany(
    nuevas: OrdenServicio[],
  ): Promise<{ creadas: number; actualizadas: number }> {
    const ordenes = leerCrudo();
    let creadas = 0;
    let actualizadas = 0;

    for (const cruda of nuevas) {
      const normalizada = normalizarOrden(cruda);
      if (!normalizada) continue;
      const indice = ordenes.findIndex((actual) => actual.id === normalizada.id);
      if (indice >= 0) {
        ordenes[indice] = normalizada;
        actualizadas += 1;
      } else {
        ordenes.unshift(normalizada);
        creadas += 1;
      }
    }

    escribirCrudo(ordenes);
    return { creadas, actualizadas };
  }

  async create(input: NuevaOrdenInput): Promise<OrdenServicio> {
    const orden = crearOrdenServicio(input);
    const ordenes = leerCrudo();
    ordenes.unshift(orden);
    escribirCrudo(ordenes);
    return orden;
  }

  async update(
    id: string,
    cambios: CambiosOrden,
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const actual = ordenes[indice];
    const cambiados = camposCambiados(actual, cambios);
    if (cambiados.length === 0) return actual;

    const combinada: OrdenServicio = { ...actual, ...cambios };
    if (cambios.clienteCelular !== undefined) {
      combinada.clienteCelularOriginal = cambios.clienteCelular;
      combinada.clienteCelularNormalizado = normalizarCelularBolivia(cambios.clienteCelular);
    }
    if (cambios.equipoTipo !== undefined) {
      combinada.equipoTipoEtiqueta =
        cambios.equipoTipoEtiqueta?.trim() || etiquetaTipoEquipo(cambios.equipoTipo);
      combinada.equipoCategoria = esCategoriaEquipo(cambios.equipoCategoria)
        ? cambios.equipoCategoria
        : categoriaTipoEquipo(cambios.equipoTipo);
    }

    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;
    const normalizada = normalizarOrden({
      ...combinada,
      actualizadoEn: opciones?.marcarActualizacion === false ? actual.actualizadoEn : ahora,
      actualizadoPor:
        opciones?.marcarActualizacion === false ? actual.actualizadoPor : usuarioId,
    });
    if (!normalizada) throw new Error("Los cambios dejan la orden en un estado inválido.");

    const actualizada = conEvento(normalizada, {
      ...eventoBase(
        "EDICION",
        opciones?.descripcion?.trim() || "Edición de la orden",
        usuarioId,
        { fecha: ahora },
      ),
      detalle:
        opciones?.detalle?.trim() ||
        `Campos modificados: ${cambiados.join(", ")}`,
    });

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async cambiarEstado(
    id: string,
    estado: EstadoOrden,
    usuarioId = USUARIO_POR_DEFECTO,
    nota?: string,
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const orden = ordenes[indice];
    if (estadoActualDe(orden) === estado) return orden;

    const fecha = new Date().toISOString();

    // Fechas derivadas: se completan al avanzar y se limpian al corregir el estado.
    if (estado === "EN_DIAGNOSTICO" && !orden.fechaDiagnostico) {
      orden.fechaDiagnostico = fecha;
    }
    if (estado === "RECIBIDO") {
      orden.fechaDiagnostico = undefined;
    }
    if (estado === "ENTREGADO") {
      if (!orden.fechaEntregaReal) orden.fechaEntregaReal = fecha;
    } else {
      orden.fechaEntregaReal = undefined;
    }

    orden.historialEstados = [
      ...orden.historialEstados,
      {
        estado,
        fecha,
        usuarioId,
        nota: nota?.trim() ? nota.trim() : undefined,
      },
    ];
    orden.estadoActual = estado;
    orden.eventos = [
      ...orden.eventos,
      eventoBase("ESTADO", `Estado: ${META_ESTADO[estado].etiqueta}`, usuarioId, {
        fecha,
        estado,
        detalle: nota?.trim() || undefined,
      }),
    ];
    ordenes[indice] = orden;

    escribirCrudo(ordenes);
    return orden;
  }

  async actualizarItems(
    id: string,
    items: ItemServicio[],
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const actual = ordenes[indice];
    const normalizados = normalizarItems(items);
    if (JSON.stringify(normalizados) === JSON.stringify(actual.items)) return actual;

    const totalCalculado = calcularTotalBs(normalizados);
    const totales = calcularTotalesCotizacion(normalizados);
    const teniaItems = actual.items.length > 0;
    const total = normalizados.length > 0 ? totalCalculado : teniaItems ? 0 : actual.totalBs;

    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;
    const actualizada = conEvento(
      {
        ...actual,
        items: normalizados,
        totalBs: total,
        actualizadoEn: opciones?.marcarActualizacion === false ? actual.actualizadoEn : ahora,
        actualizadoPor:
          opciones?.marcarActualizacion === false ? actual.actualizadoPor : usuarioId,
      },
      {
        ...eventoBase(
          "COTIZACION",
          opciones?.descripcion?.trim() || "Cotización actualizada",
          usuarioId,
          { fecha: ahora },
        ),
        detalle:
          opciones?.detalle?.trim() ||
          `${normalizados.length} ítem(s) · Total aprobado ${totales.totalAprobado.toFixed(2)} Bs. ` +
            `· Mano de obra ${totales.manoObraAprobada.toFixed(2)} Bs. ` +
            `· Insumos ${totales.insumosAprobados.toFixed(2)} Bs.`,
      },
    );

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async actualizarChecklist(
    id: string,
    checklist: ChecklistQa,
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const actual = ordenes[indice];
    const siguiente = { ...crearChecklistQaVacio(), ...checklist };
    if (JSON.stringify(siguiente) === JSON.stringify(actual.checklistQa)) return actual;

    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;
    const actualizada = conEvento(
      {
        ...actual,
        checklistQa: siguiente,
        actualizadoEn: opciones?.marcarActualizacion === false ? actual.actualizadoEn : ahora,
        actualizadoPor:
          opciones?.marcarActualizacion === false ? actual.actualizadoPor : usuarioId,
      },
      eventoBase("QA", opciones?.descripcion?.trim() || "Checklist de calidad actualizado", usuarioId, {
        fecha: ahora,
      }),
    );

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async agregarNotaSeguimiento(
    id: string,
    textoNota: string,
    usuarioId = USUARIO_POR_DEFECTO,
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const limpia = textoNota.trim();
    if (!limpia) return ordenes[indice];

    const ahora = new Date().toISOString();
    const actual = ordenes[indice];
    const nota: NotaSeguimiento = {
      id: generarId(),
      fecha: ahora,
      texto: limpia,
    };
    const actualizada = conEvento(
      {
        ...actual,
        notasSeguimiento: [...actual.notasSeguimiento, nota],
      },
      eventoBase("NOTA", "Nota de seguimiento", usuarioId, {
        fecha: ahora,
        detalle: limpia,
      }),
    );

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async actualizarSolucion(
    id: string,
    solucion: SolucionProblema,
    usuarioId = "tecnico",
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const actual = ordenes[indice];
    const ahora = new Date().toISOString();
    const actualizada = conEvento(
      {
        ...actual,
        solucionProblema: {
          causaRaiz: solucion.causaRaiz.trim(),
          trabajoRealizado: solucion.trabajoRealizado.trim(),
          repuestosUsados: solucion.repuestosUsados.trim(),
          actualizadoEn: ahora,
          actualizadoPor: usuarioId,
        },
      },
      eventoBase("SOLUCION", "Solución técnica actualizada", usuarioId, { fecha: ahora }),
    );

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async agregarSugerencia(
    id: string,
    sugerencia: NuevaSugerencia,
    autor = "tecnico",
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);
    if (!sugerencia.texto.trim()) return ordenes[indice];

    const actual = ordenes[indice];
    const nueva = crearSugerencia(sugerencia, autor);
    const actualizada = conEvento(
      {
        ...actual,
        sugerencias: [nueva, ...actual.sugerencias],
      },
      eventoBase("SUGERENCIA", `Sugerencia (${nueva.tipo.toLowerCase()})`, autor, {
        fecha: nueva.fecha,
        detalle: nueva.texto,
      }),
    );

    ordenes[indice] = actualizada;
    escribirCrudo(ordenes);
    return actualizada;
  }

  async alternarSugerenciaAtendida(id: string, sugerenciaId: string): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    ordenes[indice].sugerencias = ordenes[indice].sugerencias.map((sugerencia) =>
      sugerencia.id === sugerenciaId
        ? { ...sugerencia, atendida: !sugerencia.atendida }
        : sugerencia,
    );
    escribirCrudo(ordenes);
    return ordenes[indice];
  }

  async eliminar(id: string): Promise<void> {
    escribirCrudo(leerCrudo().filter((orden) => orden.id !== id));
  }
}

/**
 * Singleton que consume la UI. Cambiar esta línea por `new SupabaseOrdenRepository()`
 * es el único paso necesario para migrar de localStorage a base de datos.
 */
export const ordenRepository: OrdenRepository = new LocalOrdenRepository();

export { USUARIO_POR_DEFECTO };

/** Suma de desglose de una lista de ítems (atajo usado por la UI). */
export function totalesDeItems(items: readonly ItemServicio[]): ReturnType<
  typeof calcularTotalesCotizacion
> {
  return calcularTotalesCotizacion(items);
}

export { desglosarItem };
