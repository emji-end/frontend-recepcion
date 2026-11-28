import {
  ETIQUETA_PEDIDO,
  type EstadoPedido,
  type PedidoComponente,
} from "../domain/pedido";
import { escribirJson, leerJson, nuevoId } from "./almacen";

const CLAVE = "compmaster_pedidos_v1";

function normalizarEstado(valor: unknown, original: string): EstadoPedido {
  if (valor === "PENDIENTE" || valor === "COTIZADO" || valor === "PEDIDO") return valor;
  if (valor === "EN_TRANSITO" || valor === "RECIBIDO") return valor;
  if (valor === "ENTREGADO_AL_CLIENTE" || valor === "CANCELADO") return valor;

  const texto = original.toLowerCase();
  if (texto.includes("entregado")) return "ENTREGADO_AL_CLIENTE";
  if (texto.includes("cancel")) return "CANCELADO";
  if (texto.includes("disponible") || texto.includes("lleg")) return "RECIBIDO";
  if (texto.includes("pendiente")) return "PENDIENTE";
  return "PENDIENTE";
}

function numero(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

function normalizarPedido(crudo: unknown): PedidoComponente | null {
  if (!crudo || typeof crudo !== "object") return null;
  const p = crudo as Record<string, unknown>;
  const componente = typeof p.componente === "string" ? p.componente.trim() : "";
  const especificacion = typeof p.especificacion === "string" ? p.especificacion.trim() : "";
  if (!componente && !especificacion) return null;

  const estadoOriginal = typeof p.estadoOriginal === "string" ? p.estadoOriginal : "";

  return {
    id: typeof p.id === "string" ? p.id : nuevoId("ped"),
    numeroPedido: typeof p.numeroPedido === "string" ? p.numeroPedido : "",
    componente,
    especificacion,
    cantidad: typeof p.cantidad === "number" && p.cantidad > 0 ? p.cantidad : 1,
    proveedor: typeof p.proveedor === "string" ? p.proveedor : "",
    tipoDestino: typeof p.tipoDestino === "string" ? p.tipoDestino : "",
    clienteTecnico: typeof p.clienteTecnico === "string" ? p.clienteTecnico : "",
    ticketAsociado: typeof p.ticketAsociado === "string" ? p.ticketAsociado : "",
    fechaPedido: typeof p.fechaPedido === "string" ? p.fechaPedido : null,
    fechaEstimadaLlegada:
      typeof p.fechaEstimadaLlegada === "string" ? p.fechaEstimadaLlegada : null,
    fechaLlegada: typeof p.fechaLlegada === "string" ? p.fechaLlegada : null,
    estado: normalizarEstado(p.estado, estadoOriginal),
    estadoOriginal: estadoOriginal || ETIQUETA_PEDIDO[normalizarEstado(p.estado, estadoOriginal)],
    costoMin: numero(p.costoMin),
    adelanto: numero(p.adelanto),
    costoFinal: numero(p.costoFinal),
    observaciones: typeof p.observaciones === "string" ? p.observaciones : "",
    origen:
      p.origen && typeof p.origen === "object"
        ? (p.origen as PedidoComponente["origen"])
        : undefined,
  };
}

export class LocalPedidoRepository {
  async getAll(): Promise<PedidoComponente[]> {
    const crudos = leerJson<unknown[]>(CLAVE) ?? [];
    return crudos.flatMap((crudo) => {
      const pedido = normalizarPedido(crudo);
      return pedido ? [pedido] : [];
    });
  }

  async saveMany(pedidos: PedidoComponente[]): Promise<{ creados: number; actualizados: number }> {
    const actuales = await this.getAll();
    let creados = 0;
    let actualizados = 0;

    for (const pedido of pedidos) {
      const normalizado = normalizarPedido(pedido);
      if (!normalizado) continue;
      const indice = actuales.findIndex(
        (actual) =>
          actual.id === normalizado.id ||
          (normalizado.numeroPedido !== "" &&
            actual.numeroPedido === normalizado.numeroPedido),
      );
      if (indice >= 0) {
        actuales[indice] = { ...normalizado, id: actuales[indice].id };
        actualizados += 1;
      } else {
        actuales.push(normalizado);
        creados += 1;
      }
    }

    escribirJson(CLAVE, actuales);
    return { creados, actualizados };
  }

  async actualizarEstado(id: string, estado: EstadoPedido): Promise<PedidoComponente | null> {
    const actuales = await this.getAll();
    const indice = actuales.findIndex((pedido) => pedido.id === id);
    if (indice < 0) return null;
    actuales[indice] = { ...actuales[indice], estado };
    escribirJson(CLAVE, actuales);
    return actuales[indice];
  }
}

export const pedidoRepository = new LocalPedidoRepository();
