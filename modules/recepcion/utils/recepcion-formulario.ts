import { aDatetimeLocal } from "@/core/utils/tiempos";
import type { CategoriaEquipo } from "@/core/domain/equipo";
import {
  ESPECIFICACIONES_VACIAS,
  type EspecificacionesEquipoValores,
} from "@/modules/equipos/components/especificaciones-equipo";

export interface Formulario {
  numeroServicio: string;
  fechaRecepcion: string;
  fechaEntregaEstimada: string;
  clienteNombre: string;
  clienteCelular: string;
  equipoTipo: string;
  equipoTipoEtiqueta: string;
  equipoCategoria: CategoriaEquipo;
  equipoDetalle: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  accesorios: string;
  ubicacion: string;
  reporteProblema: string;
  tecnicoAsignado: string;
  especificaciones: EspecificacionesEquipoValores;
}

export interface VentaAdicional {
  id: string;
  descripcion: string;
  precio: string;
}

export type CampoError =
  | "numeroServicio"
  | "fechaRecepcion"
  | "fechaEntregaEstimada"
  | "clienteNombre"
  | "clienteCelular"
  | "reporteProblema"
  | "ventas";

export type Errores = Partial<Record<CampoError, string>>;

export const FORMULARIO_INICIAL: Formulario = {
  numeroServicio: "",
  fechaRecepcion: "",
  fechaEntregaEstimada: "",
  clienteNombre: "",
  clienteCelular: "",
  equipoTipo: "LAPTOP",
  equipoTipoEtiqueta: "Laptop",
  equipoCategoria: "COMPUTO",
  equipoDetalle: "",
  marca: "",
  modelo: "",
  numeroSerie: "",
  accesorios: "",
  ubicacion: "",
  reporteProblema: "",
  tecnicoAsignado: "",
  especificaciones: { ...ESPECIFICACIONES_VACIAS },
};

export function fechaEstimadaPorDefecto(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 2);
  fecha.setHours(18, 0, 0, 0);
  return aDatetimeLocal(fecha);
}

export function hoyMismo(): string {
  const ahora = new Date();
  const finDeHoy = new Date(ahora);
  finDeHoy.setHours(18, 0, 0, 0);
  if (finDeHoy.getTime() <= ahora.getTime()) {
    return aDatetimeLocal(new Date(ahora.getTime() + 2 * 60 * 60 * 1000));
  }
  return aDatetimeLocal(finDeHoy);
}

export function enDias(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  fecha.setHours(18, 0, 0, 0);
  return aDatetimeLocal(fecha);
}

export function esMismoDia(fechaLocal: string, referenciaLocal: string): boolean {
  if (!fechaLocal || !referenciaLocal) return false;
  return fechaLocal.slice(0, 10) === referenciaLocal.slice(0, 10);
}

export function validar(datos: Formulario, ventas: readonly VentaAdicional[]): Errores {
  const errores: Errores = {};

  if (!datos.numeroServicio.trim()) {
    errores.numeroServicio = "Ingrese el N° de servicio de la boleta.";
  }
  if (!datos.fechaRecepcion) {
    errores.fechaRecepcion = "Indique la fecha y hora de recepción.";
  }
  if (
    datos.fechaRecepcion &&
    datos.fechaEntregaEstimada &&
    new Date(datos.fechaEntregaEstimada).getTime() < new Date(datos.fechaRecepcion).getTime()
  ) {
    errores.fechaEntregaEstimada = "La entrega estimada no puede ser anterior a la recepción.";
  }
  if (datos.clienteNombre.trim().length < 3) {
    errores.clienteNombre = "Ingrese el nombre completo del cliente.";
  }
  if (datos.clienteCelular.replace(/\D/g, "").length < 7) {
    errores.clienteCelular = "Ingrese un celular válido (mínimo 7 dígitos).";
  }
  if (datos.reporteProblema.trim().length < 5) {
    errores.reporteProblema = "Describa el problema reportado por el cliente.";
  }
  for (const venta of ventas) {
    const descripcion = venta.descripcion.trim();
    const precio = Number.parseFloat(venta.precio.replace(",", "."));
    if (!descripcion || !Number.isFinite(precio) || precio < 0) {
      errores.ventas =
        "Complete la descripción y el precio de cada venta adicional (o elimine la fila).";
      break;
    }
  }

  return errores;
}