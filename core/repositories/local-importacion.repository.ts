import type { ImportBatch } from "../domain/importacion";
import { escribirJson, leerJson } from "./almacen";

const CLAVE = "compmaster_importaciones_v1";

export class LocalImportacionRepository {
  async getAll(): Promise<ImportBatch[]> {
    return leerJson<ImportBatch[]>(CLAVE) ?? [];
  }

  async registrar(lote: ImportBatch): Promise<ImportBatch> {
    const actuales = await this.getAll();
    const siguiente = [lote, ...actuales].slice(0, 100);
    escribirJson(CLAVE, siguiente);
    return lote;
  }
}

export const importacionRepository = new LocalImportacionRepository();
