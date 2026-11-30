/**
 * Utilidades de almacenamiento local compartidas.
 * Centraliza el versionado del esquema, el respaldo/restauración y la
 * enumeración de claves de COMPMASTER (para migrar luego a Supabase).
 */

export const CLAVE_META = "compmaster_meta_v1";
export const CLAVE_RESPALDO = "compmaster_respaldo_v1";
export const VERSION_ESQUEMA = 3;

export const CLAVES_APP = [
  "compmaster_ordenes_v1",
  "compmaster_clientes_v1",
  "compmaster_equipos_v1",
  "compmaster_tecnicos_v1",
  "compmaster_tarifario_v1",
  "compmaster_pedidos_v1",
  "compmaster_importaciones_v1",
  "compmaster_rol_v1",
  "compmaster_usuario_v1",
  CLAVE_META,
] as const;

export interface MetaAlmacen {
  schemaVersion: number;
  creadoEn: string;
  actualizadoEn: string;
  ultimaImportacion?: string;
}

export function nuevoId(prefijo: string): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return `${prefijo}-${uuid}`;
}

export function leerJson<T>(clave: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const crudo = window.localStorage.getItem(clave);
    if (!crudo) return null;
    return JSON.parse(crudo) as T;
  } catch {
    return null;
  }
}

export function escribirJson(clave: string, valor: unknown): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(clave, JSON.stringify(valor));
}

export function asegurarEsquema(): void {
  if (typeof window === "undefined") return;
  const actual = leerJson<MetaAlmacen>(CLAVE_META);
  const ahora = new Date().toISOString();

  if (!actual || actual.schemaVersion !== VERSION_ESQUEMA) {
    // Respaldo del estado anterior antes de reescribir formato.
    respaldarAntesDeMigrar();
    escribirJson(CLAVE_META, {
      schemaVersion: VERSION_ESQUEMA,
      creadoEn: actual?.creadoEn ?? ahora,
      actualizadoEn: ahora,
      ultimaImportacion: actual?.ultimaImportacion,
    } satisfies MetaAlmacen);
  }
}

/**
 * Copia de seguridad interna (best-effort) del contenido previo.
 * Si excede ~1,2 MB se omite para no agotar la cuota de localStorage;
 * la interfaz ofrece la descarga manual del respaldo completo.
 */
export function respaldarAntesDeMigrar(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(CLAVE_RESPALDO)) return;
    const datos: Record<string, string> = {};
    let tamano = 0;
    for (const clave of CLAVES_APP) {
      const valor = window.localStorage.getItem(clave);
      if (valor) {
        datos[clave] = valor;
        tamano += valor.length;
      }
    }
    if (tamano === 0 || tamano > 1_200_000) return;
    window.localStorage.setItem(
      CLAVE_RESPALDO,
      JSON.stringify({ creadoEn: new Date().toISOString(), datos }),
    );
  } catch {
    /* cuota llena: se ignora, existe respaldo descargable */
  }
}

export function crearRespaldoCompleto(): Record<string, unknown> {
  const datos: Record<string, unknown> = {};
  if (typeof window === "undefined") return datos;
  for (const clave of CLAVES_APP) {
    const crudo = window.localStorage.getItem(clave);
    if (!crudo) continue;
    try {
      datos[clave] = JSON.parse(crudo);
    } catch {
      datos[clave] = crudo;
    }
  }
  return {
    sistema: "COMPMASTER",
    versionEsquema: VERSION_ESQUEMA,
    generadoEn: new Date().toISOString(),
    datos,
  };
}

export function restaurarRespaldo(contenido: unknown): number {
  if (typeof window === "undefined") return 0;
  if (!contenido || typeof contenido !== "object") {
    throw new Error("El archivo de respaldo no tiene el formato esperado.");
  }
  const registro = contenido as Record<string, unknown>;
  const datos = registro.datos;
  if (!datos || typeof datos !== "object") {
    throw new Error("El respaldo no contiene el bloque 'datos'.");
  }

  let restauradas = 0;
  for (const [clave, valor] of Object.entries(datos as Record<string, unknown>)) {
    if (!clave.startsWith("compmaster_")) continue;
    window.localStorage.setItem(clave, JSON.stringify(valor));
    restauradas += 1;
  }
  window.dispatchEvent(new Event("compmaster:datos"));
  return restauradas;
}

export function descargarJson(nombreArchivo: string, contenido: unknown): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([JSON.stringify(contenido, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(url);
}
