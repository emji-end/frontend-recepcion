import type { Tecnico } from "../domain/tecnico";
import { normalizarNombreTecnico } from "../domain/tecnico";
import { escribirJson, leerJson, nuevoId } from "./almacen";

const CLAVE = "compmaster_tecnicos_v1";

function normalizarTecnico(crudo: unknown): Tecnico | null {
  if (!crudo || typeof crudo !== "object") return null;
  const t = crudo as Record<string, unknown>;
  if (typeof t.nombre !== "string" || !t.nombre.trim()) return null;

  return {
    id: typeof t.id === "string" ? t.id : nuevoId("tec"),
    nombre: t.nombre.trim(),
    nivel:
      t.nivel === "Básico" || t.nivel === "Intermedio" || t.nivel === "Avanzado"
        ? t.nivel
        : "",
    especialidad: typeof t.especialidad === "string" ? t.especialidad : "",
    sucursal: typeof t.sucursal === "string" ? t.sucursal : "",
    telefono: typeof t.telefono === "string" ? t.telefono : "",
    estado: t.estado === "Inactivo" ? "Inactivo" : "Activo",
    creadoDesdeOrdenes: t.creadoDesdeOrdenes === true,
    requiereRevision: t.requiereRevision === true,
    origen:
      t.origen && typeof t.origen === "object"
        ? (t.origen as Tecnico["origen"])
        : undefined,
  };
}

export class LocalTecnicoRepository {
  async getAll(): Promise<Tecnico[]> {
    const crudos = leerJson<unknown[]>(CLAVE) ?? [];
    return crudos.flatMap((crudo) => {
      const tecnico = normalizarTecnico(crudo);
      return tecnico ? [tecnico] : [];
    });
  }

  async saveMany(tecnicos: Tecnico[]): Promise<{ creados: number; actualizados: number }> {
    const actuales = await this.getAll();
    let creados = 0;
    let actualizados = 0;

    for (const tecnico of tecnicos) {
      const normalizado = normalizarTecnico(tecnico);
      if (!normalizado) continue;
      const indice = actuales.findIndex(
        (actual) =>
          actual.id === normalizado.id ||
          normalizarNombreTecnico(actual.nombre) === normalizarNombreTecnico(normalizado.nombre),
      );
      if (indice >= 0) {
        actuales[indice] = { ...actuales[indice], ...normalizado, id: actuales[indice].id };
        actualizados += 1;
      } else {
        actuales.push(normalizado);
        creados += 1;
      }
    }

    escribirJson(CLAVE, actuales);
    return { creados, actualizados };
  }

  async crear(datos: Omit<Tecnico, "id">): Promise<Tecnico> {
    const tecnico: Tecnico = { ...datos, id: nuevoId("tec") };
    await this.saveMany([tecnico]);
    return tecnico;
  }

  /** Asegura que un nombre aparezca en el maestro (sin duplicar por mayúsculas). */
  async asegurarNombre(nombre: string): Promise<Tecnico> {
    const limpio = nombre.trim();
    const actuales = await this.getAll();
    const existente = actuales.find(
      (t) => normalizarNombreTecnico(t.nombre) === normalizarNombreTecnico(limpio),
    );
    if (existente) return existente;

    const tecnico: Tecnico = {
      id: nuevoId("tec"),
      nombre: limpio,
      nivel: "",
      especialidad: "",
      sucursal: "",
      telefono: "",
      estado: "Activo",
      creadoDesdeOrdenes: true,
      requiereRevision: true,
    };
    await this.saveMany([tecnico]);
    return tecnico;
  }
}

export const tecnicoRepository = new LocalTecnicoRepository();
