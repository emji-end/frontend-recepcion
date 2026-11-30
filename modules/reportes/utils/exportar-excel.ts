import type { Cliente } from "@/core/domain/cliente";
import type { TipoEquipo } from "@/core/domain/equipo";
import { ESTADOS_ORDEN, META_ESTADO } from "@/core/domain/estados";
import {
  calcularSaldo,
  calcularTotalesCotizacion,
  checklistCompleto,
  desglosarItem,
  etiquetaEquipoDe,
  ETIQUETA_EVENTO,
  ETIQUETA_ITEM,
  type EventoOrden,
  type OrdenServicio,
} from "@/core/domain/orden";
import type { PedidoComponente } from "@/core/domain/pedido";
import type { TarifaItem } from "@/core/domain/tarifario";
import type { Tecnico } from "@/core/domain/tecnico";
import { estadoActualDe, formatearFechaHora } from "@/core/utils/tiempos";
import { construirClientes } from "@/modules/clientes/utils/construir-clientes";

/**
 * Exportación completa del sistema a .xlsx para oficina.
 * Se carga `xlsx` de forma diferida para no inflar el bundle inicial.
 */

function fechaArchivo(fecha: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${pad(fecha.getMonth() + 1)}-${pad(fecha.getDate())}`;
}

interface FilaOrden {
  "N° Servicio": string;
  Sucursal: string;
  Cliente: string;
  Celular: string;
  "Tipo de equipo": string;
  Marca: string;
  Modelo: string;
  "N° Serie": string;
  "Detalle del equipo": string;
  RAM: string;
  Procesador: string;
  Almacenamiento: string;
  "Tipo de impresora": string;
  "Estado cabezal/tóner": string;
  "Accesorios": string;
  "Observaciones del equipo": string;
  "Problema reportado": string;
  Diagnóstico: string;
  Técnicos: string;
  "Nivel dificultad": string;
  Estado: string;
  "Estado original": string;
  "Fecha recepción": string;
  "Entrega estimada": string;
  "Entrega real": string;
  "Ítems cotizados": string;
  "Total aprobado (Bs)": number;
  "Mano de obra (Bs)": number;
  "Insumos y repuestos (Bs)": number;
  "Ventas adicionales (Bs)": number;
  "Costo servicio": number;
  "Costo repuestos": number;
  Anticipo: number;
  Cobrado: number;
  Saldo: number;
  "QA completo": string;
  "Requiere revisión": string;
  "Motivos revisión": string;
  "Editado recientemente": string;
  "Actualizado en": string;
  "Actualizado por": string;
  "Ediciones registradas": number;
  "Notas de seguimiento": string;
  "Origen (archivo/hoja/fila)": string;
}

export function construirFilas(ordenes: readonly OrdenServicio[]): FilaOrden[] {
  return ordenes.map((orden) => {
    const totales = calcularTotalesCotizacion(orden.items);
    const items = orden.items
      .map((item) => {
        const desglose = desglosarItem(item);
        const manoObra =
          desglose.manoObraBs > 0
            ? ` [MO ${desglose.manoObraBs.toFixed(2)} / insumo ${desglose.insumoBs.toFixed(2)}]`
            : "";
        const extra = item.ventaAdicional ? " [venta adicional]" : "";
        return `${ETIQUETA_ITEM[item.tipo]}: ${item.descripcion} (${item.aprobado ? "aprobado" : "pendiente"})${manoObra}${extra}`;
      })
      .join(" | ");

    return {
      "N° Servicio": orden.numeroServicio,
      Sucursal: orden.sucursal,
      Cliente: orden.clienteNombre,
      Celular: orden.clienteCelular,
      "Tipo de equipo": etiquetaEquipoDe(orden),
      Marca: orden.marca,
      Modelo: orden.modelo,
      "N° Serie": orden.numeroSerie,
      "Detalle del equipo": orden.equipoDetalle,
      RAM: orden.ram,
      Procesador: orden.procesador,
      Almacenamiento: orden.almacenamiento,
      "Tipo de impresora": orden.tipoImpresora,
      "Estado cabezal/tóner": orden.estadoConsumible,
      Accesorios: orden.accesorios,
      "Observaciones del equipo": orden.observacionesEquipo,
      "Problema reportado": orden.reporteProblema,
      Diagnóstico: orden.diagnosticoObservaciones,
      Técnicos: orden.tecnicos.join(", ") || "Sin asignar",
      "Nivel dificultad": orden.nivelDificultad,
      Estado: META_ESTADO[estadoActualDe(orden)].etiqueta,
      "Estado original": orden.estadoOriginal,
      "Fecha recepción": formatearFechaHora(orden.fechaRecepcion),
      "Entrega estimada": formatearFechaHora(orden.fechaEntregaEstimada),
      "Entrega real": formatearFechaHora(orden.fechaEntregaReal),
      "Ítems cotizados": items,
      "Total aprobado (Bs)": orden.totalBs,
      "Mano de obra (Bs)": totales.manoObraAprobada,
      "Insumos y repuestos (Bs)": totales.insumosAprobados,
      "Ventas adicionales (Bs)": totales.ventasAdicionales,
      "Costo servicio": orden.costoServicio,
      "Costo repuestos": orden.costoProducto,
      Anticipo: orden.anticipo,
      Cobrado: orden.totalCobrado,
      Saldo: calcularSaldo(orden),
      "QA completo": checklistCompleto(orden.checklistQa) ? "Sí" : "No",
      "Requiere revisión": orden.requiereRevision ? "Sí" : "No",
      "Motivos revisión": orden.motivosRevision.join(" | "),
      "Editado recientemente": orden.actualizadoEn ? "Sí" : "No",
      "Actualizado en": formatearFechaHora(orden.actualizadoEn),
      "Actualizado por": orden.actualizadoPor ?? "",
      "Ediciones registradas": orden.eventos.filter((evento) => evento.tipo === "EDICION").length,
      "Notas de seguimiento": orden.notasSeguimiento.map((nota) => nota.texto).join(" | "),
      "Origen (archivo/hoja/fila)": orden.origen
        ? `${orden.origen.sourceFile} / ${orden.origen.sourceSheet} / ${orden.origen.sourceRow}`
        : "Manual",
    };
  });
}

export function construirResumen(ordenes: readonly OrdenServicio[]) {
  const filas = ESTADOS_ORDEN.map((estado) => {
    const delEstado = ordenes.filter((orden) => estadoActualDe(orden) === estado);
    return {
      Estado: META_ESTADO[estado].etiqueta,
      Órdenes: delEstado.length,
      "Total aprobado (Bs)": delEstado.reduce((total, orden) => total + orden.totalBs, 0),
      "Mano de obra (Bs)": delEstado.reduce(
        (total, orden) => total + calcularTotalesCotizacion(orden.items).manoObraAprobada,
        0,
      ),
    };
  });

  filas.push({
    Estado: "TOTAL",
    Órdenes: ordenes.length,
    "Total aprobado (Bs)": ordenes.reduce((total, orden) => total + orden.totalBs, 0),
    "Mano de obra (Bs)": ordenes.reduce(
      (total, orden) => total + calcularTotalesCotizacion(orden.items).manoObraAprobada,
      0,
    ),
  });

  return filas;
}

interface DatosReporte {
  ordenes: OrdenServicio[];
  tecnicos: Tecnico[];
  tarifas: TarifaItem[];
  pedidos: PedidoComponente[];
  clientes?: Cliente[];
  equipos?: TipoEquipo[];
}

function filasClientes(ordenes: OrdenServicio[], clientes: readonly Cliente[]) {
  return construirClientes(clientes, ordenes).map((cliente) => ({
    Cliente: cliente.nombre,
    Celular: cliente.celular,
    "Celular normalizado": cliente.celularNormalizado,
    "Ficha registrada": cliente.registrado ? "Sí" : "No (derivado)",
    "Total órdenes": cliente.totalOrdenes,
    Activas: cliente.activas,
    Entregadas: cliente.entregadas,
    "Total aprobado (Bs)": cliente.totalAprobado,
    "Total cobrado (Bs)": cliente.totalCobrado,
    "Saldo (Bs)": cliente.saldo,
    Equipos: cliente.equipos.join(" | "),
    Notas: cliente.notas,
    "Cliente desde": formatearFechaHora(cliente.creadoEn),
    "Primera visita": formatearFechaHora(cliente.primeraVisita),
    "Última visita": formatearFechaHora(cliente.ultimaVisita),
  }));
}

function filasTecnicos(tecnicos: Tecnico[], ordenes: OrdenServicio[]) {
  return tecnicos.map((tecnico) => {
    const nombre = tecnico.nombre.toLowerCase();
    const asignadas = ordenes.filter((orden) =>
      orden.tecnicos.some((asignado) => asignado.toLowerCase() === nombre),
    );
    return {
      Técnico: tecnico.nombre,
      Nivel: tecnico.nivel,
      Especialidad: tecnico.especialidad,
      Sucursal: tecnico.sucursal,
      Estado: tecnico.estado,
      Asignados: asignadas.length,
      Entregados: asignadas.filter((orden) => estadoActualDe(orden) === "ENTREGADO").length,
      "Total aprobado (Bs)": asignadas.reduce((total, orden) => total + orden.totalBs, 0),
      "Requiere revisión": tecnico.requiereRevision ? "Sí" : "No",
    };
  });
}

function filasPedidos(pedidos: PedidoComponente[]) {
  return pedidos.map((pedido) => ({
    "N° Pedido": pedido.numeroPedido,
    Componente: pedido.componente,
    Especificación: pedido.especificacion,
    Cantidad: pedido.cantidad,
    Proveedor: pedido.proveedor,
    "Ticket asociado": pedido.ticketAsociado,
    "Tipo destino": pedido.tipoDestino,
    "Cliente/Técnico": pedido.clienteTecnico,
    "Fecha pedido": formatearFechaHora(pedido.fechaPedido ?? undefined),
    "Llegada estimada": formatearFechaHora(pedido.fechaEstimadaLlegada ?? undefined),
    "Fecha llegada": formatearFechaHora(pedido.fechaLlegada ?? undefined),
    Estado: pedido.estado,
    "Estado original": pedido.estadoOriginal,
    "Costo mínimo (Bs)": pedido.costoMin ?? 0,
    "Costo final (Bs)": pedido.costoFinal ?? 0,
    Observaciones: pedido.observaciones,
  }));
}

function filasTarifario(tarifas: TarifaItem[]) {
  return tarifas.map((item) => ({
    Categoría: item.categoria,
    Subcategoría: item.subcategoria,
    Ítem: item.nombre,
    "Precio mínimo (Bs)": item.precioMin ?? 0,
    "Precio máximo (Bs)": item.precioMax ?? 0,
    "Precio referencial (Bs)": item.precioReferencial ?? 0,
    "Precio cobrado (Bs)": item.precioCobrado ?? 0,
    Notas: item.notas,
    Activo: item.activo ? "Sí" : "No",
  }));
}

function filasEquipos(equipos: readonly TipoEquipo[]) {
  return equipos.map((equipo) => ({
    Tipo: equipo.etiqueta,
    Id: equipo.id,
    Categoría: equipo.categoria,
    "Es base": equipo.esBase ? "Sí" : "No",
  }));
}

function filasHistorial(ordenes: readonly OrdenServicio[]) {
  return ordenes.flatMap((orden) =>
    orden.eventos.map((evento: EventoOrden) => ({
      "N° Servicio": orden.numeroServicio,
      Cliente: orden.clienteNombre,
      Tipo: ETIQUETA_EVENTO[evento.tipo],
      Fecha: formatearFechaHora(evento.fecha),
      Estado: evento.estado ? META_ESTADO[evento.estado].etiqueta : "",
      Descripción: evento.descripcion,
      Detalle: evento.detalle ?? "",
      Usuario: evento.usuarioId,
    })),
  );
}

export async function exportarReporteCompleto(datos: DatosReporte): Promise<void> {
  if (typeof window === "undefined") return;
  if (datos.ordenes.length === 0) {
    throw new Error("No hay órdenes para exportar.");
  }

  const XLSX = await import("xlsx");

  const hojaOrdenes = XLSX.utils.json_to_sheet(construirFilas(datos.ordenes));
  hojaOrdenes["!cols"] = [
    { wch: 12 }, { wch: 12 }, { wch: 26 }, { wch: 14 }, { wch: 16 },
    { wch: 14 }, { wch: 18 }, { wch: 14 }, { wch: 28 }, { wch: 10 },
    { wch: 22 }, { wch: 16 }, { wch: 20 }, { wch: 20 }, { wch: 20 },
    { wch: 32 }, { wch: 40 }, { wch: 40 }, { wch: 18 }, { wch: 12 },
    { wch: 20 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 },
    { wch: 46 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
    { wch: 14 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
    { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 16 },
    { wch: 12 }, { wch: 40 }, { wch: 34 },
  ];

  const hojaResumen = XLSX.utils.json_to_sheet(construirResumen(datos.ordenes));
  hojaResumen["!cols"] = [{ wch: 26 }, { wch: 12 }, { wch: 22 }, { wch: 18 }];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hojaOrdenes, "Órdenes");
  XLSX.utils.book_append_sheet(libro, hojaResumen, "Resumen");
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasClientes(datos.ordenes, datos.clientes ?? [])),
    "Clientes",
  );
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasTecnicos(datos.tecnicos, datos.ordenes)),
    "Técnicos",
  );
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasPedidos(datos.pedidos)),
    "Pedidos",
  );
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasTarifario(datos.tarifas)),
    "Tarifario",
  );
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasEquipos(datos.equipos ?? [])),
    "Tipos de equipo",
  );
  XLSX.utils.book_append_sheet(
    libro,
    XLSX.utils.json_to_sheet(filasHistorial(datos.ordenes)),
    "Historial",
  );

  XLSX.writeFile(libro, `Reporte_COMPMASTER_${fechaArchivo(new Date())}.xlsx`);
}

export async function exportarOrdenesExcel(ordenes: readonly OrdenServicio[]): Promise<void> {
  await exportarReporteCompleto({
    ordenes: [...ordenes],
    tecnicos: [],
    tarifas: [],
    pedidos: [],
  });
}

export function nombreReporte(fecha: Date = new Date()): string {
  return `Reporte_COMPMASTER_${fechaArchivo(fecha)}.xlsx`;
}
