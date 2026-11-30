import { META_ESTADO } from "../domain/estados";
import {
  calcularPendienteBs,
  calcularTotalesCotizacion,
  calcularTotalBs,
  desglosarItem,
  etiquetaEquipoDe,
  ETIQUETA_ITEM,
  formatearBs,
  type OrdenServicio,
} from "../domain/orden";
import { estadoActualDe, formatearFechaHora } from "./tiempos";

/**
 * Generación de enlaces y mensajes de WhatsApp para avisar al cliente.
 * No conoce React: devuelve URLs listas para abrir en una pestaña nueva.
 */

const PREFIJO_BOLIVIA = "591";

/**
 * Normaliza un celular boliviano a formato internacional sin signos:
 * "71234567" | "071234567" | "+591 71234567" => "59171234567".
 */
export function normalizarCelularBolivia(celular: string): string {
  const digitos = celular.replace(/\D/g, "");
  if (!digitos) return "";

  if (digitos.startsWith(PREFIJO_BOLIVIA) && digitos.length > 8) return digitos;

  const sinCero = digitos.replace(/^0+/, "");
  return `${PREFIJO_BOLIVIA}${sinCero}`;
}

export function generarEnlaceWhatsapp(celular: string, mensaje: string): string {
  const numero = normalizarCelularBolivia(celular);
  const texto = encodeURIComponent(mensaje);
  return `https://wa.me/${numero}?text=${texto}`;
}

function firma(): string {
  return "¡Gracias por su preferencia!\n*COMPMASTER · Servicio Técnico*";
}

function encabezado(): string {
  return "*COMPMASTER · Servicio Técnico*";
}

function detalleEquipo(orden: OrdenServicio): string {
  const tipo = etiquetaEquipoDe(orden);
  return orden.equipoDetalle ? `${tipo} — ${orden.equipoDetalle}` : tipo;
}

export function mensajeRecepcion(orden: OrdenServicio): string {
  const lineas = [
    encabezado(),
    "",
    `Hola ${orden.clienteNombre}, recibimos su equipo en nuestro taller.`,
    "",
    `📋 Orden N° *${orden.numeroServicio}*`,
    `🖥️ Equipo: ${detalleEquipo(orden)}`,
    `📅 Ingreso: ${formatearFechaHora(orden.fechaRecepcion)}`,
  ];
  if (orden.fechaEntregaEstimada) {
    lineas.push(`⏰ Entrega estimada: ${formatearFechaHora(orden.fechaEntregaEstimada)}`);
  }
  lineas.push("", "Le avisaremos apenas tengamos el diagnóstico y la cotización.", "", firma());
  return lineas.join("\n");
}

export function mensajeEstadoOrden(orden: OrdenServicio): string {
  const estado = estadoActualDe(orden);
  const lineas = [
    encabezado(),
    "",
    `Hola ${orden.clienteNombre}, le informamos el avance de su equipo.`,
    "",
    `📋 Orden N° *${orden.numeroServicio}*`,
    `🖥️ Equipo: ${detalleEquipo(orden)}`,
    `🔧 Estado: *${META_ESTADO[estado].etiqueta}*`,
  ];

  if (orden.diagnosticoObservaciones.trim()) {
    lineas.push(`🩺 Diagnóstico: ${orden.diagnosticoObservaciones.trim()}`);
  }

  const total = calcularTotalBs(orden.items) || orden.totalBs;
  if (total > 0) {
    lineas.push(`💰 Total aprobado: *${formatearBs(total)}*`);
  }

  lineas.push("", "Cualquier consulta, responda este mensaje.", "", firma());
  return lineas.join("\n");
}

export function mensajeCotizacion(orden: OrdenServicio): string {
  const total = calcularTotalBs(orden.items);
  const pendiente = calcularPendienteBs(orden.items);
  const totales = calcularTotalesCotizacion(orden.items);
  const lineas = [
    encabezado(),
    "",
    `Hola ${orden.clienteNombre}, ya tenemos el diagnóstico de su equipo.`,
    "",
    `📋 Orden N° *${orden.numeroServicio}*`,
    `🖥️ Equipo: ${detalleEquipo(orden)}`,
  ];

  if (orden.diagnosticoObservaciones.trim()) {
    lineas.push(`🩺 Diagnóstico: ${orden.diagnosticoObservaciones.trim()}`);
  }

  if (orden.items.length > 0) {
    lineas.push("", "🧾 *Detalle de la cotización:*");
    for (const item of orden.items) {
      const marca = item.aprobado ? "✅" : "•";
      const desglose = desglosarItem(item);
      const detalleManoObra =
        desglose.manoObraBs > 0
          ? ` (mano de obra ${formatearBs(desglose.manoObraBs)} + insumo ${formatearBs(
              desglose.insumoBs,
            )})`
          : "";
      lineas.push(
        `${marca} ${ETIQUETA_ITEM[item.tipo]}: ${item.descripcion} — ${formatearBs(
          item.precioBs,
        )}${detalleManoObra}`,
      );
    }
  }

  lineas.push("", `💰 *Total aprobado: ${formatearBs(total)}*`);
  if (totales.manoObraAprobada > 0) {
    lineas.push(
      `🔧 Mano de obra: ${formatearBs(totales.manoObraAprobada)} · Insumos: ${formatearBs(
        totales.insumosAprobados,
      )}`,
    );
  }
  if (totales.ventasAdicionales > 0) {
    lineas.push(`🛒 Ventas adicionales incluidas: ${formatearBs(totales.ventasAdicionales)}`);
  }
  if (pendiente > 0) {
    lineas.push(`⏳ Por aprobar: ${formatearBs(pendiente)}`);
  }

  lineas.push("", "Para continuar con la reparación necesitamos su aprobación.", "", firma());

  return lineas.join("\n");
}

export function mensajeListoParaEntrega(orden: OrdenServicio): string {
  const lineas = [
    encabezado(),
    "",
    `Hola ${orden.clienteNombre}, su equipo ya está *listo para entrega*.`,
    "",
    `📋 Orden N° *${orden.numeroServicio}*`,
    `🖥️ Equipo: ${detalleEquipo(orden)}`,
  ];

  const total = calcularTotalBs(orden.items);
  if (total > 0) {
    lineas.push(`💰 Total a pagar: *${formatearBs(total)}*`);
  }

  lineas.push(
    "",
    "📍 Puede recogerlo en nuestra sucursal presentando este mensaje.",
    "🕒 Horario de atención: lunes a sábado.",
    "",
    firma(),
  );
  return lineas.join("\n");
}

export { formatearBs };
