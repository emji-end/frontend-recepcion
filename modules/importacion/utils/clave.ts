import type { OrdenServicio } from "../../../core/domain/orden";

/** Clave de idempotencia de una orden importada (archivo+hoja+fila+id original). */
export function claveImportacion(orden: OrdenServicio): string | null {
  if (!orden.origen) return null;
  const { sourceFile, sourceSheet, sourceRow, originalId } = orden.origen;
  return `${sourceFile}|${sourceSheet}|${sourceRow}|${originalId ?? ""}`;
}
