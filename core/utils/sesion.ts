import {
  esRolUsuario,
  primerUsuarioConRol,
  USUARIOS_DEMO,
  usuarioPorId,
  type RolUsuario,
  type Usuario,
} from "../domain/usuario";

/**
 * Sesión local de demostración para el rol y el usuario del operador.
 * Reemplazable por la sesión de Supabase sin cambiar los componentes:
 * `useUsuario()` devuelve el usuario que firma las acciones.
 */

export const CLAVE_ROL = "compmaster_rol_v1";
export const CLAVE_USUARIO = "compmaster_usuario_v1";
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

/** Id del usuario guardado; si no existe, se elige el primero de su rol. */
export function leerUsuarioId(): string {
  if (typeof window === "undefined") return USUARIOS_DEMO[0].id;
  try {
    const guardado = window.localStorage.getItem(CLAVE_USUARIO);
    if (guardado && USUARIOS_DEMO.some((usuario) => usuario.id === guardado)) {
      return guardado;
    }
    return primerUsuarioConRol(leerRol()).id;
  } catch {
    return USUARIOS_DEMO[0].id;
  }
}

export function leerUsuario(): Usuario {
  const usuario = usuarioPorId(leerUsuarioId());
  const rol = leerRol();
  // Si el rol se cambió por separado, el usuario debe corresponder a ese rol.
  return usuario.rol === rol ? usuario : primerUsuarioConRol(rol);
}

export function guardarUsuario(usuario: Usuario): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLAVE_USUARIO, usuario.id);
  window.localStorage.setItem(CLAVE_ROL, usuario.rol);
  window.dispatchEvent(new Event(EVENTO_ROL));
}

export function guardarRol(rol: RolUsuario): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CLAVE_ROL, rol);
  const actual = leerUsuarioId();
  if (usuarioPorId(actual).rol !== rol) {
    window.localStorage.setItem(CLAVE_USUARIO, primerUsuarioConRol(rol).id);
  }
  window.dispatchEvent(new Event(EVENTO_ROL));
}

/** Snapshot para el prerender: el servidor siempre ve el rol más restrictivo. */
export function rolEnServidor(): RolUsuario {
  return "RECEPCION";
}

export function usuarioEnServidor(): Usuario {
  return USUARIOS_DEMO[0];
}
