"use client";

import { DatabaseBackup, Download, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { PlanImportacion } from "@/core/domain/importacion";
import { descargarJson } from "@/core/repositories/almacen";
import { ImportarDatoResumen } from "@/modules/importacion/components/importar-dato-resumen";
import { ImportarSeccionToggle } from "@/modules/importacion/components/importar-seccion-toggle";
import type {
  ClaveSeccion,
  Fase,
  SeccionesImportacion,
} from "@/modules/importacion/hooks/use-importar";

interface ImportarSimulacionProps {
  plan: PlanImportacion;
  fase: Fase;
  secciones: SeccionesImportacion;
  onCambioSeccion: (clave: ClaveSeccion, valor: boolean) => void;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}

export function ImportarSimulacion({
  plan,
  fase,
  secciones,
  onCambioSeccion,
  onCancelar,
  onConfirmar,
}: ImportarSimulacionProps) {
  const revisables = plan.ordenesRevision.length;

  return (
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
          <ImportarDatoResumen etiqueta="Órdenes nuevas" valor={plan.ordenesNuevas.length} tono="ok" />
          <ImportarDatoResumen
            etiqueta="Órdenes duplicadas"
            valor={plan.ordenesDuplicadas.length}
            detalle="Se omiten (idempotencia)"
          />
          <ImportarDatoResumen
            etiqueta="Requieren revisión"
            valor={revisables}
            detalle="Fechas, estados o datos incompletos"
            tono="warn"
          />
          <ImportarDatoResumen
            etiqueta="Clientes estimados"
            valor={plan.clientesEstimados}
            detalle="Derivados de las órdenes"
          />
          <ImportarDatoResumen etiqueta="Técnicos nuevos" valor={plan.tecnicosNuevos.length} />
          <ImportarDatoResumen etiqueta="Tarifas nuevas" valor={plan.tarifasNuevas.length} />
          <ImportarDatoResumen etiqueta="Pedidos nuevos" valor={plan.pedidosNuevos.length} />
          <ImportarDatoResumen
            etiqueta="Advertencias"
            valor={plan.resultado.advertencias.length}
            tono="warn"
          />
        </div>

        <div className="grid gap-2 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <ImportarSeccionToggle
            etiqueta="Importar órdenes"
            cantidad={plan.ordenesNuevas.length}
            activo={secciones.ordenes}
            onCambio={(valor) => onCambioSeccion("ordenes", valor)}
          />
          <ImportarSeccionToggle
            etiqueta="Importar técnicos"
            cantidad={plan.tecnicosNuevos.length}
            activo={secciones.tecnicos}
            onCambio={(valor) => onCambioSeccion("tecnicos", valor)}
          />
          <ImportarSeccionToggle
            etiqueta="Importar tarifario"
            cantidad={plan.tarifasNuevas.length}
            activo={secciones.tarifas}
            onCambio={(valor) => onCambioSeccion("tarifas", valor)}
          />
          <ImportarSeccionToggle
            etiqueta="Importar pedidos"
            cantidad={plan.pedidosNuevos.length}
            activo={secciones.pedidos}
            onCambio={(valor) => onCambioSeccion("pedidos", valor)}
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
              onClick={onCancelar}
              disabled={fase === "importando"}
            >
              Cancelar
            </Button>
            <Button onClick={() => void onConfirmar()} disabled={fase !== "listo"}>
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
  );
}
