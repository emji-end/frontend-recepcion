import {
  clienteCoincide,
  crearCliente,
  normalizarNombreCliente,
  type CambiosCliente,
  type Cliente,
  type ClienteDesdeOrden,
  type NuevoClienteInput,
} from "../domain/cliente";
import { normalizarCelularBolivia, generarClienteId } from "../domain/orden";
import { escribirJson, leerJson } from "./almacen";
import type { ClienteRepository } from "./cliente.repository";

export const CLAVE_CLIENTES = "compmaster_clientes_v1";
/** Evento para refrescar listados y sugerencias al cambiar el maestro. */
export const EVENTO_CLIENTES = "compmaster:clientes";

function texto(valor: unknown, porDefecto = ""): string {
  return typeof valor === "string" ? valor : porDefecto;
}

export function normalizarCliente(crudo: unknown): Cliente | null {
  if (!crudo || typeof crudo !== "object") return null;
  const registro = crudo as Record<string, unknown>;
  const nombre = texto(registro.nombre).trim();
  if (!nombre) return null;

  const celular = texto(registro.celular).trim();
  const creadoEn =
    typeof registro.creadoEn === "string" && registro.creadoEn
      ? registro.creadoEn
      : new Date().toISOString();
  const id =
    typeof registro.id === "string" && registro.id.trim()
      ? registro.id.trim()
      : generarClienteId(celular, nombre);

  return {
    id,
    nombre,
    celular,
    celularNormalizado: normalizarCelularBolivia(
      celular || texto(registro.celularNormalizado),
    ),
    notas: texto(registro.notas),
    creadoEn,
    actualizadoEn:
      typeof registro.actualizadoEn === "string" && registro.actualizadoEn
        ? registro.actualizadoEn
        : creadoEn,
  };
}

function leerClientes(): Cliente[] {
  if (typeof window === "undefined") return [];
  const crudos = leerJson<unknown[]>(CLAVE_CLIENTES) ?? [];
  return crudos.flatMap((crudo) => {
    const cliente = normalizarCliente(crudo);
    return cliente ? [cliente] : [];
  });
}

function escribirClientes(clientes: readonly Cliente[]): void {
  if (typeof window === "undefined") {
    throw new Error("localStorage no está disponible en el servidor.");
  }
  escribirJson(CLAVE_CLIENTES, clientes);
  window.dispatchEvent(new Event(EVENTO_CLIENTES));
}

