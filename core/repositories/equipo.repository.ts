import type { CategoriaEquipo, TipoEquipo } from "../domain/equipo";

/**
 * Contrato del catálogo de tipos de equipo (tabla `tipos_equipo`).
 * Los tipos base (`LAPTOP`, `PC`, `IMPRESORA`, `OTRO`) son implícitos y
 * siempre están disponibles; este repositorio solo persiste los personalizados.
 */
export interface EquipoRepository {
  /** Catálogo efectivo: tipos base + personalizados, sin duplicados. */
  getAll(): Promise<TipoEquipo[]>;
  crear(datos: { etiqueta: string; categoria: CategoriaEquipo }): Promise<TipoEquipo>;
  /** Restauración de respaldos. */
  guardarMuchos(tipos: TipoEquipo[]): Promise<number>;
}
