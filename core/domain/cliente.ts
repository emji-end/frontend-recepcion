import {
  generarClienteId,
  generarId,
  normalizarCelularBolivia,
  type OrdenServicio,
} from "./orden";

/**
 * Entidad de cliente (tabla `clientes` en Supabase/PostgreSQL).
 *
 * Antes los clientes se derivaban de las órdenes y no se podían editar.
 * Ahora existe un maestro con datos propios (notas, contacto actualizado)
 * y las órdenes se vinculan por `clienteId`. Los clientes históricos que
 * todavía no tengan registro se muestran como "derivados" hasta que se
 * registran o se vinculan desde una recepción nueva.
 */

export interface Cliente {
  id: string;
  nombre: string;
  celular: string;
  /** Celular en formato 591XXXXXXXX para búsquedas y WhatsApp. */
  celularNormalizado: string;
  notas: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface NuevoClienteInput {
  nombre: string;
  celular: string;
  notas?: string;
  /** Solo para clientes históricos que ya tienen un id en las órdenes. */
  id?: string;
  creadoEn?: string;
}

export type CambiosCliente = Partial<Pick<Cliente, "nombre" | "celular" | "notas">>;

export function normalizarNombreCliente(nombre: string): string {
  return nombre
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}

/** Teléfono listo para comparar: 591XXXXXXXX. Nunca incluye letras. */
export function telefonoCliente(celular: string): string {
  return normalizarCelularBolivia(celular);
}

export function crearCliente(input: NuevoClienteInput): Cliente {
  const nombre = input.nombre.trim();
  const celular = input.celular.trim();
  const celularNormalizado = normalizarCelularBolivia(celular);
  const tieneCelular = celular.replace(/\D/g, "").length >= 7;
  const ahora = new Date().toISOString();

  return {
    // Con celular se usa un id estable (cli-591...); sin celular se genera uno
    // único para no fusionar personas distintas con el mismo nombre.
    id:
      input.id?.trim() ||
      (tieneCelular ? generarClienteId(celular, nombre) : `cli-${generarId()}`),
    nombre,
    celular,
    celularNormalizado,
    notas: input.notas?.trim() ?? "",
    creadoEn: input.creadoEn ?? ahora,
    actualizadoEn: ahora,
  };
}

/** Dos clientes son el mismo contacto si coinciden sus celulares válidos. */
export function mismoCelular(a: string, b: string): boolean {
  const normalizadoA = normalizarCelularBolivia(a);
  const normalizadoB = normalizarCelularBolivia(b);
  return normalizadoA.length >= 11 && normalizadoA === normalizadoB;
}

export function clienteCoincide(
  cliente: Cliente,
  consulta: { nombre?: string; celular?: string },
): boolean {
  const nombreBuscado = normalizarNombreCliente(consulta.nombre ?? "");
  const celularBuscado = normalizarCelularBolivia(consulta.celular ?? "");

  if (celularBuscado.length >= 7) {
    const digitos = celularBuscado.slice(3);
    if (
      cliente.celularNormalizado.endsWith(digitos) ||
      normalizarCelularBolivia(cliente.celular).endsWith(digitos)
    ) {
      return true;
    }
  }

  if (nombreBuscado.length >= 3) {
    return normalizarNombreCliente(cliente.nombre).includes(nombreBuscado);
  }

  return false;
}

/** Datos mínimos de una orden para crear/actualizar el maestro de clientes. */
export type ClienteDesdeOrden = Pick<
  OrdenServicio,
  | "clienteId"
  | "clienteNombre"
  | "clienteCelular"
  | "clienteCelularOriginal"
  | "clienteCelularNormalizado"
  | "fechaRecepcion"
>;
