/** Catálogo de servicios, repuestos y productos (hoja Tarifario). */

export const CATEGORIAS_TARIFA = [
  "Impresoras",
  "PC / Escritorio",
  "Laptops",
  "Electrónica / Placa",
  "Servicios adicionales",
  "Repuestos",
  "Otros",
] as const;

export type CategoriaTarifa = (typeof CATEGORIAS_TARIFA)[number];

export interface TarifaItem {
  id: string;
  categoria: string;
  subcategoria: string;
  nombre: string;
  precioMin: number | null;
  precioMax: number | null;
  precioReferencial: number | null;
  precioCobrado: number | null;
  notas: string;
  activo: boolean;
  origen?: {
    archivo: string;
    hoja: string;
    fila: number;
  };
}

/** Precio sugerido para una venta: cobrado > referencial > mínimo > máximo. */
export function precioSugerido(item: TarifaItem): number {
  return item.precioCobrado ?? item.precioReferencial ?? item.precioMin ?? item.precioMax ?? 0;
}
