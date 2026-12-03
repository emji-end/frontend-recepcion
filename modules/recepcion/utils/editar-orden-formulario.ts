import type { CategoriaEquipo } from "@/core/domain/equipo";
import type { CambiosOrden, OrdenServicio } from "@/core/domain/orden";
import { aDatetimeLocal } from "@/core/utils/tiempos";
import type { EspecificacionesEquipoValores } from "@/modules/equipos/components/especificaciones-equipo";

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
  especificaciones: EspecificacionesEquipoValores;
}

export function estadoInicial(orden: OrdenServicio): Formulario {
  return {
    numeroServicio: orden.numeroServicio,
    fechaRecepcion: aDatetimeLocal(new Date(orden.fechaRecepcion)),
    fechaEntregaEstimada: orden.fechaEntregaEstimada
      ? aDatetimeLocal(new Date(orden.fechaEntregaEstimada))
      : "",
    clienteNombre: orden.clienteNombre,
    clienteCelular: orden.clienteCelular,
    equipoTipo: orden.equipoTipo,
    equipoTipoEtiqueta: orden.equipoTipoEtiqueta,
    equipoCategoria: orden.equipoCategoria,
    equipoDetalle: orden.equipoDetalle,
    marca: orden.marca,
    modelo: orden.modelo,
    numeroSerie: orden.numeroSerie,
    accesorios: orden.accesorios,
    ubicacion: orden.ubicacion,
    reporteProblema: orden.reporteProblema,
    especificaciones: {
      ram: orden.ram,
      procesador: orden.procesador,
      almacenamiento: orden.almacenamiento,
      tipoImpresora: orden.tipoImpresora,
      estadoConsumible: orden.estadoConsumible,
      observacionesEquipo: orden.observacionesEquipo,
    },
  };
}

export function construirCambios(orden: OrdenServicio, formulario: Formulario): CambiosOrden {
  const esComputo = formulario.equipoCategoria === "COMPUTO";
  const esImpresora = formulario.equipoCategoria === "IMPRESORA";
  const recepcionOriginal = aDatetimeLocal(new Date(orden.fechaRecepcion));
  const entregaOriginal = orden.fechaEntregaEstimada
    ? aDatetimeLocal(new Date(orden.fechaEntregaEstimada))
    : "";
  return {
    numeroServicio: formulario.numeroServicio.trim(),
    fechaRecepcion:
      formulario.fechaRecepcion === recepcionOriginal
        ? orden.fechaRecepcion
        : formulario.fechaRecepcion
          ? new Date(formulario.fechaRecepcion).toISOString()
          : orden.fechaRecepcion,
    fechaEntregaEstimada:
      formulario.fechaEntregaEstimada === entregaOriginal
        ? orden.fechaEntregaEstimada
        : formulario.fechaEntregaEstimada
          ? new Date(formulario.fechaEntregaEstimada).toISOString()
          : undefined,
    clienteNombre: formulario.clienteNombre.trim(),
    clienteCelular: formulario.clienteCelular.trim(),
    equipoTipo: formulario.equipoTipo,
    equipoTipoEtiqueta: formulario.equipoTipoEtiqueta,
    equipoCategoria: formulario.equipoCategoria,
    equipoDetalle: formulario.equipoDetalle.trim(),
    marca: formulario.marca.trim(),
    modelo: formulario.modelo.trim(),
    numeroSerie: formulario.numeroSerie.trim(),
    accesorios: formulario.accesorios.trim(),
    ubicacion: formulario.ubicacion.trim(),
    ram: esComputo ? formulario.especificaciones.ram.trim() : "",
    procesador: esComputo ? formulario.especificaciones.procesador.trim() : "",
    almacenamiento: esComputo ? formulario.especificaciones.almacenamiento.trim() : "",
    tipoImpresora: esImpresora ? formulario.especificaciones.tipoImpresora.trim() : "",
    estadoConsumible: esImpresora ? formulario.especificaciones.estadoConsumible.trim() : "",
    observacionesEquipo: formulario.especificaciones.observacionesEquipo.trim(),
    reporteProblema: formulario.reporteProblema.trim(),
  };
}
