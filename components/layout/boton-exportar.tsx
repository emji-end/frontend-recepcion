"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2 } from "lucide-react";

import { cn } from "@/components/ui/utils";
import { clienteRepository } from "@/core/repositories/local-cliente.repository";
import { equipoRepository } from "@/core/repositories/local-equipo.repository";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { pedidoRepository } from "@/core/repositories/local-pedido.repository";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { tecnicoRepository } from "@/core/repositories/local-tecnico.repository";
import {
  exportarReporteCompleto,
  nombreReporte,
} from "@/modules/reportes/utils/exportar-excel";

type Aviso = { tipo: "ok" | "error"; texto: string };

interface BotonExportarProps {
  className?: string;
  /** Oculta el texto (útil en barras estrechas). */
  soloIcono?: boolean;
}

/**
 * Exporta el libro Excel completo (órdenes, resumen, clientes, técnicos,
 * pedidos y tarifario). Vive en el sidebar → Reportes.
 */
export function BotonExportar({ className, soloIcono = false }: BotonExportarProps) {
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  async function exportar(): Promise<void> {
    setExportando(true);
    try {
      const [ordenes, tecnicos, tarifas, pedidos, clientes, equipos] = await Promise.all([
        ordenRepository.getAll(),
        tecnicoRepository.getAll(),
        tarifaRepository.getAll(),
        pedidoRepository.getAll(),
        clienteRepository.getAll(),
        equipoRepository.getAll(),
      ]);
      await exportarReporteCompleto({
        ordenes,
        tecnicos,
        tarifas,
        pedidos,
        clientes,
        equipos,
      });
      setAviso({
        tipo: "ok",
        texto: `${nombreReporte()} generado con ${ordenes.length} órdenes.`,
      });
    } catch (problema) {
      setAviso({
        tipo: "error",
        texto:
          problema instanceof Error ? problema.message : "No se pudo generar el reporte.",
      });
    } finally {
      setExportando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void exportar()}
        disabled={exportando}
        title="Descargar reporte completo en Excel"
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50",
          className,
        )}
      >
        {exportando ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <FileSpreadsheet className="size-4" aria-hidden />
        )}
        {soloIcono ? null : (
          <span>{exportando ? "Generando…" : "Exportar Excel"}</span>
        )}
      </button>

      {aviso ? (
        <div
          role="status"
          className={cn(
            "fixed bottom-4 right-4 z-[70] flex max-w-sm items-start gap-2 rounded-lg border px-3 py-2 text-xs shadow-lg",
            aviso.tipo === "ok"
              ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-200"
              : "border-red-500/40 bg-red-950/90 text-red-200",
          )}
        >
          {aviso.tipo === "ok" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <span>{aviso.texto}</span>
        </div>
      ) : null}
    </>
  );
}
