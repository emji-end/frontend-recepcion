/** Modelo de técnicos del taller COMPMASTER. */

export const NIVELES_TECNICO = ["Básico", "Intermedio", "Avanzado"] as const;
export type NivelTecnico = (typeof NIVELES_TECNICO)[number];

export interface Tecnico {
  id: string;
  nombre: string;
  nivel: NivelTecnico | "";
  especialidad: string;
  sucursal: string;
  telefono: string;
  estado: "Activo" | "Inactivo";
  /** true si se creó automáticamente desde un nombre en las órdenes. */
  creadoDesdeOrdenes?: boolean;
  /** true si el nombre vino del Excel sin coincidencia con el maestro. */
  requiereRevision?: boolean;
  origen?: {
    archivo: string;
    hoja: string;
    fila: number;
  };
}

export interface RendimientoTecnico {
  tecnico: Tecnico;
  asignados: number;
  activos: number;
  entregados: number;
  sinSolucion: number;
  totalAprobadoBs: number;
  promedioDias: number | null;
}

export function normalizarNombreTecnico(nombre: string): string {
  return nombre
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");
}
