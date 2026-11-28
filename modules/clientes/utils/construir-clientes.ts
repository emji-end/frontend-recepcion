import { calcularSaldo, formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { estadoActualDe, esOrdenActiva } from "@/core/utils/tiempos";

export interface ClienteResumen {
  id: string;
  nombre: string;
  celular: string;
  celularNormalizado: string;
  ordenes: OrdenServicio[];
  equipos: string[];
  totalOrdenes: number;
  activas: number;
  entregadas: number;
  totalAprobado: number;
  totalCobrado: number;
  saldo: number;
  primeraVisita: string;
  ultimaVisita: string;
}

/**
 * Los clientes se derivan de las órdenes (una sola fuente de verdad).
 * Se agrupa por `clienteId`; nunca se fusiona solo por nombre parecido.
 */
export function construirClientes(ordenes: readonly OrdenServicio[]): ClienteResumen[] {
  const mapa = new Map<string, ClienteResumen>();

  for (const orden of ordenes) {
    const id = orden.clienteId || `cli-${orden.id}`;
    const actual = mapa.get(id);
    const equipo = [orden.marca, orden.modelo].filter(Boolean).join(" ") || orden.equipoDetalle;

    if (!actual) {
      mapa.set(id, {
        id,
        nombre: orden.clienteNombre || "Sin nombre",
        celular: orden.clienteCelular || orden.clienteCelularOriginal || "",
        celularNormalizado: orden.clienteCelularNormalizado,
        ordenes: [orden],
        equipos: equipo ? [equipo] : [],
        totalOrdenes: 1,
        activas: esOrdenActiva(orden) ? 1 : 0,
        entregadas: estadoActualDe(orden) === "ENTREGADO" ? 1 : 0,
        totalAprobado: orden.totalBs,
        totalCobrado: orden.totalCobrado,
        saldo: Math.max(0, calcularSaldo(orden)),
        primeraVisita: orden.fechaRecepcion,
        ultimaVisita: orden.fechaRecepcion,
      });
      continue;
    }

    actual.ordenes.push(orden);
    if (equipo && !actual.equipos.includes(equipo)) actual.equipos.push(equipo);
    actual.totalOrdenes += 1;
    if (esOrdenActiva(orden)) actual.activas += 1;
    if (estadoActualDe(orden) === "ENTREGADO") actual.entregadas += 1;
    actual.totalAprobado += orden.totalBs;
    actual.totalCobrado += orden.totalCobrado;
    actual.saldo += Math.max(0, calcularSaldo(orden));
    if (orden.fechaRecepcion < actual.primeraVisita) actual.primeraVisita = orden.fechaRecepcion;
    if (orden.fechaRecepcion > actual.ultimaVisita) actual.ultimaVisita = orden.fechaRecepcion;
  }

  return [...mapa.values()]
    .map((cliente) => ({
      ...cliente,
      ordenes: [...cliente.ordenes].sort((a, b) =>
        b.fechaRecepcion.localeCompare(a.fechaRecepcion),
      ),
    }))
    .sort((a, b) => b.totalOrdenes - a.totalOrdenes || a.nombre.localeCompare(b.nombre));
}

export function buscarCliente(
  clientes: readonly ClienteResumen[],
  id: string,
): ClienteResumen | null {
  return clientes.find((cliente) => cliente.id === id) ?? null;
}

export function resumenFinancieroCliente(cliente: ClienteResumen): string {
  return `${cliente.totalOrdenes} órdenes · ${formatearBs(cliente.totalAprobado)} aprobados`;
}
