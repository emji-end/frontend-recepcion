import type { Cliente } from "@/core/domain/cliente";
import {
  calcularSaldo,
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import { estadoActualDe, esOrdenActiva } from "@/core/utils/tiempos";

export interface ClienteResumen {
  id: string;
  nombre: string;
  celular: string;
  celularNormalizado: string;
  notas: string;
  creadoEn: string;
  actualizadoEn?: string;
  /** true si existe una ficha propia en el maestro de clientes. */
  registrado: boolean;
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
  /** Última edición entre sus órdenes (ISO). */
  ultimaEdicion?: string;
}

function etiquetaEquipoOrden(orden: OrdenServicio): string {
  const tipo = etiquetaEquipoDe(orden);
  const detalle = [orden.marca, orden.modelo].filter(Boolean).join(" ") || orden.equipoDetalle;
  const principal = detalle ? `${tipo} · ${detalle}` : tipo;
  const serie = orden.numeroSerie ? ` (S/N ${orden.numeroSerie})` : "";
  return `${principal}${serie}`;
}

function clienteSintetico(orden: OrdenServicio): Cliente {
  return {
    id: orden.clienteId || `cli-${orden.id}`,
    nombre: orden.clienteNombre || "Sin nombre",
    celular: orden.clienteCelular || orden.clienteCelularOriginal || "",
    celularNormalizado: orden.clienteCelularNormalizado,
    notas: "",
    creadoEn: orden.fechaRecepcion,
    actualizadoEn: orden.fechaRecepcion,
  };
}

/**
 * Une el maestro de clientes con las órdenes.
 *
 * - Un cliente registrado aparece aunque todavía no tenga órdenes.
 * - Las órdenes históricas cuyo `clienteId` no tiene ficha generan un cliente
 *   "derivado" (`registrado: false`) que se conserva para no perder historial.
 * - Nunca se fusionan clientes con celulares distintos: la llave es `clienteId`.
 */
export function construirClientes(
  clientes: readonly Cliente[],
  ordenes: readonly OrdenServicio[],
): ClienteResumen[] {
  const mapa = new Map<string, ClienteResumen>();

  for (const cliente of clientes) {
    mapa.set(cliente.id, {
      id: cliente.id,
      nombre: cliente.nombre,
      celular: cliente.celular,
      celularNormalizado: cliente.celularNormalizado,
      notas: cliente.notas,
      creadoEn: cliente.creadoEn,
      actualizadoEn: cliente.actualizadoEn,
      registrado: true,
      ordenes: [],
      equipos: [],
      totalOrdenes: 0,
      activas: 0,
      entregadas: 0,
      totalAprobado: 0,
      totalCobrado: 0,
      saldo: 0,
      primeraVisita: cliente.creadoEn,
      ultimaVisita: "",
    });
  }

  for (const orden of ordenes) {
    const id = orden.clienteId || `cli-${orden.id}`;
    let actual = mapa.get(id);

    if (!actual) {
      const sintetico = clienteSintetico(orden);
      actual = {
        id,
        nombre: sintetico.nombre,
        celular: sintetico.celular,
        celularNormalizado: sintetico.celularNormalizado,
        notas: "",
        creadoEn: sintetico.creadoEn,
        registrado: false,
        ordenes: [],
        equipos: [],
        totalOrdenes: 0,
        activas: 0,
        entregadas: 0,
        totalAprobado: 0,
        totalCobrado: 0,
        saldo: 0,
        primeraVisita: orden.fechaRecepcion,
        ultimaVisita: "",
      };
      mapa.set(id, actual);
    }

    actual.ordenes.push(orden);
    actual.totalOrdenes += 1;
    if (esOrdenActiva(orden)) actual.activas += 1;
    if (estadoActualDe(orden) === "ENTREGADO") actual.entregadas += 1;
    actual.totalAprobado += orden.totalBs;
    actual.totalCobrado += orden.totalCobrado;
    actual.saldo += Math.max(0, calcularSaldo(orden));

    const equipo = etiquetaEquipoOrden(orden);
    if (!actual.equipos.includes(equipo)) actual.equipos.push(equipo);

    if (!actual.primeraVisita || orden.fechaRecepcion < actual.primeraVisita) {
      actual.primeraVisita = orden.fechaRecepcion;
    }
    if (!actual.ultimaVisita || orden.fechaRecepcion > actual.ultimaVisita) {
      actual.ultimaVisita = orden.fechaRecepcion;
    }
    if (orden.actualizadoEn) {
      if (!actual.ultimaEdicion || orden.actualizadoEn > actual.ultimaEdicion) {
        actual.ultimaEdicion = orden.actualizadoEn;
      }
    }
  }

  return [...mapa.values()]
    .map((cliente) => ({
      ...cliente,
      totalAprobado: Math.round(cliente.totalAprobado * 100) / 100,
      totalCobrado: Math.round(cliente.totalCobrado * 100) / 100,
      saldo: Math.round(cliente.saldo * 100) / 100,
      ordenes: [...cliente.ordenes].sort((a, b) =>
        b.fechaRecepcion.localeCompare(a.fechaRecepcion),
      ),
    }))
    .sort(
      (a, b) =>
        Number(b.registrado) - Number(a.registrado) ||
        b.totalOrdenes - a.totalOrdenes ||
        a.nombre.localeCompare(b.nombre, "es"),
    );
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

/** Filtro de texto para el listado y las sugerencias de recepción. */
export function filtrarClientes(
  clientes: readonly ClienteResumen[],
  consulta: string,
): ClienteResumen[] {
  const busqueda = consulta.trim().toLowerCase();
  if (!busqueda) return [...clientes];
  return clientes.filter(
    (cliente) =>
      cliente.nombre.toLowerCase().includes(busqueda) ||
      cliente.celular.toLowerCase().includes(busqueda) ||
      cliente.notas.toLowerCase().includes(busqueda) ||
      cliente.equipos.some((equipo) => equipo.toLowerCase().includes(busqueda)),
  );
}
