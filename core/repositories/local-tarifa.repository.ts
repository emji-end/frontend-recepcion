import type { TarifaItem } from "../domain/tarifario";
import { escribirJson, leerJson, nuevoId } from "./almacen";

const CLAVE = "compmaster_tarifario_v1";

function normalizarItem(crudo: unknown): TarifaItem | null {
  if (!crudo || typeof crudo !== "object") return null;
  const item = crudo as Record<string, unknown>;
  if (typeof item.nombre !== "string" || !item.nombre.trim()) return null;

  const numero = (valor: unknown): number | null =>
    typeof valor === "number" && Number.isFinite(valor) ? valor : null;

  return {
    id: typeof item.id === "string" ? item.id : nuevoId("tar"),
    categoria: typeof item.categoria === "string" ? item.categoria : "Otros",
    subcategoria: typeof item.subcategoria === "string" ? item.subcategoria : "",
    nombre: item.nombre.trim(),
    precioMin: numero(item.precioMin),
    precioMax: numero(item.precioMax),
    precioReferencial: numero(item.precioReferencial),
    precioCobrado: numero(item.precioCobrado),
    notas: typeof item.notas === "string" ? item.notas : "",
    activo: item.activo !== false,
    origen:
      item.origen && typeof item.origen === "object"
        ? (item.origen as TarifaItem["origen"])
        : undefined,
  };
}

export class LocalTarifaRepository {
  async getAll(): Promise<TarifaItem[]> {
    const crudos = leerJson<unknown[]>(CLAVE) ?? [];
    return crudos.flatMap((crudo) => {
      const item = normalizarItem(crudo);
      return item ? [item] : [];
    });
  }

  async saveMany(items: TarifaItem[]): Promise<{ creados: number; actualizados: number }> {
    const actuales = await this.getAll();
    let creados = 0;
    let actualizados = 0;

    for (const item of items) {
      const normalizado = normalizarItem(item);
      if (!normalizado) continue;
      const indice = actuales.findIndex(
        (actual) =>
          actual.id === normalizado.id ||
          (actual.nombre === normalizado.nombre &&
            actual.categoria === normalizado.categoria &&
            actual.subcategoria === normalizado.subcategoria),
      );
      if (indice >= 0) {
        actuales[indice] = { ...normalizado, id: actuales[indice].id };
        actualizados += 1;
      } else {
        actuales.push(normalizado);
        creados += 1;
      }
    }

    escribirJson(CLAVE, actuales);
    return { creados, actualizados };
  }

  async crear(datos: Omit<TarifaItem, "id">): Promise<TarifaItem> {
    const item: TarifaItem = { ...datos, id: nuevoId("tar") };
    await this.saveMany([item]);
    return item;
  }

  async actualizar(id: string, cambios: Partial<TarifaItem>): Promise<TarifaItem | null> {
    const actuales = await this.getAll();
    const indice = actuales.findIndex((item) => item.id === id);
    if (indice < 0) return null;
    actuales[indice] = { ...actuales[indice], ...cambios, id };
    escribirJson(CLAVE, actuales);
    return actuales[indice];
  }

  async eliminar(id: string): Promise<void> {
    const actuales = (await this.getAll()).filter((item) => item.id !== id);
    escribirJson(CLAVE, actuales);
  }
}

export const tarifaRepository = new LocalTarifaRepository();
