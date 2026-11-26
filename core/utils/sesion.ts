import { esRolUsuario, type RolUsuario } from "../domain/usuario";

/**
 * Sesión local de demostración para el rol del operador.
 * Reemplazable por la sesión de Supabase sin cambiar los componentes.
 */

export const CLAVE_ROL = "compmaster_rol_v1";
export const EVENTO_ROL = "compmaster:rol";

export function leerRol(): RolUsuario {
  if (typeof window === "undefined") return "RECEPCION";
  try {
    const valor = window.localStorage.getItem(CLAVE_ROL);
    return esRolUsuario(valor) ? valor : "RECEPCION";
  } catch {
    return "RECEPCION";
  }
}

export function guardarRol(rol: RolUsuario): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLAVE_ROL, rol);
  window.dispatchEvent(new Event(EVENTO_ROL));
}

/** Snapshot para el prerender: el servidor siempre ve el rol más restrictivo. */
export function rolEnServidor(): RolUsuario {
  return "RECEPCION";
}
