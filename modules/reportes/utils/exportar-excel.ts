import { ESTADOS_ORDEN, META_ESTADO } from "@/core/domain/estados";
import {
  calcularTotalBs,
  checklistCompleto,
  ETIQUETA_EQUIPO,
  ETIQUETA_ITEM,
  type OrdenServicio,
} from "@/core/domain/orden";
import { estadoActualDe, formatearFechaHora } from "@/core/utils/tiempos";

/**
 * Exporta todas las órdenes a un .xlsx para el reporte diario de oficina.
 * Se apoya en la librería `xlsx` (SheetJS) y se carga de forma diferida para
 * no inflar el bundle inicial del tablero.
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
  Equipo: string;
  "Detalle del equipo": string;
  "Problema reportado": string;
  Diagnóstico: string;
  Técnico: string;
  Estado: string;
  "Fecha recepción": string;
  "Entrega estimada": string;
  "Entrega real": string;
  "Ítems cotizados": string;
  "Total aprobado (Bs)": number;
  "QA completo": string;
  "Notas de seguimiento": string;
}

export function construirFilas(ordenes: readonly OrdenServicio[]): FilaOrden[] {
  return ordenes.map((orden) => {
    const items = orden.items
      .map(
        (item) =>
          `${ETIQUETA_ITEM[item.tipo]}: ${item.descripcion} (${item.aprobado ? "aprobado" : "pendiente"})`,
      )
      .join(" | ");

    return {
      "N° Servicio": orden.numeroServicio,
      Sucursal: orden.sucursal,
      Cliente: orden.clienteNombre,
      Celular: orden.clienteCelular,
      Equipo: ETIQUETA_EQUIPO[orden.equipoTipo],
      "Detalle del equipo": orden.equipoDetalle,
      "Problema reportado": orden.reporteProblema,
      Diagnóstico: orden.diagnosticoObservaciones,
      Técnico: orden.tecnicoAsignado || "Sin asignar",
      Estado: META_ESTADO[estadoActualDe(orden)].etiqueta,
      "Fecha recepción": formatearFechaHora(orden.fechaRecepcion),
      "Entrega estimada": formatearFechaHora(orden.fechaEntregaEstimada),
      "Entrega real": formatearFechaHora(orden.fechaEntregaReal),
      "Ítems cotizados": items,
      "Total aprobado (Bs)": calcularTotalBs(orden.items),
      "QA completo": checklistCompleto(orden.checklistQa) ? "Sí" : "No",
      "Notas de seguimiento": orden.notasSeguimiento.map((nota) => nota.texto).join(" | "),
    };
  });
}

export function construirResumen(ordenes: readonly OrdenServicio[]) {
  const filas = ESTADOS_ORDEN.map((estado) => {
    const delEstado = ordenes.filter((orden) => estadoActualDe(orden) === estado);
    return {
      Estado: META_ESTADO[estado].etiqueta,
      Órdenes: delEstado.length,
      "Total aprobado (Bs)": delEstado.reduce(
        (total, orden) => total + calcularTotalBs(orden.items),
        0,
      ),
    };
  });

  const totalGeneral = ordenes.reduce((total, orden) => total + calcularTotalBs(orden.items), 0);
  filas.push({
    Estado: "TOTAL",
    Órdenes: ordenes.length,
    "Total aprobado (Bs)": totalGeneral,
  });

  return filas;
}

export async function exportarOrdenesExcel(ordenes: readonly OrdenServicio[]): Promise<void> {
  if (typeof window === "undefined") return;
  if (ordenes.length === 0) {
    throw new Error("No hay órdenes para exportar.");
  }

  const XLSX = await import("xlsx");

  const hojaOrdenes = XLSX.utils.json_to_sheet(construirFilas(ordenes));
  hojaOrdenes["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 26 },
    { wch: 14 },
    { wch: 16 },
    { wch: 28 },
    { wch: 40 },
    { wch: 40 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 48 },
    { wch: 18 },
    { wch: 12 },
    { wch: 40 },
  ];

  const hojaResumen = XLSX.utils.json_to_sheet(construirResumen(ordenes));
  hojaResumen["!cols"] = [{ wch: 26 }, { wch: 10 }, { wch: 22 }];

  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hojaOrdenes, "Órdenes");
  XLSX.utils.book_append_sheet(libro, hojaResumen, "Resumen");

  XLSX.writeFile(libro, `Reporte_COMPMASTER_${fechaArchivo(new Date())}.xlsx`);
}

/** Nombre que tendrá el archivo descargado (útil para mostrar en la UI). */
export function nombreReporte(fecha: Date = new Date()): string {
  return `Reporte_COMPMASTER_${fechaArchivo(fecha)}.xlsx`;
}
