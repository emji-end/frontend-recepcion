import * as XLSX from "xlsx";

import type { EstadoOrden } from "../../../core/domain/estados";
import { categoriaTipoEquipo, etiquetaTipoEquipo } from "../../../core/domain/equipo";
import {
  calcularTotalBs,
  crearChecklistQaVacio,
  crearItemServicio,
  generarClienteId,
  generarId,
  normalizarCelularBolivia,
  type ChecklistQa,
  type EquipoTipo,
  type HistorialEstado,
  type ItemServicio,
  type NivelDificultad,
  type OrdenServicio,
  type TipoItemServicio,
} from "../../../core/domain/orden";
import type {
  AdvertenciaImportacion,
  ImportMetadata,
  ResultadoParseo,
} from "../../../core/domain/importacion";
import { ESTADOS_PEDIDO, type EstadoPedido, type PedidoComponente } from "../../../core/domain/pedido";
import type { TarifaItem } from "../../../core/domain/tarifario";
import type { NivelTecnico, Tecnico } from "../../../core/domain/tecnico";
import { normalizarNombreTecnico } from "../../../core/domain/tecnico";

/**
 * Parser de los Excel históricos de COMPMASTER.
 * Es una función pura: recibe el archivo y devuelve registros normalizados,
 * advertencias y metadatos de procedencia. No escribe en localStorage.
 */

type Celda = string | number | boolean | Date | null | undefined;
type Fila = Celda[];

const OFFSET_BOLIVIA = "-04:00";

function texto(valor: Celda): string {
  if (valor === null || valor === undefined) return "";
  if (typeof valor === "string") return valor.replace(/\s+/g, " ").trim();
  return String(valor).trim();
}

function esVacio(valor: Celda): boolean {
  return texto(valor) === "" || texto(valor) === "—" || texto(valor) === "-";
}

function numero(valor: Celda): number | null {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor;
  if (typeof valor === "string") {
    const limpio = valor.replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}\b)/g, "");
    const numeroParseado = Number.parseFloat(limpio.replace(",", "."));
    return Number.isFinite(numeroParseado) ? numeroParseado : null;
  }
  return null;
}

function booleano(valor: Celda): boolean {
  if (typeof valor === "boolean") return valor;
  const t = texto(valor).toLowerCase();
  return t === "true" || t === "verdadero" || t === "sí" || t === "si";
}

/** Normaliza encabezados para poder compararlos sin acentos ni símbolos. */
function normalizarEncabezado(valor: Celda): string {
  return texto(valor)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buscarColumna(headers: string[], ...claves: string[]): number {
  for (const clave of claves) {
    const buscada = normalizarEncabezado(clave);
    const exacta = headers.indexOf(buscada);
    if (exacta >= 0) return exacta;
  }
  for (const clave of claves) {
    const buscada = normalizarEncabezado(clave);
    const parcial = headers.findIndex(
      (header) => header.length > 0 && header.includes(buscada),
    );
    if (parcial >= 0) return parcial;
  }
  return -1;
}

function detectarFilaEncabezado(filas: Fila[], claves: string[]): number {
  for (let i = 0; i < Math.min(12, filas.length); i += 1) {
    const headers = filas[i].map(normalizarEncabezado);
    if (claves.some((clave) => headers.includes(normalizarEncabezado(clave)))) return i;
  }
  return -1;
}

/** Fecha de Excel (serial, Date o texto) a componentes. */
function fechaPartes(valor: Celda): { y: number; m: number; d: number; h: number; min: number } | null {
  if (valor === null || valor === undefined || valor === "") return null;

  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return {
      y: valor.getFullYear(),
      m: valor.getMonth() + 1,
      d: valor.getDate(),
      h: valor.getHours(),
      min: valor.getMinutes(),
    };
  }

  if (typeof valor === "number" && valor > 0) {
    if (valor < 1) {
      const codigo = XLSX.SSF.parse_date_code(valor);
      if (!codigo) return null;
      return { y: 1899, m: 12, d: 30, h: codigo.H, min: codigo.M };
    }
    if (valor > 20000) {
      const codigo = XLSX.SSF.parse_date_code(valor);
      if (!codigo) return null;
      return { y: codigo.y, m: codigo.m, d: codigo.d, h: codigo.H, min: codigo.M };
    }
  }

  const t = texto(valor);
  if (!t) return null;

  // dd/mm/yyyy[, hh:mm]
  const dmy = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[,\s]+(\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const dia = Number(dmy[1]);
    const mes = Number(dmy[2]);
    let anio = Number(dmy[3]);
    if (anio < 100) anio += 2000;
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    return { y: anio, m: mes, d: dia, h: Number(dmy[4] ?? 0), min: Number(dmy[5] ?? 0) };
  }

  // yyyy-mm-dd[ hh:mm:ss]
  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
  if (iso) {
    return {
      y: Number(iso[1]),
      m: Number(iso[2]),
      d: Number(iso[3]),
      h: Number(iso[4] ?? 0),
      min: Number(iso[5] ?? 0),
    };
  }

  const soloHora = t.match(/^(\d{1,2}):(\d{2})/);
  if (soloHora) {
    return { y: 1899, m: 12, d: 30, h: Number(soloHora[1]), min: Number(soloHora[2]) };
  }

  return null;
}

