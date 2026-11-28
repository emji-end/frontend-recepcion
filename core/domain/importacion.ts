import type { OrdenServicio } from "./orden";
import type { PedidoComponente } from "./pedido";
import type { TarifaItem } from "./tarifario";
import type { Tecnico } from "./tecnico";

/** Procedencia de un registro importado desde Excel. */
export interface ImportMetadata {
  sourceFile: string;
  sourceSheet: string;
  sourceRow: number;
  originalId?: string;
  importedAt: string;
  importBatchId: string;
}

export interface AdvertenciaImportacion {
  archivo: string;
  hoja: string;
  fila: number;
  tipo: "ADVERTENCIA" | "ERROR";
  mensaje: string;
}

export interface ResumenParseo {
  ordenes: number;
  ordenesConRevision: number;
  tecnicos: number;
  tarifas: number;
  pedidos: number;
  hojasNoReconocidas: string[];
}

/** Resultado puro del parser (sin tocar localStorage). */
export interface ResultadoParseo {
  archivo: string;
  tamanoBytes: number;
  hojas: string[];
  ordenes: OrdenServicio[];
  tecnicos: Tecnico[];
  tarifas: TarifaItem[];
  pedidos: PedidoComponente[];
  advertencias: AdvertenciaImportacion[];
  resumen: ResumenParseo;
}

/** Registro histórico de una importación confirmada. */
export interface ImportBatch {
  id: string;
  archivo: string;
  importadoEn: string;
  hojas: string[];
  ordenesImportadas: number;
  ordenesOmitidas: number;
  tecnicosImportados: number;
  tarifasImportadas: number;
  pedidosImportados: number;
  advertencias: number;
}

/** Comparación entre lo parseado y lo que ya existe en localStorage. */
export interface PlanImportacion {
  resultado: ResultadoParseo;
  ordenesNuevas: OrdenServicio[];
  ordenesDuplicadas: { orden: OrdenServicio; motivo: string }[];
  ordenesRevision: OrdenServicio[];
  clientesEstimados: number;
  tecnicosNuevos: Tecnico[];
  tarifasNuevas: TarifaItem[];
  pedidosNuevos: PedidoComponente[];
}
