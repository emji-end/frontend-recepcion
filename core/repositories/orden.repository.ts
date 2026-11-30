import type { EstadoOrden } from "../domain/estados";
import type {
  CambiosOrden,
  ChecklistQa,
  ItemServicio,
  NuevaOrdenInput,
  NuevaSugerencia,
  OpcionesEdicion,
  OrdenServicio,
  SolucionProblema,
} from "../domain/orden";

/**
 * Contrato de persistencia de órdenes.
 *
 * La UI y los módulos SOLO conocen esta interfaz. Hoy la implementa
 * `LocalOrdenRepository` (localStorage). Para migrar a PostgreSQL/Supabase
 * basta con crear otra implementación y cambiar el singleton exportado,
 * sin tocar componentes ni páginas.
 *
 * Todos los métodos son asíncronos para que el cambio a red sea transparente.
 */
export interface OrdenRepository {
  /** Lista todas las órdenes, más recientes primero. */
  getAll(): Promise<OrdenServicio[]>;
  getById(id: string): Promise<OrdenServicio | null>;
  /** Inserta o reemplaza una orden completa (uso administrativo/importación). */
  save(orden: OrdenServicio): Promise<OrdenServicio>;
  /** Inserta un lote (importación) en una sola escritura. */
  saveMany(ordenes: OrdenServicio[]): Promise<{ creadas: number; actualizadas: number }>;
  /** Crea la orden y registra el estado RECIBIDO con fecha/hora exacta. */
  create(input: NuevaOrdenInput): Promise<OrdenServicio>;
  /**
   * Actualiza datos editables conservando id e historial.
   * Marca `actualizadoEn` y agrega un evento de tipo EDICION.
   */
  update(id: string, cambios: CambiosOrden, opciones?: OpcionesEdicion): Promise<OrdenServicio>;
  /**
   * Cambia el estado registrando automáticamente `historialEstados` con
   * `new Date().toISOString()` y actualizando `fechaDiagnostico` o
   * `fechaEntregaReal` cuando corresponde.
   */
  cambiarEstado(
    id: string,
    estado: EstadoOrden,
    usuarioId?: string,
    nota?: string,
  ): Promise<OrdenServicio>;
  actualizarItems(
    id: string,
    items: ItemServicio[],
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio>;
  actualizarChecklist(
    id: string,
    checklist: ChecklistQa,
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio>;
  agregarNotaSeguimiento(id: string, texto: string, usuarioId?: string): Promise<OrdenServicio>;
  /** Módulo interno: registra la solución técnica (causa raíz, trabajo y repuestos). */
  actualizarSolucion(
    id: string,
    solucion: SolucionProblema,
    usuarioId?: string,
  ): Promise<OrdenServicio>;
  /** Módulo interno: agrega una sugerencia u observación del personal. */
  agregarSugerencia(
    id: string,
    sugerencia: NuevaSugerencia,
    autor?: string,
  ): Promise<OrdenServicio>;
  /** Módulo interno: alterna entre pendiente y atendida. */
  alternarSugerenciaAtendida(id: string, sugerenciaId: string): Promise<OrdenServicio>;
  eliminar(id: string): Promise<void>;
}
