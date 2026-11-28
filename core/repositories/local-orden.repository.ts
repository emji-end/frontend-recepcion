import { esEstadoOrden, type EstadoOrden } from "../domain/estados";
import {
  calcularTotalBs,
  crearChecklistQaVacio,
  crearOrdenServicio,
  crearSugerencia,
  generarClienteId,
  generarId,
  normalizarCelularBolivia,
  type CambiosOrden,
  type ChecklistQa,
  type HistorialEstado,
  type ItemServicio,
  type NivelDificultad,
  type NuevaOrdenInput,
  type NuevaSugerencia,
  type NotaSeguimiento,
  type OrdenServicio,
  type SolucionProblema,
  type Sugerencia,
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
    return [
      {
        id: item.id,
        tipo,
        descripcion: item.descripcion,
        precioBs:
          typeof item.precioBs === "number" && Number.isFinite(item.precioBs) ? item.precioBs : 0,
        aprobado: booleano(item.aprobado),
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

function numero(valor: unknown, porDefecto = 0): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : porDefecto;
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

  return {
    id: orden.id,
    numeroServicio: orden.numeroServicio,
    sucursal: texto(orden.sucursal, "CENTRAL"),
    fechaRecepcion,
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
    equipoTipo:
      orden.equipoTipo === "LAPTOP" || orden.equipoTipo === "PC" || orden.equipoTipo === "OTRO"
        ? orden.equipoTipo
        : "OTRO",
    equipoDetalle: texto(orden.equipoDetalle),
    marca: texto(orden.marca),
    modelo: texto(orden.modelo),
    numeroSerie: texto(orden.numeroSerie),
    accesorios: texto(orden.accesorios),
    ubicacion: texto(orden.ubicacion),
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
  return ordenes.sort(
    (a, b) => new Date(b.fechaRecepcion).getTime() - new Date(a.fechaRecepcion).getTime(),
  );
}

function estadoActualDe(orden: OrdenServicio): EstadoOrden {
  return orden.estadoActual ?? orden.historialEstados[orden.historialEstados.length - 1]?.estado ?? "RECIBIDO";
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

  async update(id: string, cambios: CambiosOrden): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const actual = ordenes[indice];
    const actualizada: OrdenServicio = {
      ...actual,
      ...cambios,
      id: actual.id,
      historialEstados: actual.historialEstados,
      notasSeguimiento: actual.notasSeguimiento,
      checklistQa: actual.checklistQa,
      items: actual.items,
      totalBs: actual.totalBs,
    };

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
    ordenes[indice] = orden;

    escribirCrudo(ordenes);
    return orden;
  }

  async actualizarItems(id: string, items: ItemServicio[]): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const totalCalculado = calcularTotalBs(items);
    const totalPrevio = ordenes[indice].totalBs;
    ordenes[indice].items = items;
    // Los ítems importados del reporte no traen precio unitario: se conserva
    // el total original mientras no se agregue un ítem con precio.
    ordenes[indice].totalBs =
      totalCalculado > 0 ? totalCalculado : items.length > 0 ? totalPrevio : 0;
    escribirCrudo(ordenes);
    return ordenes[indice];
  }

  async actualizarChecklist(id: string, checklist: ChecklistQa): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    ordenes[indice].checklistQa = { ...crearChecklistQaVacio(), ...checklist };
    escribirCrudo(ordenes);
    return ordenes[indice];
  }

  async agregarNotaSeguimiento(id: string, textoNota: string): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    const limpia = textoNota.trim();
    if (!limpia) return ordenes[indice];

    const nota: NotaSeguimiento = {
      id: generarId(),
      fecha: new Date().toISOString(),
      texto: limpia,
    };
    ordenes[indice].notasSeguimiento = [...ordenes[indice].notasSeguimiento, nota];
    escribirCrudo(ordenes);
    return ordenes[indice];
  }

  async actualizarSolucion(
    id: string,
    solucion: SolucionProblema,
    usuarioId = "tecnico",
  ): Promise<OrdenServicio> {
    const ordenes = leerCrudo();
    const indice = ordenes.findIndex((orden) => orden.id === id);
    if (indice < 0) throw new Error(`No se encontró la orden ${id}.`);

    ordenes[indice].solucionProblema = {
      causaRaiz: solucion.causaRaiz.trim(),
      trabajoRealizado: solucion.trabajoRealizado.trim(),
      repuestosUsados: solucion.repuestosUsados.trim(),
      actualizadoEn: new Date().toISOString(),
      actualizadoPor: usuarioId,
    };
    escribirCrudo(ordenes);
    return ordenes[indice];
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

    ordenes[indice].sugerencias = [
      crearSugerencia(sugerencia, autor),
      ...ordenes[indice].sugerencias,
    ];
    escribirCrudo(ordenes);
    return ordenes[indice];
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
