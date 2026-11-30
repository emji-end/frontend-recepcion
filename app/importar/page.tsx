"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/components/ui/utils";
import type { ImportBatch, PlanImportacion } from "@/core/domain/importacion";
import { META_ROL, puedeImportar } from "@/core/domain/usuario";
import { importacionRepository } from "@/core/repositories/local-importacion.repository";
import {
  asegurarEsquema,
  crearRespaldoCompleto,
  descargarJson,
  nuevoId,
  restaurarRespaldo,
} from "@/core/repositories/almacen";
import { formatearFechaHora } from "@/core/utils/tiempos";
import { aplicarImportacion } from "@/modules/importacion/utils/importar";
import { useRol } from "@/modules/taller/hooks/use-rol";

type Fase = "inicio" | "analizando" | "listo" | "importando" | "hecho";

export default function ImportarPage() {
  const rol = useRol();
  const permitido = puedeImportar(rol);
  const [fase, setFase] = useState<Fase>("inicio");
  const [plan, setPlan] = useState<PlanImportacion | null>(null);
  const [lote, setLote] = useState<ImportBatch | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lotes, setLotes] = useState<ImportBatch[]>([]);
  const [secciones, setSecciones] = useState({
    ordenes: true,
    tecnicos: true,
    tarifas: true,
    pedidos: true,
  });
  const archivoRef = useRef<HTMLInputElement>(null);
  const respaldoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    asegurarEsquema();
    void importacionRepository.getAll().then(setLotes);
  }, []);

  if (!permitido) {
    return (
      <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-8 text-center">
        <Lock className="mx-auto size-8 text-red-400" aria-hidden />
        <h1 className="text-lg font-semibold text-zinc-100">Importación restringida</h1>
        <p className="text-sm text-zinc-400">
          Solo el encargado puede importar los Excel históricos. Cambie el modo a “Encargado” en la
          barra superior.
        </p>
        <p className="text-xs text-zinc-500">Modo actual: {META_ROL[rol].etiqueta}</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/">Volver al tablero</Link>
        </Button>
      </div>
    );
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

  const revisables = plan?.ordenesRevision.length ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300"
          >
            ← Volver al tablero
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            <FileSpreadsheet className="size-5 text-emerald-400" aria-hidden />
            Importar Excel histórico
          </h1>
          <p className="text-xs text-zinc-500">
            Simulación previa obligatoria. No se guarda nada hasta confirmar. Los datos actuales se
            conservan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning">
            <ShieldCheck className="size-3" aria-hidden />
            Modo: {META_ROL[rol].etiqueta}
          </Badge>
          <Button variant="outline" size="sm" onClick={descargarRespaldo}>
            <Download aria-hidden />
            Respaldo JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => respaldoRef.current?.click()}>
            <RotateCcw aria-hidden />
            Restaurar
          </Button>
          <input
            ref={respaldoRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(evento) => {
              const archivo = evento.target.files?.[0];
              if (archivo) void restaurarArchivo(archivo);
              evento.target.value = "";
            }}
          />
        </div>
      </div>

      {error ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}

      {fase === "inicio" || fase === "analizando" ? (
        <Card>
          <CardHeader>
            <CardTitle>Seleccionar archivo</CardTitle>
            <CardDescription>
              Acepta RECEPCION CAMACHO COMPMASTER…xlsx, Reporte_COMPMASTER…xlsx o cualquier archivo
              con las hojas de registro, técnicos, tarifario y pedidos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/40 px-6 py-12 text-center transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/[0.03]",
                fase === "analizando" && "pointer-events-none opacity-60",
              )}
            >
              <input
                ref={archivoRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(evento) => {
                  const archivo = evento.target.files?.[0];
                  if (archivo) void analizarArchivo(archivo);
                  evento.target.value = "";
                }}
              />
              {fase === "analizando" ? (
                <>
                  <Loader2 className="size-8 animate-spin text-emerald-400" aria-hidden />
                  <span className="text-sm text-zinc-300">Leyendo hojas y validando datos…</span>
                  <span className="text-xs text-zinc-500">Puede tardar unos segundos.</span>
                </>
              ) : (
                <>
                  <Upload className="size-8 text-emerald-400" aria-hidden />
                  <span className="text-sm font-medium text-zinc-200">
                    Haga clic para elegir el Excel
                  </span>
                  <span className="text-xs text-zinc-500">.xlsx — no se modifica el archivo</span>
                </>
              )}
            </label>

            <div className="mt-4 grid gap-2 text-[11px] text-zinc-500 sm:grid-cols-2">
              <p>• Órdenes: conserva N° original, fechas, montos, técnico y estado de la fuente.</p>
              <p>• Clientes: se registran en el maestro al confirmar (celular normalizado + nombre).</p>
              <p>• Técnicos y tarifario: se cargan desde sus hojas.</p>
              <p>• Pedidos: se asocian al ticket solo si coincide exactamente.</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {plan && (fase === "listo" || fase === "importando" || fase === "hecho") ? (
        <>
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Simulación (dry run)</CardTitle>
                <CardDescription>
                  {plan.resultado.archivo} · {Math.round(plan.resultado.tamanoBytes / 1024)} KB ·{" "}
                  {plan.resultado.hojas.length} hojas
                </CardDescription>
              </div>
              <Badge variant="info">
                {fase === "hecho" ? "Importación confirmada" : "Nada guardado todavía"}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  descargarJson(`importacion_${plan.resultado.archivo}.json`, {
                    archivo: plan.resultado.archivo,
                    generadoEn: new Date().toISOString(),
                    resumen: plan.resultado.resumen,
                    omitidas: plan.ordenesDuplicadas.map(({ orden, motivo }) => ({
                      numeroServicio: orden.numeroServicio,
                      cliente: orden.clienteNombre,
                      motivo,
                    })),
                    revision: plan.ordenesRevision.map((orden) => ({
                      numeroServicio: orden.numeroServicio,
                      cliente: orden.clienteNombre,
                      motivos: orden.motivosRevision,
                    })),
                    advertencias: plan.resultado.advertencias,
                  })
                }
              >
                <Download aria-hidden />
                Reporte
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <DatoResumen etiqueta="Órdenes nuevas" valor={plan.ordenesNuevas.length} tono="ok" />
                <DatoResumen
                  etiqueta="Órdenes duplicadas"
                  valor={plan.ordenesDuplicadas.length}
                  detalle="Se omiten (idempotencia)"
                />
                <DatoResumen
                  etiqueta="Requieren revisión"
                  valor={revisables}
                  detalle="Fechas, estados o datos incompletos"
                  tono="warn"
                />
                <DatoResumen
                  etiqueta="Clientes estimados"
                  valor={plan.clientesEstimados}
                  detalle="Derivados de las órdenes"
                />
                <DatoResumen etiqueta="Técnicos nuevos" valor={plan.tecnicosNuevos.length} />
                <DatoResumen etiqueta="Tarifas nuevas" valor={plan.tarifasNuevas.length} />
                <DatoResumen etiqueta="Pedidos nuevos" valor={plan.pedidosNuevos.length} />
                <DatoResumen
                  etiqueta="Advertencias"
                  valor={plan.resultado.advertencias.length}
                  tono="warn"
                />
              </div>

              <div className="grid gap-2 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
                <Seccion
                  etiqueta="Importar órdenes"
                  cantidad={plan.ordenesNuevas.length}
                  activo={secciones.ordenes}
                  onCambio={(valor) => setSecciones((s) => ({ ...s, ordenes: valor }))}
                />
                <Seccion
                  etiqueta="Importar técnicos"
                  cantidad={plan.tecnicosNuevos.length}
                  activo={secciones.tecnicos}
                  onCambio={(valor) => setSecciones((s) => ({ ...s, tecnicos: valor }))}
                />
                <Seccion
                  etiqueta="Importar tarifario"
                  cantidad={plan.tarifasNuevas.length}
                  activo={secciones.tarifas}
                  onCambio={(valor) => setSecciones((s) => ({ ...s, tarifas: valor }))}
                />
                <Seccion
                  etiqueta="Importar pedidos"
                  cantidad={plan.pedidosNuevos.length}
                  activo={secciones.pedidos}
                  onCambio={(valor) => setSecciones((s) => ({ ...s, pedidos: valor }))}
                />
              </div>

              {plan.resultado.advertencias.length > 0 ? (
                <details className="rounded-lg border border-zinc-800 bg-zinc-950/40">
                  <summary className="cursor-pointer px-3 py-2 text-xs text-amber-300">
                    Ver advertencias ({plan.resultado.advertencias.length})
                  </summary>
                  <ul className="max-h-56 space-y-1 overflow-y-auto border-t border-zinc-800 px-3 py-2 text-[11px] text-zinc-400">
                    {plan.resultado.advertencias.slice(0, 100).map((aviso, indice) => (
                      <li key={`${aviso.hoja}-${aviso.fila}-${indice}`}>
                        <span className="text-zinc-500">
                          [{aviso.hoja} · fila {aviso.fila}]
                        </span>{" "}
                        {aviso.mensaje}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}

              {plan.ordenesDuplicadas.length > 0 ? (
                <details className="rounded-lg border border-zinc-800 bg-zinc-950/40">
                  <summary className="cursor-pointer px-3 py-2 text-xs text-zinc-400">
                    Duplicados omitidos ({plan.ordenesDuplicadas.length})
                  </summary>
                  <ul className="max-h-48 space-y-1 overflow-y-auto border-t border-zinc-800 px-3 py-2 text-[11px] text-zinc-500">
                    {plan.ordenesDuplicadas.slice(0, 100).map(({ orden, motivo }) => (
                      <li key={orden.id}>
                        {orden.numeroServicio} · {orden.clienteNombre} — {motivo}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}

              <div className="flex flex-col-reverse gap-2 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-zinc-500">
                  Se guardará la procedencia (archivo, hoja, fila, lote) en cada registro.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPlan(null);
                      setFase("inicio");
                    }}
                    disabled={fase === "importando"}
                  >
                    Cancelar
                  </Button>
                  <Button onClick={() => void confirmar()} disabled={fase !== "listo"}>
                    {fase === "importando" ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <DatabaseBackup aria-hidden />
                    )}
                    {fase === "importando" ? "Importando…" : "Confirmar importación"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {lote ? (
            <Card className="border-emerald-500/30 bg-emerald-500/[0.04]">
              <CardHeader>
                <CardTitle>
                  <CheckCircle2 className="size-4 text-emerald-400" aria-hidden />
                  Importación completada
                </CardTitle>
                <CardDescription>
                  Lote {lote.id} · {formatearFechaHora(lote.importadoEn)}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                <span>Órdenes: {lote.ordenesImportadas}</span>
                <span>Omitidas: {lote.ordenesOmitidas}</span>
                <span>Técnicos: {lote.tecnicosImportados}</span>
                <span>Tarifas: {lote.tarifasImportadas}</span>
                <span>Pedidos: {lote.pedidosImportados}</span>
                <Button asChild size="sm" variant="outline" className="ml-auto">
                  <Link href="/">
                    Ver tablero <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            <RefreshCw className="size-4 text-zinc-400" aria-hidden />
            Historial de importaciones
          </CardTitle>
          <CardDescription>
            Se guardan los últimos 100 lotes. La misma fila de origen no se vuelve a importar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {lotes.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin importaciones registradas todavía.</p>
          ) : (
            <ul className="divide-y divide-zinc-800/70 text-xs">
              {lotes.map((registro) => (
                <li key={registro.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <span className="text-zinc-300">{registro.archivo}</span>
                  <span className="text-zinc-500">{formatearFechaHora(registro.importadoEn)}</span>
                  <span className="text-emerald-400">{registro.ordenesImportadas} órdenes</span>
                  <span className="text-zinc-500">{registro.ordenesOmitidas} omitidas</span>
                  <span className="text-zinc-600">{registro.advertencias} advertencias</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {plan ? (
        <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
          <AlertTriangle className="size-3" aria-hidden />
          Los registros con revisión se importan marcados; no se descartan ni se corrigen solos.
          Descargue el respaldo JSON antes de una importación grande.
        </p>
      ) : null}
    </div>
  );
}

function DatoResumen({
  etiqueta,
  valor,
  detalle,
  tono = "normal",
}: {
  etiqueta: string;
  valor: number;
  detalle?: string;
  tono?: "normal" | "ok" | "warn";
}) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-bold tabular-nums",
          tono === "ok" ? "text-emerald-400" : tono === "warn" ? "text-amber-400" : "text-zinc-100",
        )}
      >
        {valor}
      </p>
      {detalle ? <p className="text-[10px] text-zinc-500">{detalle}</p> : null}
    </div>
  );
}

function Seccion({
  etiqueta,
  cantidad,
  activo,
  onCambio,
}: {
  etiqueta: string;
  cantidad: number;
  activo: boolean;
  onCambio: (valor: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
      <Checkbox checked={activo} onCheckedChange={onCambio} aria-label={etiqueta} />
      <span>{etiqueta}</span>
      <span className="text-zinc-500">({cantidad})</span>
    </label>
  );
}