function aISO(
  valorFecha: Celda,
  valorHora?: Celda,
  porDefecto?: string,
): string | undefined {
  const partes = fechaPartes(valorFecha);
  if (!partes || partes.y < 1900) return porDefecto;

  let h = partes.h;
  let min = partes.min;
  const hora = fechaPartes(valorHora ?? null);
  if (hora && hora.y < 1900) {
    h = hora.h;
    min = hora.min;
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  // 36 s de desfase típico de los seriales de Excel: se redondea al minuto.
  const fecha = `${partes.y}-${pad(partes.m)}-${pad(partes.d)}T${pad(h)}:${pad(min)}:00${OFFSET_BOLIVIA}`;
  return fecha;
}

function soloFechaISO(valor: Celda): string | undefined {
  const partes = fechaPartes(valor);
  if (!partes || partes.y < 1900) return undefined;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${partes.y}-${pad(partes.m)}-${pad(partes.d)}T12:00:00${OFFSET_BOLIVIA}`;
}

/** Normaliza estados del Excel a los estados internos, sin inventar. */
function normalizarEstado(valor: Celda): { estado: EstadoOrden; reconocido: boolean; original: string } {
  const original = texto(valor);
  const t = normalizarEncabezado(original);

  const mapa: [RegExp, EstadoOrden][] = [
    [/^entregado$/, "ENTREGADO"],
    [/^listo para entrega/, "LISTO_PARA_ENTREGAR"],
    [/^en reparacion/, "EN_REPARACION"],
    [/^en diagnostico/, "EN_DIAGNOSTICO"],
    [/^esperando aprobacion/, "ESPERANDO_APROBACION"],
    [/^esperando repuesto/, "ESPERANDO_REPUESTO"],
    [/^equipo sin solucion|^sin solucion/, "SIN_SOLUCION"],
    [/^cancelado/, "CANCELADO"],
    [/^baja$|dado de baja/, "DADO_DE_BAJA"],
    [/^pendiente$/, "RECIBIDO"],
    [/^recibido$/, "RECIBIDO"],
  ];

  for (const [patron, estado] of mapa) {
    if (patron.test(t)) return { estado, reconocido: true, original };
  }

  // Valores ambiguos observados en el Excel (OJO, URGENTE, REVISION…).
  if (/urgente|ojo|revision|diagnostico|listo|buscar|comprado|di$/.test(t)) {
    return { estado: "RECIBIDO", reconocido: false, original };
  }

  return { estado: "RECIBIDO", reconocido: false, original };
}

function normalizarSucursal(valor: Celda): string {
  const t = normalizarEncabezado(valor);
  if (t.includes("alto")) return "El Alto";
  if (t.includes("paz") || t.includes("central")) return "La Paz";
  return texto(valor) || "La Paz";
}

function normalizarEquipo(valor: Celda): EquipoTipo {
  const t = normalizarEncabezado(valor);
  if (t.includes("impresora") || t.includes("printer")) return "IMPRESORA";
  if (t.includes("laptop") || t.includes("notebook")) return "LAPTOP";
  if (t.includes("pc") || t.includes("escritorio") || t.includes("aio")) return "PC";
  return "OTRO";
}

function separarMarcaModelo(detalle: string): { marca: string; modelo: string } {
  const limpio = detalle.trim();
  if (!limpio) return { marca: "", modelo: "" };
  const [primera, ...resto] = limpio.split(" ");
  if (resto.length === 0) return { marca: primera, modelo: "" };
  return { marca: primera, modelo: resto.join(" ") };
}

function normalizarTelefono(valor: Celda): string {
  return texto(valor).replace(/[^\d+]/g, "");
}

function crearOrigen(
  archivo: string,
  hoja: string,
  fila: number,
  originalId: string | undefined,
  lote: string,
  importadoEn: string,
): ImportMetadata {
  return {
    sourceFile: archivo,
    sourceSheet: hoja,
    sourceRow: fila,
    originalId: originalId || undefined,
    importedAt: importadoEn,
    importBatchId: lote,
  };
}

interface ContextoParseo {
  archivo: string;
  lote: string;
  importadoEn: string;
  advertencias: AdvertenciaImportacion[];
}

function advertir(
  ctx: ContextoParseo,
  hoja: string,
  fila: number,
  mensaje: string,
  tipo: "ADVERTENCIA" | "ERROR" = "ADVERTENCIA",
): void {
  ctx.advertencias.push({ archivo: ctx.archivo, hoja, fila, tipo, mensaje });
}

function checklistDesdeTexto(valor: Celda): ChecklistQa {
  const completo = normalizarEncabezado(texto(valor)).startsWith("si");
  const base = crearChecklistQaVacio();
  if (!completo) return base;
  return {
    ...base,
    problemaOriginalResuelto: true,
    driversOk: true,
    windowsOfficeActivado: true,
    sonidoOk: true,
    wifiRedOk: true,
    observacionesQa: "Checklist importado como completo desde el reporte Excel.",
  };
}

function parsearItemsReporte(valor: Celda): ItemServicio[] {
  const textoItems = texto(valor);
  if (!textoItems) return [];
  return textoItems
    .split("|")
    .map((parte) => parte.trim())
    .filter(Boolean)
    .flatMap((parte) => {
      const match = parte.match(/^(Preventivo|Reparación|Venta|Reparacion):\s*(.*?)\s*\((aprobado|pendiente)\)/i);
      if (!match) return [];
      const tipo: TipoItemServicio = /preventivo/i.test(match[1])
        ? "PREVENTIVO"
        : /venta/i.test(match[1])
          ? "VENTA"
          : "REPARACION";
      return [
        {
          ...crearItemServicio({
            tipo,
            descripcion: match[2].trim(),
            precioBs: 0,
          }),
          aprobado: match[3].toLowerCase() === "aprobado",
        },
      ];
    });
}

/* ------------------------------------------------------------------ */
/* Órdenes del reporte exportado por la propia app                     */
/* ------------------------------------------------------------------ */

function parsearOrdenesReporte(
  filas: Fila[],
  hoja: string,
  ctx: ContextoParseo,
): OrdenServicio[] {
  const idx = detectarFilaEncabezado(filas, ["N° Servicio", "N° Servicio"]);
  if (idx < 0) return [];
  const headers = filas[idx].map(normalizarEncabezado);

  const col = {
    numero: buscarColumna(headers, "n servicio"),
    sucursal: buscarColumna(headers, "sucursal"),
    cliente: buscarColumna(headers, "cliente"),
    celular: buscarColumna(headers, "celular"),
    equipo: buscarColumna(headers, "equipo"),
    detalle: buscarColumna(headers, "detalle del equipo"),
    problema: buscarColumna(headers, "problema reportado"),
    diagnostico: buscarColumna(headers, "diagnostico"),
    tecnico: buscarColumna(headers, "tecnico"),
    estado: buscarColumna(headers, "estado"),
    fechaRecepcion: buscarColumna(headers, "fecha recepcion"),
    entregaEstimada: buscarColumna(headers, "entrega estimada"),
    entregaReal: buscarColumna(headers, "entrega real"),
    items: buscarColumna(headers, "items cotizados"),
    total: buscarColumna(headers, "total aprobado"),
    qa: buscarColumna(headers, "qa completo"),
    notas: buscarColumna(headers, "notas de seguimiento"),
  };

  const ordenes: OrdenServicio[] = [];

  for (let i = idx + 1; i < filas.length; i += 1) {
    const fila = filas[i];
    if (!fila || fila.every((celda) => esVacio(celda))) continue;

    const numeroServicio = texto(fila[col.numero]);
    if (!numeroServicio) continue;

    const cliente = texto(fila[col.cliente]);
    const celular = normalizarTelefono(fila[col.celular]);
    const detalle = texto(fila[col.detalle]);
    const estadoInfo = normalizarEstado(fila[col.estado]);
    const fechaRecepcion = aISO(fila[col.fechaRecepcion], null, ctx.importadoEn);
    const fechaEntregaReal = aISO(fila[col.entregaReal]);
    const fechaEntregaEstimada = aISO(fila[col.entregaEstimada]);
    const items = parsearItemsReporte(fila[col.items]);
    const total = numero(fila[col.total]) ?? calcularTotalBs(items);
    const tecnicos = texto(fila[col.tecnico])
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t && normalizarEncabezado(t) !== "sin asignar");
    const { marca, modelo } = separarMarcaModelo(detalle);
    const equipoTipo = normalizarEquipo(fila[col.equipo]);

    const historial: HistorialEstado[] = [
      { estado: "RECIBIDO", fecha: fechaRecepcion ?? ctx.importadoEn, usuarioId: "importacion" },
    ];
    if (fechaEntregaReal && estadoInfo.estado === "ENTREGADO") {
      historial.push({
        estado: "ENTREGADO",
        fecha: fechaEntregaReal,
        usuarioId: "importacion",
        nota: "Fecha de entrega del reporte.",
      });
    }

    const orden: OrdenServicio = {
      id: generarId(),
      numeroServicio,
      sucursal: texto(fila[col.sucursal]) || "CENTRAL",
      fechaRecepcion: fechaRecepcion ?? ctx.importadoEn,
      creadoEn: ctx.importadoEn,
      fechaEntregaEstimada,
      fechaEntregaReal,
      clienteId: generarClienteId(celular, cliente),
      clienteNombre: cliente || "Sin nombre",
      clienteCelular: celular,
      clienteCelularOriginal: celular,
      clienteCelularNormalizado: normalizarCelularBolivia(celular),
      equipoTipo,
      equipoTipoEtiqueta: etiquetaTipoEquipo(equipoTipo),
      equipoCategoria: categoriaTipoEquipo(equipoTipo),
      equipoDetalle: detalle,
      marca,
      modelo,
      numeroSerie: "",
      accesorios: "",
      ubicacion: "",
      ram: "",
      procesador: "",
      almacenamiento: "",
      tipoImpresora: "",
      estadoConsumible: "",
      observacionesEquipo: "",
      reporteProblema: texto(fila[col.problema]),
      diagnosticoObservaciones: texto(fila[col.diagnostico]),
      nivelDificultad: "",
      tecnicoAsignado: tecnicos[0] ?? "",
      tecnicos,
      estadoActual: estadoInfo.estado,
      estadoOriginal: estadoInfo.original,
      items,
      totalBs: total,
      costoServicio: 0,
      costoProducto: 0,
      anticipo: 0,
      totalCobrado: 0,
      garantiaMeses: null,
      garantiaRealizada: false,
      checklistQa: checklistDesdeTexto(fila[col.qa]),
      historialEstados: historial,
      eventos: [],
      notasSeguimiento: texto(fila[col.notas])
        ? [
            {
              id: generarId(),
              fecha: fechaRecepcion ?? ctx.importadoEn,
              texto: texto(fila[col.notas]),
            },
          ]
        : [],
      solucionProblema: { causaRaiz: "", trabajoRealizado: "", repuestosUsados: "" },
      sugerencias: [],
      origen: crearOrigen(ctx.archivo, hoja, i + 1, numeroServicio, ctx.lote, ctx.importadoEn),
      requiereRevision: !estadoInfo.reconocido,
      motivosRevision: estadoInfo.reconocido
        ? []
        : [`Estado no reconocido: "${estadoInfo.original}"`],
    };

    if (celular.replace(/\D/g, "").length < 7) {
      orden.requiereRevision = true;
      orden.motivosRevision.push("Celular inválido o vacío");
    }
    if (
      fechaRecepcion &&
      new Date(fechaRecepcion).getTime() > new Date(ctx.importadoEn).getTime() + 86_400_000
    ) {
      orden.requiereRevision = true;
      orden.motivosRevision.push("Fecha de recepción futura respecto a la importación");
    }
    ordenes.push(orden);
  }

  return ordenes;
}

/* ------------------------------------------------------------------ */
/* Órdenes históricas (hojas de registro)                              */
/* ------------------------------------------------------------------ */

function parsearHojaRegistro(
  filas: Fila[],
  hoja: string,
  ctx: ContextoParseo,
): OrdenServicio[] {
  const idx = detectarFilaEncabezado(filas, ["N° Ticket", "N Ticket", "Ticket"]);
  if (idx < 0) return [];
  const headers = filas[idx].map(normalizarEncabezado);

  const col = {
    ticket: buscarColumna(headers, "n ticket", "n servicio"),
    fecha: buscarColumna(headers, "fecha ingreso", "fecha recepcion"),
    sucursal: buscarColumna(headers, "sucursal"),
    estado: buscarColumna(headers, "estado"),
    cliente: buscarColumna(headers, "nombre cliente", "nombre"),
    telefono: buscarColumna(headers, "telefono"),
    categoria: buscarColumna(headers, "categoria"),
    tipo: buscarColumna(headers, "tipo equipo"),
    marca: buscarColumna(headers, "marca modelo", "marca"),
    problema: buscarColumna(headers, "descripcion problema", "problema"),
    dificultad: buscarColumna(headers, "nivel dificultad"),
    entrega: buscarColumna(headers, "fecha entrega"),
    horaEntrega: buscarColumna(headers, "hora est entrega"),
    tecnico1: buscarColumna(headers, "tecnico 1"),
    tecnico2: buscarColumna(headers, "tecnico 2"),
    tecnico3: buscarColumna(headers, "tecnico 3"),
    costoServicio: buscarColumna(headers, "costo servicio"),
    costoProducto: buscarColumna(headers, "costo producto"),
    adelanto: buscarColumna(headers, "adelanto"),
    costoFinal: buscarColumna(headers, "costo final"),
    garantia: buscarColumna(headers, "garantia realizada"),
    diagTecnico: buscarColumna(headers, "diacnostico tecnico", "diagnostico tecnico"),
    diagObs: buscarColumna(headers, "diagnostico observaciones", "observaciones"),
    oficio: buscarColumna(headers, "oficio de cliente"),
    accion: buscarColumna(headers, "accion con el cliente"),
    fechaLlamada: buscarColumna(headers, "fecha llamada"),
    respuestaLlamada: buscarColumna(headers, "respuesta del cliente"),
    entregaReal: buscarColumna(headers, "fecha entrega real"),
    horaRecepcion: buscarColumna(headers, "hora recepcion"),
    horaReal: buscarColumna(headers, "hora real de entrega"),
    garantiaMeses: buscarColumna(headers, "garantia meses"),
    estante: buscarColumna(headers, "estante"),
    fila: buscarColumna(headers, "fila"),
    cable: buscarColumna(headers, "cable de poder"),
    cargador: buscarColumna(headers, "cargador"),
    otros: buscarColumna(headers, "otros"),
  };

  const resultado: OrdenServicio[] = [];
  const vistos = new Map<string, number>();

  for (let i = idx + 1; i < filas.length; i += 1) {
    const fila = filas[i];
    if (!fila || fila.every((celda) => esVacio(celda))) continue;

    const ticketOriginal = texto(fila[col.ticket]);
    const fechaRecepcion = aISO(fila[col.fecha], col.horaRecepcion >= 0 ? fila[col.horaRecepcion] : null);
    const cliente = texto(fila[col.cliente]);
    const telefono = normalizarTelefono(fila[col.telefono]);

    // Fila sin ticket: se conserva como registro provisional para revisión.
    if (!ticketOriginal && !cliente && !texto(fila[col.marca]) && !texto(fila[col.problema])) {
      continue;
    }

    const numeroServicio = ticketOriginal || `S/T-${i + 1}`;
    const estadoInfo = normalizarEstado(fila[col.estado]);
    const detalle = texto(fila[col.marca]);
    const { marca, modelo } = separarMarcaModelo(detalle);
    const equipoTipo = normalizarEquipo(fila[col.tipo]);
    const tecnicos = [col.tecnico1, col.tecnico2, col.tecnico3]
      .map((indice) => (indice >= 0 ? texto(fila[indice]) : ""))
      .filter((nombre) => nombre && nombre !== "—" && nombre !== "-");
    const costoServicio = numero(fila[col.costoServicio]) ?? 0;
    const costoProducto = numero(fila[col.costoProducto]) ?? 0;
    const costoFinal = numero(fila[col.costoFinal]);
    const total = costoFinal ?? costoServicio + costoProducto;
    const anticipo = numero(fila[col.adelanto]) ?? 0;
    const fechaEntrega = aISO(fila[col.entrega], fila[col.horaEntrega]);
    const fechaEntregaReal = aISO(fila[col.entregaReal], fila[col.horaReal]);
    const motivos: string[] = [];

    if (!ticketOriginal) motivos.push("Sin N° de ticket en la fuente");
    if (!fechaRecepcion) motivos.push("Sin fecha de ingreso (se usó la fecha de importación)");
    if (
      fechaRecepcion &&
      new Date(fechaRecepcion).getTime() > new Date(ctx.importadoEn).getTime() + 86_400_000
    ) {
      motivos.push("Fecha de ingreso futura respecto a la importación");
    }
    if (!estadoInfo.reconocido) {
      motivos.push(`Estado no reconocido: "${estadoInfo.original}"`);
    }
    if (telefono.replace(/\D/g, "").length < 7) motivos.push("Celular inválido o vacío");
    if (!cliente) motivos.push("Sin nombre de cliente");

    const anterior = vistos.get(numeroServicio);
    if (anterior !== undefined) {
      motivos.push(`N° de servicio repetido en la fuente (también en fila ${anterior})`);
    } else {
      vistos.set(numeroServicio, i + 1);
    }

    const diagnostico = [texto(fila[col.diagTecnico]), texto(fila[col.diagObs])]
      .filter(Boolean)
      .join(" | ");

    const accesorios: string[] = [];
    if (booleano(fila[col.cable])) accesorios.push("cable de poder");
    if (booleano(fila[col.cargador])) accesorios.push("cargador");
    if (booleano(fila[col.otros])) accesorios.push("otros");

    const ubicacionPartes = [texto(fila[col.estante]), texto(fila[col.fila])].filter(Boolean);

    const historial: HistorialEstado[] = [];
    if (fechaRecepcion) {
      historial.push({
        estado: "RECIBIDO",
        fecha: fechaRecepcion,
        usuarioId: "importacion",
        nota: "Registro histórico importado desde Excel.",
      });
    }
    if (fechaEntregaReal && estadoInfo.estado === "ENTREGADO") {
      historial.push({
        estado: "ENTREGADO",
        fecha: fechaEntregaReal,
        usuarioId: "importacion",
        nota: "Fecha de entrega registrada en el Excel.",
      });
    }

    const notas = [];
    const oficio = texto(fila[col.oficio]);
    const accion = texto(fila[col.accion]);
    const respuesta = texto(fila[col.respuestaLlamada]);
    const fechaLlamada = soloFechaISO(fila[col.fechaLlamada]);
    if (oficio) {
      notas.push({ id: generarId(), fecha: fechaLlamada ?? fechaRecepcion ?? ctx.importadoEn, texto: `Oficio del cliente: ${oficio}` });
    }
    if (accion) {
      notas.push({ id: generarId(), fecha: fechaLlamada ?? fechaRecepcion ?? ctx.importadoEn, texto: `Acción: ${accion}` });
    }
    if (respuesta) {
      notas.push({ id: generarId(), fecha: fechaLlamada ?? fechaRecepcion ?? ctx.importadoEn, texto: `Respuesta del cliente: ${respuesta}` });
    }

    const totalAprobado = total > 0 ? total : 0;
    const orden: OrdenServicio = {
      id: generarId(),
      numeroServicio,
      sucursal: normalizarSucursal(fila[col.sucursal]),
      fechaRecepcion: fechaRecepcion ?? ctx.importadoEn,
      creadoEn: ctx.importadoEn,
      fechaEntregaEstimada: fechaEntrega,
      fechaEntregaReal,
      clienteId: generarClienteId(telefono, cliente),
      clienteNombre: cliente || "Sin nombre",
      clienteCelular: telefono,
      clienteCelularOriginal: texto(fila[col.telefono]),
      clienteCelularNormalizado: normalizarCelularBolivia(telefono),
      equipoTipo,
      equipoTipoEtiqueta: etiquetaTipoEquipo(equipoTipo),
      equipoCategoria: categoriaTipoEquipo(equipoTipo),
      equipoDetalle: detalle,
      marca,
      modelo,
      numeroSerie: "",
      accesorios: accesorios.join(", "),
      ubicacion: ubicacionPartes.join(" / "),
      ram: "",
      procesador: "",
      almacenamiento: "",
      tipoImpresora: "",
      estadoConsumible: "",
      observacionesEquipo: "",
      reporteProblema: texto(fila[col.problema]),
      diagnosticoObservaciones: diagnostico,
      nivelDificultad: ((): NivelDificultad => {
        const nivel = texto(fila[col.dificultad]);
        return nivel === "Básico" || nivel === "Intermedio" || nivel === "Avanzado" ? nivel : "";
      })(),
      tecnicoAsignado: tecnicos[0] ?? "",
      tecnicos,
      estadoActual: estadoInfo.estado,
      estadoOriginal: estadoInfo.original,
      items: [],
      totalBs: totalAprobado,
      costoServicio,
      costoProducto,
      anticipo,
      totalCobrado: 0,
      garantiaMeses: numero(fila[col.garantiaMeses]),
      garantiaRealizada: booleano(fila[col.garantia]),
      checklistQa: crearChecklistQaVacio(),
      historialEstados: historial,
      eventos: [],
      notasSeguimiento: notas,
      solucionProblema: { causaRaiz: "", trabajoRealizado: "", repuestosUsados: "" },
      sugerencias: [],
      origen: crearOrigen(
        ctx.archivo,
        hoja,
        i + 1,
        ticketOriginal || undefined,
        ctx.lote,
        ctx.importadoEn,
      ),
      requiereRevision: motivos.length > 0,
      motivosRevision: motivos,
    };

    resultado.push(orden);
  }

  return resultado;
}

/* ------------------------------------------------------------------ */
/* Técnicos                                                            */
/* ------------------------------------------------------------------ */

function parsearTecnicos(filas: Fila[], ctx: ContextoParseo): Tecnico[] {
  const idx = detectarFilaEncabezado(filas, ["Nombre Técnico", "Nombre"]);
  if (idx < 0) return [];
  const headers = filas[idx].map(normalizarEncabezado);
  const col = {
    id: buscarColumna(headers, "id"),
    nombre: buscarColumna(headers, "nombre tecnico", "nombre"),
    nivel: buscarColumna(headers, "nivel"),
    sucursal: buscarColumna(headers, "sucursal"),
    telefono: buscarColumna(headers, "telefono"),
    estado: buscarColumna(headers, "estado"),
    especialidad: buscarColumna(headers, "especialidad"),
  };

  const tecnicos: Tecnico[] = [];
  for (let i = idx + 1; i < filas.length; i += 1) {
    const fila = filas[i];
    const nombre = texto(fila[col.nombre]);
    if (!nombre) continue;
    const nivelTexto = texto(fila[col.nivel]);
    const nivel: NivelTecnico | "" =
      nivelTexto === "Básico" || nivelTexto === "Intermedio" || nivelTexto === "Avanzado"
        ? nivelTexto
        : "";

    tecnicos.push({
      id: `tec-${texto(fila[col.id]) || normalizarNombreTecnico(nombre).replace(/\s+/g, "-")}`,
      nombre,
      nivel,
      especialidad: texto(fila[col.especialidad]),
      sucursal: texto(fila[col.sucursal]),
      telefono: texto(fila[col.telefono]),
      estado: normalizarEncabezado(texto(fila[col.estado])) === "inactivo" ? "Inactivo" : "Activo",
      origen: { archivo: ctx.archivo, hoja: "Técnicos", fila: i + 1 },
    });
  }
  return tecnicos;
}

/* ------------------------------------------------------------------ */
/* Tarifario                                                           */
/* ------------------------------------------------------------------ */

function categoriaDesdeTexto(valor: string): string {
  const t = normalizarEncabezado(valor);
  if (t.includes("impresora")) return "Impresoras";
  if (t.includes("pc") || t.includes("computadora") || t.includes("escritorio")) return "PC / Escritorio";
  if (t.includes("laptop")) return "Laptops";
  if (t.includes("electronica") || t.includes("placa") || t.includes("soldadura") || t.includes("bga")) {
    return "Electrónica / Placa";
  }
  if (t.includes("repuesto")) return "Repuestos";
  if (t.includes("adicional") || t.includes("general") || t.includes("vario")) {
    return "Servicios adicionales";
  }
  return "Otros";
}

function precioMinMax(min: Celda, max: Celda, ref: Celda): {
  min: number | null;
  max: number | null;
  ref: number | null;
} {
  const nMin = numero(min);
  const nMax = numero(max);
  const nRef = numero(ref);
  return {
    min: nMin,
    max: nMax ?? nMin,
    ref: nRef ?? nMin ?? nMax,
  };
}

function parsearTarifario(filas: Fila[], ctx: ContextoParseo): TarifaItem[] {
  const items: TarifaItem[] = [];
  let categoria = "Otros";
  let subcategoria = "";

  for (let i = 0; i < filas.length; i += 1) {
    const fila = filas[i] ?? [];
    const celdaA = texto(fila[0]);
    const celdaB = texto(fila[1]);
    const celdaG = texto(fila[6]);

    const tieneNumero = numero(fila[0]) !== null;
    const tienePrecioIzq = numero(fila[2]) !== null || numero(fila[4]) !== null;
    const tienePrecioDer = numero(fila[7]) !== null || numero(fila[9]) !== null || numero(fila[10]) !== null;

    if (celdaA && !celdaB && !tieneNumero && !tienePrecioIzq) {
      if (/—|-/.test(celdaA) || /servicios|repuestos|hardware|software/i.test(celdaA)) {
        subcategoria = celdaA.replace(/^[^\wáéíóúñ]+/i, "").trim();
      } else {
        categoria = categoriaDesdeTexto(celdaA);
        subcategoria = "";
      }
      continue;
    }

    if (celdaB && (tieneNumero || tienePrecioIzq)) {
      const precios = precioMinMax(fila[2], fila[3], fila[4]);
      items.push({
        id: generarId(),
        categoria,
        subcategoria,
        nombre: celdaB,
        precioMin: precios.min,
        precioMax: precios.max,
        precioReferencial: precios.ref,
        precioCobrado: precios.ref,
        notas: texto(fila[5]),
        activo: true,
        origen: { archivo: ctx.archivo, hoja: "Tarifario", fila: i + 1 },
      });
      continue;
    }

    if (celdaG && tienePrecioDer) {
      const precios = precioMinMax(fila[7], fila[8], fila[9] ?? fila[10]);
      items.push({
        id: generarId(),
        categoria,
        subcategoria,
        nombre: celdaG,
        precioMin: precios.min,
        precioMax: precios.max,
        precioReferencial: precios.ref,
        precioCobrado: numero(fila[10]) ?? precios.ref,
        notas: texto(fila[11]),
        activo: true,
        origen: { archivo: ctx.archivo, hoja: "Tarifario", fila: i + 1 },
      });
    }
  }

  return items;
}

/* ------------------------------------------------------------------ */
/* Pedidos de componentes                                              */
/* ------------------------------------------------------------------ */

function parsearPedidos(filas: Fila[], ctx: ContextoParseo): PedidoComponente[] {
  const idx = detectarFilaEncabezado(filas, ["N° Pedido", "Pedido"]);
  if (idx < 0) return [];
  const headers = filas[idx].map(normalizarEncabezado);
  const col = {
    numero: buscarColumna(headers, "n pedido"),
    fecha: buscarColumna(headers, "fecha pedido"),
    tipo: buscarColumna(headers, "tipo destino"),
    destino: buscarColumna(headers, "cliente tecnico"),
    ticket: buscarColumna(headers, "ticket asociado"),
    componente: buscarColumna(headers, "componente"),
    especificacion: buscarColumna(headers, "especificacion detalle"),
    cantidad: buscarColumna(headers, "cantidad"),
    entrega: buscarColumna(headers, "fecha hora entrega", "fecha entrega"),
    costoMin: buscarColumna(headers, "costo minimo"),
    adelanto: buscarColumna(headers, "adelanto"),
    costoFinal: buscarColumna(headers, "costo final"),
    estado: buscarColumna(headers, "estado pedido"),
    observaciones: buscarColumna(headers, "observaciones"),
    proveedor: buscarColumna(headers, "proveedor"),
    fechaLlegada: buscarColumna(headers, "fecha llegada"),
  };

  const pedidos: PedidoComponente[] = [];
  for (let i = idx + 1; i < filas.length; i += 1) {
    const fila = filas[i];
    if (!fila) continue;
    const numeroPedido = texto(fila[col.numero]);
    const componente = texto(fila[col.componente]);
    const especificacion = texto(fila[col.especificacion]);
    if (!componente && !especificacion) continue;

    const estadoOriginal = texto(fila[col.estado]);
    const estado = normalizarEstadoPedido(estadoOriginal);
    const cantidad = numero(fila[col.cantidad]);

    pedidos.push({
      id: generarId(),
      numeroPedido: numeroPedido || `PED-S/T-${i + 1}`,
      componente: componente || especificacion,
      especificacion,
      cantidad: cantidad && cantidad > 0 ? cantidad : 1,
      proveedor: texto(fila[col.proveedor]),
      tipoDestino: texto(fila[col.tipo]),
      clienteTecnico: texto(fila[col.destino]),
      ticketAsociado: texto(fila[col.ticket]),
      fechaPedido: aISO(fila[col.fecha]) ?? null,
      fechaEstimadaLlegada: aISO(fila[col.entrega]) ?? null,
      fechaLlegada: aISO(fila[col.fechaLlegada]) ?? null,
      estado,
      estadoOriginal: estadoOriginal || "Pendiente",
      costoMin: numero(fila[col.costoMin]),
      adelanto: numero(fila[col.adelanto]),
      costoFinal: numero(fila[col.costoFinal]),
      observaciones: [texto(fila[col.observaciones])].filter(Boolean).join(" | "),
      origen: { archivo: ctx.archivo, hoja: "Pedidos Componentes", fila: i + 1 },
    });
  }
  return pedidos;
}

function normalizarEstadoPedido(valor: string): EstadoPedido {
  const t = normalizarEncabezado(valor);
  if (t.includes("entregado")) return "ENTREGADO_AL_CLIENTE";
  if (t.includes("cancel")) return "CANCELADO";
  if (t.includes("disponible") || t.includes("lleg")) return "RECIBIDO";
  if (t.includes("transito") || t.includes("camino")) return "EN_TRANSITO";
  if (t.includes("pedido")) return "PEDIDO";
  if (t.includes("cotiz")) return "COTIZADO";
  if (ESTADOS_PEDIDO.includes(t as EstadoPedido)) return t as EstadoPedido;
  return "PENDIENTE";
}

/* ------------------------------------------------------------------ */
/* Entrada principal                                                   */
/* ------------------------------------------------------------------ */

export function parsearExcel(
  archivo: string,
  datos: ArrayBuffer | Uint8Array,
  opciones: { lote: string; importadoEn: string },
): ResultadoParseo {
  const wb = XLSX.read(datos, { type: "array", cellDates: false });
  const ctx: ContextoParseo = {
    archivo,
    lote: opciones.lote,
    importadoEn: opciones.importadoEn,
    advertencias: [],
  };

  const ordenes: OrdenServicio[] = [];
  const tecnicos: Tecnico[] = [];
  const tarifas: TarifaItem[] = [];
  const pedidos: PedidoComponente[] = [];
  const hojasNoReconocidas: string[] = [];

  for (const nombre of wb.SheetNames) {
    const hoja = wb.Sheets[nombre];
    if (!hoja) continue;
    const filas = XLSX.utils.sheet_to_json<Fila>(hoja, {
      header: 1,
      raw: true,
      defval: null,
      blankrows: false,
    });
    const normalizado = normalizarEncabezado(nombre);

    if (normalizado.includes("dashboard") || normalizado.includes("resumen")) {
      continue;
    }

    if (normalizado.includes("registro")) {
      ordenes.push(...parsearHojaRegistro(filas, nombre, ctx));
      continue;
    }

    if (normalizado.includes("ordenes")) {
      ordenes.push(...parsearOrdenesReporte(filas, nombre, ctx));
      continue;
    }

    if (normalizado.includes("tecnicos")) {
      tecnicos.push(...parsearTecnicos(filas, ctx));
      continue;
    }

    if (normalizado.includes("tarifario")) {
      tarifas.push(...parsearTarifario(filas, ctx));
      continue;
    }

    if (normalizado.includes("pedidos") || normalizado.includes("componentes")) {
      pedidos.push(...parsearPedidos(filas, ctx));
      continue;
    }

    hojasNoReconocidas.push(nombre);
  }

  // Duplicados de N° de servicio en todo el archivo (las hojas reinician numeración).
  const porNumero = new Map<string, OrdenServicio[]>();
  for (const orden of ordenes) {
    const numero = orden.numeroServicio.trim();
    if (!numero || numero.startsWith("S/T")) continue;
    const clave = numero.toLowerCase();
    const grupo = porNumero.get(clave) ?? [];
    grupo.push(orden);
    porNumero.set(clave, grupo);
  }
  for (const grupo of porNumero.values()) {
    if (grupo.length < 2) continue;
    for (const orden of grupo) {
      const motivo = `N° de servicio repetido en el archivo (${grupo.length} registros)`;
      if (!orden.motivosRevision.includes(motivo)) orden.motivosRevision.push(motivo);
      orden.requiereRevision = true;
    }
  }

  // Advertencias de filas que requieren revisión (resumen acotado).
  const conRevision = ordenes.filter((orden) => orden.requiereRevision);
  for (const orden of conRevision.slice(0, 200)) {
    advertir(
      ctx,
      orden.origen?.sourceSheet ?? "",
      orden.origen?.sourceRow ?? 0,
      `Ticket ${orden.numeroServicio}: ${orden.motivosRevision.join("; ")}`,
    );
  }

  return {
    archivo,
    tamanoBytes: datos.byteLength,
    hojas: wb.SheetNames,
    ordenes,
    tecnicos,
    tarifas,
    pedidos,
    advertencias: ctx.advertencias,
    resumen: {
      ordenes: ordenes.length,
      ordenesConRevision: conRevision.length,
      tecnicos: tecnicos.length,
      tarifas: tarifas.length,
      pedidos: pedidos.length,
      hojasNoReconocidas,
    },
  };
}


