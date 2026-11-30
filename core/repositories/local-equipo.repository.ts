import {
  combinarTiposEquipo,
  esCategoriaEquipo,
  normalizarIdTipoEquipo,
  TIPOS_EQUIPO_BASE,
  type CategoriaEquipo,
  type TipoEquipo,
} from "../domain/equipo";
import { escribirJson, leerJson } from "./almacen";
import type { EquipoRepository } from "./equipo.repository";

export const CLAVE_EQUIPOS = "compmaster_equipos_v1";
export const EVENTO_EQUIPOS = "compmaster:equipos";

function normalizarTipoEquipo(crudo: unknown): TipoEquipo | null {
  if (!crudo || typeof crudo !== "object") return null;
  const registro = crudo as Record<string, unknown>;
  const etiqueta = typeof registro.etiqueta === "string" ? registro.etiqueta.trim() : "";
  if (!etiqueta) return null;

  const id =
    typeof registro.id === "string" && registro.id.trim()
      ? normalizarIdTipoEquipo(registro.id)
      : normalizarIdTipoEquipo(etiqueta);
  if (!id) return null;

  const categoria: CategoriaEquipo = esCategoriaEquipo(registro.categoria)
    ? registro.categoria
    : "GENERAL";

  return { id, etiqueta, categoria, esBase: false };
}

function leerPersonalizados(): TipoEquipo[] {
  if (typeof window === "undefined") return [];
  const crudos = leerJson<unknown[]>(CLAVE_EQUIPOS) ?? [];
  return crudos.flatMap((crudo) => {
    const tipo = normalizarTipoEquipo(crudo);
    return tipo ? [tipo] : [];
  });
}

function escribirPersonalizados(tipos: readonly TipoEquipo[]): void {
  if (typeof window === "undefined") {
    throw new Error("localStorage no está disponible en el servidor.");
  }
  escribirJson(CLAVE_EQUIPOS, tipos);
  window.dispatchEvent(new Event(EVENTO_EQUIPOS));
}

export class LocalEquipoRepository implements EquipoRepository {
  async getAll(): Promise<TipoEquipo[]> {
    return combinarTiposEquipo(leerPersonalizados());
  }

  async crear(datos: { etiqueta: string; categoria: CategoriaEquipo }): Promise<TipoEquipo> {
    const etiqueta = datos.etiqueta.trim().replace(/\s+/g, " ");
    if (etiqueta.length < 2) {
      throw new Error("Escriba un nombre de tipo de equipo (mínimo 2 caracteres).");
    }

    const personalizados = leerPersonalizados();
    const existente = [...TIPOS_EQUIPO_BASE, ...personalizados].find(
      (tipo) => tipo.etiqueta.toLowerCase() === etiqueta.toLowerCase(),
    );
    if (existente) return existente;

    const baseId = normalizarIdTipoEquipo(etiqueta) || "EQUIPO";
    const usados = new Set(
      [...TIPOS_EQUIPO_BASE, ...personalizados].map((tipo) => tipo.id),
    );
    let id = baseId;
    let sufijo = 2;
    while (usados.has(id)) {
      id = `${baseId}_${sufijo}`;
      sufijo += 1;
    }

    const tipo: TipoEquipo = {
      id,
      etiqueta,
      categoria: esCategoriaEquipo(datos.categoria) ? datos.categoria : "GENERAL",
      esBase: false,
    };
    personalizados.push(tipo);
    escribirPersonalizados(personalizados);
    return tipo;
  }

  async guardarMuchos(tipos: TipoEquipo[]): Promise<number> {
    const personalizados = leerPersonalizados();
    let guardados = 0;
    for (const crudo of tipos) {
      const tipo = normalizarTipoEquipo(crudo);
      if (!tipo) continue;
      const indice = personalizados.findIndex((actual) => actual.id === tipo.id);
      if (indice >= 0) personalizados[indice] = tipo;
      else personalizados.push(tipo);
      guardados += 1;
    }
    escribirPersonalizados(personalizados);
    return guardados;
  }
}

/** Singleton consumido por la UI; se reemplaza por Supabase sin tocar componentes. */
export const equipoRepository: EquipoRepository = new LocalEquipoRepository();
