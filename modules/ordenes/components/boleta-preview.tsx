"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/utils";
import { formatearBs, type ItemServicio, type OrdenServicio } from "@/core/domain/orden";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface BoletaPreviewProps {
  orden: OrdenServicio;
  /** Ítems en edición; si no se entregan se usan los guardados en la orden. */
  items?: readonly ItemServicio[];
  /** Concepto que se está escribiendo en el cotizador. */
  borrador?: { item: ItemServicio } | null;
  className?: string;
}

/** Boleta en vivo: se actualiza con la orden y con el borrador del cotizador. */
export function BoletaPreview({ orden, items, borrador, className }: BoletaPreviewProps) {
  const itemsFuente = items ?? orden.items;
  const itemsEnBoleta = itemsFuente.some((i) => i.aprobado)
    ? itemsFuente.filter((i) => i.aprobado)
    : itemsFuente;
  const totalBoletaEnVivo =
    itemsEnBoleta.reduce((acc, i) => acc + i.precioBs, 0) + (borrador?.item.precioBs ?? 0);

  return (
    <div className={cn("rounded-xl border border-zinc-800 bg-zinc-950/80 p-4", className)}>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">Boleta en vivo</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => window.print()}
          className="h-8 gap-1.5 border-zinc-800 bg-zinc-900 px-3 text-xs"
        >
          <Printer className="size-3.5 text-emerald-400" />
          Imprimir
        </Button>
      </div>

      <div className="border-2 border-blue-600 bg-white p-3 text-zinc-900 shadow-md">
        {/* Encabezado */}
        <div className="grid grid-cols-12 items-center gap-1.5 border-b-2 border-blue-600 pb-2">
          <div className="col-span-5">
            <p className="text-sm font-extrabold tracking-tight text-purple-900">
              COMP<span className="text-sky-700">MASTER</span>
            </p>
            <p className="text-[8px] font-semibold tracking-wider text-zinc-700">
              VENTA Y SOPORTE TÉCNICO
            </p>
          </div>
          <div className="col-span-7">
            <div className="grid grid-cols-2 text-center text-[8px] font-semibold text-zinc-800">
              <span>N° Servicio</span>
              <span>Fecha recepción</span>
            </div>
            <div className="mt-0.5 grid grid-cols-2 border border-blue-600">
              <div className="border-r border-blue-600 px-1 py-0.5 text-center font-mono text-[10px] font-bold">
                {orden.numeroServicio || orden.id.slice(0, 6).toUpperCase()}
              </div>
              <div className="truncate px-1 py-0.5 text-center text-[9px]">
                {orden.fechaRecepcion ? formatearFechaHora(orden.fechaRecepcion) : "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Datos */}
        <div className="mt-1.5 border border-blue-600 text-[10px]">
          <div className="grid grid-cols-12 border-b border-blue-600">
            <div className="col-span-3 border-r border-blue-600 px-1.5 py-1 text-[9px] font-medium">
              F/H entrega
            </div>
            <div className="col-span-3 truncate border-r border-blue-600 px-1.5 py-1 text-[9px]">
              {orden.fechaEntregaEstimada ? formatearFechaHora(orden.fechaEntregaEstimada) : ""}
            </div>
            <div className="col-span-3 border-r border-blue-600 px-1.5 py-1 text-[9px] font-medium">
              F/H rev. diag.
            </div>
            <div className="col-span-3 truncate px-1.5 py-1 text-[9px]">
              {orden.actualizadoEn ? formatearFechaHora(orden.actualizadoEn) : ""}
            </div>
          </div>
          <div className="grid grid-cols-12 border-b-2 border-purple-700">
            <div className="col-span-3 border-r border-blue-600 px-1.5 py-1 text-[9px] font-semibold">
              Cliente
            </div>
            <div className="col-span-9 truncate px-1.5 py-1 font-medium">
              {orden.clienteNombre || ""}
            </div>
          </div>
          <div className="grid grid-cols-12">
            <div className="col-span-3 border-r border-blue-600 px-1.5 py-1 text-[9px] font-semibold">
              Celular
            </div>
            <div className="col-span-9 px-1.5 py-1">{orden.clienteCelular || ""}</div>
          </div>
        </div>

        {/* Reporte */}
        <div className="mt-2 bg-blue-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
          Reporte del problema
        </div>
        <div className="min-h-11 border-x border-b border-blue-600 px-2 py-1.5 text-[10px]">
          {orden.reporteProblema || "Sin reporte registrado."}
        </div>

        {/* Diagnóstico + Cotización */}
        <div className="mt-2 bg-blue-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
          Diagnóstico, observaciones y cotización
        </div>
        <div className="space-y-1.5 border-x border-b border-blue-600 px-2 py-1.5 text-[10px]">
          {orden.diagnosticoObservaciones && <p>{orden.diagnosticoObservaciones}</p>}

          {itemsEnBoleta.length === 0 && !borrador ? (
            <p className="text-zinc-500">Sin conceptos cotizados aún.</p>
          ) : (
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr className="border-b border-blue-300 text-left text-[9px] text-zinc-700">
                  <th className="py-0.5 pr-1">Detalle / Servicio</th>
                  <th className="py-0.5 text-right">Precio</th>
                </tr>
              </thead>
              <tbody>
                {itemsEnBoleta.map((item) => (
                  <tr key={item.id} className="border-b border-zinc-200 last:border-0">
                    <td className="py-1 pr-1 leading-tight">
                      {item.descripcion}
                      {!item.aprobado && (
                        <span className="ml-1 text-[8px] text-zinc-500">(Pend.)</span>
                      )}
                    </td>
                    <td className="py-1 text-right font-mono font-medium">
                      {formatearBs(item.precioBs)}
                    </td>
                  </tr>
                ))}
                {borrador && (
                  <tr className="bg-blue-50/70 italic text-zinc-700">
                    <td className="py-1 pr-1">
                      {borrador.item.descripcion}{" "}
                      <span className="not-italic text-[8px] text-blue-700">(escribiendo)</span>
                    </td>
                    <td className="py-1 text-right font-mono">
                      {formatearBs(borrador.item.precioBs)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pie */}
        <div className="mt-1.5 border border-blue-600 text-[10px]">
          <div className="grid grid-cols-12 border-b border-blue-600">
            <div className="col-span-3 border-r border-blue-600 px-1.5 py-1 text-[9px] font-bold uppercase">
              Técnicos
            </div>
            <div className="col-span-9 truncate px-1.5 py-1">
              {orden.tecnicos.join(", ") || orden.tecnicoAsignado}
            </div>
          </div>
          <div className="grid grid-cols-12">
            <div className="col-span-2 border-r border-blue-600 px-1.5 py-1 text-[9px] font-bold uppercase">
              SUC
            </div>
            <div className="col-span-4 truncate border-r border-blue-600 px-1.5 py-1 text-center text-[9px] font-semibold uppercase">
              {orden.sucursal || "CENTRAL"}
            </div>
            <div className="col-span-2 border-r border-blue-600 px-1.5 py-1 text-center text-[9px] font-bold uppercase">
              Total
            </div>
            <div className="col-span-4 px-1.5 py-1 font-mono text-[10px] font-bold">
              Bs. {formatearBs(totalBoletaEnVivo)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
