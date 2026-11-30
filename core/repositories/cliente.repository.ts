import type { CambiosCliente, Cliente, ClienteDesdeOrden, NuevoClienteInput } from "../domain/cliente";

/**
 * Contrato del maestro de clientes (tabla `clientes`).
 *
 * La UI nunca lee localStorage directamente. Para migrar a Supabase se
 * implementa esta misma interfaz con las consultas SQL/PostgREST.
 */
export interface ClienteRepository {
  /** Clientes ordenados por nombre. */
  getAll(): Promise<Cliente[]>;
  getById(id: string): Promise<Cliente | null>;
  /** Búsqueda por nombre (sin acentos) y/o celular. */
  buscar(consulta: { nombre?: string; celular?: string; limite?: number }): Promise<Cliente[]>;
  crear(input: NuevoClienteInput): Promise<Cliente>;
  /** Inserta o reemplaza un cliente completo (restauración, importación). */
  guardar(cliente: Cliente): Promise<Cliente>;
  actualizar(id: string, cambios: CambiosCliente): Promise<Cliente>;
  /** Alta masiva usada por la importación y la migración inicial. */
  guardarMuchos(clientes: Cliente[]): Promise<{ creados: number; actualizados: number }>;
  /**
   * Crea el cliente de una orden si todavía no existe (por id o celular).
   * No pisa nombres ya registrados: solo completa datos faltantes.
   */
  asegurarDesdeOrden(orden: ClienteDesdeOrden): Promise<Cliente>;
}