function ordenarPorNombre(clientes: Cliente[]): Cliente[] {
  return clientes.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function fusionar(actual: Cliente, cambios: CambiosCliente): Cliente {
  const nombre = (cambios.nombre ?? actual.nombre).trim() || actual.nombre;
  const celular = (cambios.celular ?? actual.celular).trim();
  return {
    ...actual,
    nombre,
    celular,
    celularNormalizado: normalizarCelularBolivia(celular),
    notas: (cambios.notas ?? actual.notas).trim(),
    actualizadoEn: new Date().toISOString(),
  };
}

export class LocalClienteRepository implements ClienteRepository {
  async getAll(): Promise<Cliente[]> {
    return ordenarPorNombre(leerClientes());
  }

  async getById(id: string): Promise<Cliente | null> {
    return leerClientes().find((cliente) => cliente.id === id) ?? null;
  }

  async buscar(consulta: {
    nombre?: string;
    celular?: string;
    limite?: number;
  }): Promise<Cliente[]> {
    const nombre = consulta.nombre?.trim() ?? "";
    const celular = consulta.celular?.trim() ?? "";
    if (normalizarNombreCliente(nombre).length < 2 && celular.replace(/\D/g, "").length < 3) {
      return [];
    }

    const limite = Math.max(1, consulta.limite ?? 20);
    const encontrados = leerClientes()
      .filter((cliente) => clienteCoincide(cliente, { nombre, celular }))
      .sort((a, b) => {
        const celularBuscado = normalizarCelularBolivia(celular);
        const aExacto = celularBuscado.length >= 11 && a.celularNormalizado === celularBuscado;
        const bExacto = celularBuscado.length >= 11 && b.celularNormalizado === celularBuscado;
        if (aExacto !== bExacto) return aExacto ? -1 : 1;
        return a.nombre.localeCompare(b.nombre, "es");
      });

    return encontrados.slice(0, limite);
  }

  async crear(input: NuevoClienteInput): Promise<Cliente> {
    const nuevo = crearCliente(input);
    const clientes = leerClientes();
    const existente = clientes.find(
      (cliente) =>
        cliente.id === nuevo.id ||
        (nuevo.celularNormalizado.length >= 11 &&
          cliente.celularNormalizado === nuevo.celularNormalizado),
    );

    if (existente) {
      const actualizado = fusionar(existente, {
        nombre: nuevo.nombre,
        celular: nuevo.celular,
        notas: existente.notas || nuevo.notas,
      });
      const indice = clientes.findIndex((cliente) => cliente.id === existente.id);
      clientes[indice] = actualizado;
      escribirClientes(clientes);
      return actualizado;
    }

    clientes.push(nuevo);
    escribirClientes(clientes);
    return nuevo;
  }

  async guardar(cliente: Cliente): Promise<Cliente> {
    const normalizado = normalizarCliente({
      ...cliente,
      actualizadoEn: new Date().toISOString(),
    });
    if (!normalizado) throw new Error("El cliente necesita un nombre.");

    const clientes = leerClientes();
    const indice = clientes.findIndex((actual) => actual.id === normalizado.id);
    if (indice >= 0) clientes[indice] = normalizado;
    else clientes.push(normalizado);
    escribirClientes(clientes);
    return normalizado;
  }

  async actualizar(id: string, cambios: CambiosCliente): Promise<Cliente> {
    const clientes = leerClientes();
    const indice = clientes.findIndex((cliente) => cliente.id === id);
    if (indice < 0) throw new Error(`No se encontró el cliente ${id}.`);

    const actualizado = fusionar(clientes[indice], cambios);
    clientes[indice] = actualizado;
    escribirClientes(clientes);
    return actualizado;
  }

  async guardarMuchos(clientesNuevos: Cliente[]): Promise<{
    creados: number;
    actualizados: number;
  }> {
    const clientes = leerClientes();
    let creados = 0;
    let actualizados = 0;

    for (const crudo of clientesNuevos) {
      const normalizado = normalizarCliente(crudo);
      if (!normalizado) continue;
      const indice = clientes.findIndex(
        (actual) =>
          actual.id === normalizado.id ||
          (normalizado.celularNormalizado.length >= 11 &&
            actual.celularNormalizado === normalizado.celularNormalizado),
      );
      if (indice >= 0) {
        clientes[indice] = {
          ...clientes[indice],
          ...normalizado,
          id: clientes[indice].id,
          creadoEn: clientes[indice].creadoEn,
          actualizadoEn: new Date().toISOString(),
        };
        actualizados += 1;
      } else {
        clientes.push(normalizado);
        creados += 1;
      }
    }

    escribirClientes(clientes);
    return { creados, actualizados };
  }

  async asegurarDesdeOrden(orden: ClienteDesdeOrden): Promise<Cliente> {
    const clientes = leerClientes();
    const celular = normalizarCelularBolivia(
      orden.clienteCelular || orden.clienteCelularOriginal || orden.clienteCelularNormalizado,
    );
    const existente = clientes.find(
      (cliente) =>
        cliente.id === orden.clienteId ||
        (celular.length >= 11 && cliente.celularNormalizado === celular),
    );

    if (existente) {
      let actualizado = existente;
      if (!existente.nombre.trim() && orden.clienteNombre.trim()) {
        actualizado = fusionar(existente, { nombre: orden.clienteNombre });
      }
      if (!existente.celular.trim() && celular) {
        actualizado = fusionar(actualizado, { celular: orden.clienteCelular });
      }
      if (actualizado !== existente) {
        const indice = clientes.findIndex((cliente) => cliente.id === existente.id);
        clientes[indice] = actualizado;
        escribirClientes(clientes);
      }
      return actualizado;
    }

    const nuevo = crearCliente({
      id: orden.clienteId,
      nombre: orden.clienteNombre || "Sin nombre",
      celular: orden.clienteCelular || orden.clienteCelularOriginal,
      creadoEn: orden.fechaRecepcion,
    });
    clientes.push(nuevo);
    escribirClientes(clientes);
    return nuevo;
  }
}

/**
 * Singleton que consume la UI. Cambiar esta línea por
 * `new SupabaseClienteRepository()` migra el módulo sin tocar componentes.
 */
export const clienteRepository: ClienteRepository = new LocalClienteRepository();
