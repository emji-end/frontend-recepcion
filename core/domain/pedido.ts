/** Pedidos de componentes / repuestos a proveedores. */

export const ESTADOS_PEDIDO = [
  "PENDIENTE",
  "COTIZADO",
  "PEDIDO",
  "EN_TRANSITO",
  "RECIBIDO",
  "ENTREGADO_AL_CLIENTE",
  "CANCELADO",
] as const;

export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];

export const ETIQUETA_PEDIDO: Record<EstadoPedido, string> = {
  PENDIENTE: "Pendiente",
  COTIZADO: "Cotizado",
  PEDIDO: "Pedido",
  EN_TRANSITO: "En tránsito",
  RECIBIDO: "Recibido",
  ENTREGADO_AL_CLIENTE: "Entregado al cliente",
  CANCELADO: "Cancelado",
};

export interface PedidoComponente {
  id: string;
  numeroPedido: string;
  componente: string;
  especificacion: string;
  cantidad: number;
  proveedor: string;
  tipoDestino: string;
  clienteTecnico: string;
  ticketAsociado: string;
  fechaPedido: string | null;
  fechaEstimadaLlegada: string | null;
  fechaLlegada: string | null;
  estado: EstadoPedido;
  estadoOriginal: string;
  costoMin: number | null;
  adelanto: number | null;
  costoFinal: number | null;
  observaciones: string;
  origen?: {
    archivo: string;
    hoja: string;
    fila: number;
  };
}
