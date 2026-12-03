import {
  calcularTotalesCotizacion,
  desglosarItem,
  type ModoManoObra,
  type TipoItemServicio,
} from "@/core/domain/orden";

export type DesgloseItem = ReturnType<typeof desglosarItem>;
export type TotalesCotizacion = ReturnType<typeof calcularTotalesCotizacion>;

export const ESTILO_TIPO: Record<TipoItemServicio, string> = {
  PREVENTIVO: "border-sky-500/40 bg-sky-500/15 text-sky-300",
  REPARACION: "border-violet-500/40 bg-violet-500/15 text-violet-300",
  VENTA: "border-amber-500/40 bg-amber-500/15 text-amber-300",
};

export const ESTILO_BOTON_TIPO: Record<TipoItemServicio, string> = {
  PREVENTIVO: "bg-sky-500 text-zinc-950 border-sky-400",
  REPARACION: "bg-violet-500 text-zinc-950 border-violet-400",
  VENTA: "bg-amber-500 text-zinc-950 border-amber-400",
};

export const ETIQUETA_MODO: Record<ModoManoObra, string> = {
  SIN_DESGLOSE: "Sin desglose",
  MONTO: "Monto fijo",
  PORCENTAJE: "% M.O.",
};

export interface EdicionItem {
  id: string;
  precio: string;
  modo: ModoManoObra;
  valor: string;
}

export function aNumero(texto: string): number {
  const n = Number.parseFloat(texto.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

export function validarManoObra(
  precioBs: number,
  modoActual: ModoManoObra,
  valorActual: string,
): string | null {
  if (modoActual === "PORCENTAJE" && aNumero(valorActual) > 100) {
    return "El porcentaje de mano de obra no puede superar 100 %.";
  }
  if (modoActual === "MONTO" && aNumero(valorActual) > precioBs) {
    return "La mano de obra en Bs. no puede superar el precio total.";
  }
  return null;
}
