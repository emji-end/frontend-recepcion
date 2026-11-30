/**
 * Roles del personal del taller.
 *
 * En esta demo el rol se elige desde la barra superior y se guarda en
 * localStorage. Cuando se conecte Supabase/PostgreSQL, el rol vendrá de la
 * sesión autenticada y este archivo seguirá siendo el contrato de permisos.
 */

export const ROLES = ["RECEPCION", "TECNICO", "ENCARGADO"] as const;

export type RolUsuario = (typeof ROLES)[number];

export interface RolMeta {
  id: RolUsuario;
  etiqueta: string;
  descripcion: string;
  /** 1 = mostrador, 2 = técnico, 3 = encargado. */
  nivel: number;
  /** Acceso a solución del problema y sugerencias internas. */
  accesoInterno: boolean;
}

export const META_ROL: Record<RolUsuario, RolMeta> = {
  RECEPCION: {
    id: "RECEPCION",
    etiqueta: "Recepción",
    descripcion: "Mostrador: alta de órdenes, avisos y cobros.",
    nivel: 1,
    accesoInterno: false,
  },
  TECNICO: {
    id: "TECNICO",
    etiqueta: "Técnico",
    descripcion: "Taller: diagnóstico, solución y observaciones internas.",
    nivel: 2,
    accesoInterno: true,
  },
  ENCARGADO: {
    id: "ENCARGADO",
    etiqueta: "Encargado",
    descripcion: "Supervisión: seguimiento del taller y control de sugerencias.",
    nivel: 3,
    accesoInterno: true,
  },
};

export function esRolUsuario(valor: unknown): valor is RolUsuario {
  return typeof valor === "string" && (ROLES as readonly string[]).includes(valor);
}

/** Solo técnicos y encargados ven los módulos internos. */
export function puedeVerAreaTecnica(rol: RolUsuario): boolean {
  return META_ROL[rol].accesoInterno;
}

/** Los clientes finales nunca deben ver estos datos. */
export function esPersonalInterno(rol: RolUsuario): boolean {
  return puedeVerAreaTecnica(rol);
}

/** Solo el encargado puede importar Excel y administrar catálogos. */
export function puedeImportar(rol: RolUsuario): boolean {
  return rol === "ENCARGADO";
}

export function puedeAdministrarCatalogo(rol: RolUsuario): boolean {
  return rol === "ENCARGADO";
}

/**
 * Usuario del personal (tabla `usuarios`).
 * En producción viene de la autenticación; aquí se ofrecen usuarios demo
 * para poder registrar quién crea, edita o cambia el estado de una orden.
 */
export interface Usuario {
  id: string;
  nombre: string;
  rol: RolUsuario;
  activo: boolean;
}

export const USUARIOS_DEMO: readonly Usuario[] = [
  { id: "usr-mostrador", nombre: "Mostrador Central", rol: "RECEPCION", activo: true },
  { id: "usr-felix", nombre: "Félix (técnico)", rol: "TECNICO", activo: true },
  { id: "usr-mateo", nombre: "Mateo (técnico)", rol: "TECNICO", activo: true },
  { id: "usr-encargado", nombre: "Encargado de taller", rol: "ENCARGADO", activo: true },
];

export function usuarioPorId(id: string): Usuario {
  return USUARIOS_DEMO.find((usuario) => usuario.id === id) ?? USUARIOS_DEMO[0];
}

export function primerUsuarioConRol(rol: RolUsuario): Usuario {
  return USUARIOS_DEMO.find((usuario) => usuario.rol === rol) ?? USUARIOS_DEMO[0];
}
