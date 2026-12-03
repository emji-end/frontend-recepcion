"use client";

import { useEffect, useState } from "react";

import type { ImportBatch, PlanImportacion } from "@/core/domain/importacion";
import { importacionRepository } from "@/core/repositories/local-importacion.repository";
import {
  asegurarEsquema,
  crearRespaldoCompleto,
  descargarJson,
  nuevoId,
  restaurarRespaldo,
} from "@/core/repositories/almacen";
import { aplicarImportacion } from "@/modules/importacion/utils/importar";

export type Fase = "inicio" | "analizando" | "listo" | "importando" | "hecho";

export type ClaveSeccion = "ordenes" | "tecnicos" | "tarifas" | "pedidos";

export interface SeccionesImportacion {
  ordenes: boolean;
  tecnicos: boolean;
  tarifas: boolean;
  pedidos: boolean;
}

export interface UseImportarResultado {
  fase: Fase;
  plan: PlanImportacion | null;
  lote: ImportBatch | null;
  error: string | null;
  lotes: ImportBatch[];
  secciones: SeccionesImportacion;
  cambiarSeccion: (clave: ClaveSeccion, valor: boolean) => void;
  analizarArchivo: (archivo: File) => Promise<void>;
  confirmar: () => Promise<void>;
  cancelar: () => void;
  descargarRespaldo: () => void;
  restaurarArchivo: (archivo: File) => Promise<void>;
}

export function useImportar(): UseImportarResultado {
  const [fase, setFase] = useState<Fase>("inicio");
  const [plan, setPlan] = useState<PlanImportacion | null>(null);
  const [lote, setLote] = useState<ImportBatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lotes, setLotes] = useState<ImportBatch[]>([]);
  const [secciones, setSecciones] = useState<SeccionesImportacion>({
    ordenes: true,
    tecnicos: true,
    tarifas: true,
    pedidos: true,
  });

  useEffect(() => {
    asegurarEsquema();
    void importacionRepository.getAll().then(setLotes);
  }, []);

  function cambiarSeccion(clave: ClaveSeccion, valor: boolean): void {
    setSecciones((s) => ({ ...s, [clave]: valor }));
  }

  async function analizarArchivo(archivo: File): Promise<void> {
    setFase("analizando");
    setError(null);
    setPlan(null);
    setLote(null);
    try {
      const buffer = await archivo.arrayBuffer();
      const { parsearExcel } = await import("@/modules/importacion/utils/parsear-excel");
      const { planificarImportacion } = await import("@/modules/importacion/utils/importar");
      const resultado = parsearExcel(archivo.name, new Uint8Array(buffer), {
        lote: nuevoId("lote"),
        importadoEn: new Date().toISOString(),
      });
      const planificado = await planificarImportacion(resultado);
      setPlan(planificado);
      setFase("listo");
    } catch (problema) {
      setError(
        problema instanceof Error
          ? problema.message
          : "No se pudo leer el archivo. Verifique que sea un .xlsx válido.",
      );
      setFase("inicio");
    }
  }

  async function confirmar(): Promise<void> {
    if (!plan) return;
    setFase("importando");
    setError(null);
    try {
      const registrado = await aplicarImportacion(plan, secciones);
      setLote(registrado);
      setLotes(await importacionRepository.getAll());
      setFase("hecho");
    } catch (problema) {
      setError(
        problema instanceof Error
          ? problema.message
          : "No se pudo guardar la importación. Puede ser falta de espacio en localStorage.",
      );
      setFase("listo");
    }
  }

  function cancelar(): void {
    setPlan(null);
    setFase("inicio");
  }

  function descargarRespaldo(): void {
    descargarJson(
      `COMPMASTER_respaldo_${new Date().toISOString().slice(0, 10)}.json`,
      crearRespaldoCompleto(),
    );
  }

  async function restaurarArchivo(archivo: File): Promise<void> {
    try {
      const contenido: unknown = JSON.parse(await archivo.text());
      if (!window.confirm("Se reemplazarán los datos actuales por los del respaldo. ¿Continuar?")) {
        return;
      }
      const restauradas = restaurarRespaldo(contenido);
      window.alert(`Respaldo restaurado (${restauradas} colecciones). Se recargará la página.`);
      window.location.reload();
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "Respaldo inválido.");
    }
  }

  return {
    fase,
    plan,
    lote,
    error,
    lotes,
    secciones,
    cambiarSeccion,
    analizarArchivo,
    confirmar,
    cancelar,
    descargarRespaldo,
    restaurarArchivo,
  };
}
