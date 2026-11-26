import type { EstadoOrden } from "../domain/estados";
import type {
  CambiosOrden,
  ChecklistQa,
  ItemServicio,
  NuevaOrdenInput,
  OrdenServicio,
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
  /** Crea la orden y registra el estado RECIBIDO con fecha/hora exacta. */
  create(input: NuevaOrdenInput): Promise<OrdenServicio>;
  /** Actualiza datos editables conservando id e historial. */
  update(id: string, cambios: CambiosOrden): Promise<OrdenServicio>;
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
  actualizarItems(id: string, items: ItemServicio[]): Promise<OrdenServicio>;
  actualizarChecklist(id: string, checklist: ChecklistQa): Promise<OrdenServicio>;
  agregarNotaSeguimiento(id: string, texto: string, usuarioId?: string): Promise<OrdenServicio>;
  eliminar(id: string): Promise<void>;
}
