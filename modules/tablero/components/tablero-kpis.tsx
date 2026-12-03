"use client";

import {
  Activity,
  AlertTriangle,
  Banknote,
  ClipboardCheck,
  PackageCheck,
  TrendingUp,
  Wrench,
} from "lucide-react";

import { formatearBs } from "@/core/domain/orden";
import { Kpi } from "@/modules/tablero/components/tablero-kpi";
import type { ResumenTablero } from "@/modules/tablero/utils/resumen";

export function TableroKpis({ resumen }: { resumen: ResumenTablero }) {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Órdenes activas" valor={String(resumen.activos)} detalle="En taller" icono={Wrench} />
        <Kpi etiqueta="En diagnóstico" valor={String(resumen.enDiagnostico)} detalle="Evaluación" icono={Activity} tono="sky" />
        <Kpi etiqueta="En QA" valor={String(resumen.enQa)} detalle="Verificación" icono={ClipboardCheck} tono="cyan" />
        <Kpi etiqueta="Listos para entregar" valor={String(resumen.listos)} detalle="Esperando cliente" icono={PackageCheck} tono="emerald" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi etiqueta="Retrasadas" valor={String(resumen.retrasadas)} detalle="SLA vencido o +24 h" icono={AlertTriangle} tono="red" />
        <Kpi etiqueta="Sin solución" valor={String(resumen.sinSolucion)} detalle="Cerradas sin reparación" icono={Activity} />
        <Kpi etiqueta="Ingresos aprobados" valor={formatearBs(resumen.ingresos)} detalle={`Cobrado: ${formatearBs(resumen.cobrado)}`} icono={TrendingUp} tono="emerald" />
        <Kpi etiqueta="Saldo pendiente" valor={formatearBs(resumen.saldo)} detalle="Total - anticipo - cobrado" icono={Banknote} tono="amber" />
      </div>
    </>
  );
}
