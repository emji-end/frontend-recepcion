/**
 * Catálogo de tipos de equipo.
 *
 * Los tipos base son estables y coinciden con los valores históricos
 * (`LAPTOP`, `PC`, `OTRO`) más `IMPRESORA`, que ya se usaba en el taller.
 * El encargado puede agregar tipos nuevos: se guardan en su repositorio y
 * cada orden conserva también la etiqueta usada al registrarse, de modo que
 * el histórico no cambia si luego se renombra el catálogo.
 *
 * `categoria` decide qué especificaciones pide la recepción:
 * - COMPUTO: RAM, procesador y almacenamiento.
 * - IMPRESORA: tipo de impresora y estado de cabezal/tóner.
 * - GENERAL: solo datos generales y observaciones.
 */

export const CATEGORIAS_EQUIPO = ["COMPUTO", "IMPRESORA", "GENERAL"] as const;

export type CategoriaEquipo = (typeof CATEGORIAS_EQUIPO)[number];

export interface CategoriaEquipoMeta {
  id: CategoriaEquipo;
  etiqueta: string;
  descripcion: string;
}

export const META_CATEGORIA_EQUIPO: Record<CategoriaEquipo, CategoriaEquipoMeta> = {
  COMPUTO: {
    id: "COMPUTO",
    etiqueta: "Computadora",
    descripcion: "Laptop, PC de escritorio o similar: pide RAM, procesador y disco.",
  },
  IMPRESORA: {
    id: "IMPRESORA",
    etiqueta: "Impresora",
    descripcion: "Tinta, láser o térmica: pide tipo de impresora y estado del consumible.",
  },
  GENERAL: {
    id: "GENERAL",
    etiqueta: "General",
    descripcion: "Otra categoría: datos generales y observaciones del equipo.",
  },
};

export interface TipoEquipo {
  id: string;
  etiqueta: string;
  categoria: CategoriaEquipo;
  /** Los tipos base no se pueden eliminar del catálogo. */
  esBase: boolean;
}

export const TIPOS_EQUIPO_BASE: readonly TipoEquipo[] = [
  { id: "LAPTOP", etiqueta: "Laptop", categoria: "COMPUTO", esBase: true },
  { id: "PC", etiqueta: "PC de escritorio", categoria: "COMPUTO", esBase: true },
  { id: "IMPRESORA", etiqueta: "Impresora", categoria: "IMPRESORA", esBase: true },
  { id: "OTRO", etiqueta: "Otro equipo", categoria: "GENERAL", esBase: true },
];

export type TipoEquipoBaseId = (typeof TIPOS_EQUIPO_BASE)[number]["id"];

export const EQUIPO_TIPOS_BASE: readonly string[] = TIPOS_EQUIPO_BASE.map((tipo) => tipo.id);

export function esCategoriaEquipo(valor: unknown): valor is CategoriaEquipo {
  return typeof valor === "string" && (CATEGORIAS_EQUIPO as readonly string[]).includes(valor);
}

/** "Consola de videojuegos" -> "CONSOLA_DE_VIDEOJUEGOS". */
export function normalizarIdTipoEquipo(etiqueta: string): string {
  return etiqueta
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

export function etiquetaTipoEquipo(id: string, catalogo: readonly TipoEquipo[] = []): string {
  const encontrado = [...TIPOS_EQUIPO_BASE, ...catalogo].find((tipo) => tipo.id === id);
  if (encontrado) return encontrado.etiqueta;
  if (!id) return "Otro equipo";
  return id
    .toLowerCase()
    .replace(/_+/g, " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

export function categoriaTipoEquipo(
  id: string,
  catalogo: readonly TipoEquipo[] = [],
): CategoriaEquipo {
  const encontrado = [...TIPOS_EQUIPO_BASE, ...catalogo].find((tipo) => tipo.id === id);
  return encontrado?.categoria ?? "GENERAL";
}

export function tipoEquipoBase(id: string): TipoEquipo | undefined {
  return TIPOS_EQUIPO_BASE.find((tipo) => tipo.id === id);
}

/** Catálogo base + personalizados, sin duplicar ids. */
export function combinarTiposEquipo(catalogo: readonly TipoEquipo[]): TipoEquipo[] {
  const mapa = new Map<string, TipoEquipo>();
  for (const tipo of TIPOS_EQUIPO_BASE) mapa.set(tipo.id, tipo);
  for (const tipo of catalogo) mapa.set(tipo.id, tipo);
  return [...mapa.values()];
}
