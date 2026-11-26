"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  Loader2,
  PackageCheck,
  Plus,
  RefreshCw,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { EstadoOrden } from "@/core/domain/estados";
import type { OrdenServicio } from "@/core/domain/orden";
import {
  EVENTO_ORDENES,
  ordenRepository,
} from "@/core/repositories/local-orden.repository";
import { calcularAlertaTiempo, estadoActualDe } from "@/core/utils/tiempos";
import { OrdenesTable } from "@/modules/seguimiento/components/ordenes-table";

interface Kpi {
  etiqueta: string;
  valor: number;
  detalle: string;
  icono: typeof Wrench;
  claseIcono: string;
}

export default function TableroPage() {
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [fechaHoy, setFechaHoy] = useState("");

  const cargar = useCallback(async (mostrarCarga = false): Promise<void> => {
    if (mostrarCarga) setActualizando(true);
    try {
      const lista = await ordenRepository.getAll();
      setOrdenes(lista);
    } finally {
      setCargando(false);
      setActualizando(false);
    }
  }, []);

  useEffect(() => {
    let activo = true;
    void ordenRepository.getAll().then((lista) => {
      if (!activo) return;
      setOrdenes(lista);
      setCargando(false);
    });

    const alCambiarOrdenes = () => {
      void cargar();
    };
    window.addEventListener(EVENTO_ORDENES, alCambiarOrdenes);

    return () => {
      activo = false;
      window.removeEventListener(EVENTO_ORDENES, alCambiarOrdenes);
    };
  }, [cargar]);

  useEffect(() => {
    // Se calcula en el cliente para no fijar la fecha en el prerender.
    const temporizador = setTimeout(() => {
      setFechaHoy(
        new Intl.DateTimeFormat("es-BO", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date()),
      );
    }, 0);
    return () => clearTimeout(temporizador);
  }, []);

  const resumen = useMemo(() => {
    const conteo = (estado: EstadoOrden) =>
      ordenes.filter((orden) => estadoActualDe(orden) === estado).length;

    const activas = ordenes.filter((orden) => estadoActualDe(orden) !== "ENTREGADO");
    return {
      activos: activas.length,
      enDiagnostico: conteo("EN_DIAGNOSTICO"),
      enQa: conteo("EN_QA"),
      listos: conteo("LISTO_PARA_ENTREGAR"),
      retrasadas: activas.filter((orden) => calcularAlertaTiempo(orden) === "retrasado").length,
    };
  }, [ordenes]);

  const kpis: Kpi[] = [
    {
      etiqueta: "Total activos",
      valor: resumen.activos,
      detalle: "Órdenes en taller sin entregar",
      icono: Wrench,
      claseIcono: "border-zinc-700 bg-zinc-800/70 text-zinc-200",
    },
    {
      etiqueta: "En diagnóstico",
      valor: resumen.enDiagnostico,
      detalle: "Técnicos evaluando equipos",
      icono: Activity,
      claseIcono: "border-sky-500/40 bg-sky-500/10 text-sky-300",
    },
    {
      etiqueta: "En QA",
      valor: resumen.enQa,
      detalle: "Verificación antes de avisar",
      icono: ClipboardCheck,
      claseIcono: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
    },
    {
      etiqueta: "Listos para entregar",
      valor: resumen.listos,
      detalle: "Equipos esperando al cliente",
      icono: PackageCheck,
      claseIcono: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            Tablero de control
          </h1>
          <p className="text-xs capitalize text-zinc-500">{fechaHoy || "Cargando fecha…"}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void cargar(true)}
            disabled={actualizando}
            title="Recargar órdenes"
          >
            {actualizando ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <RefreshCw aria-hidden />
            )}
            Actualizar
          </Button>
          <Button asChild size="sm">
            <Link href="/ordenes/nueva">
              <Plus aria-hidden />
              Nueva recepción
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.etiqueta} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  {kpi.etiqueta}
                </p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-zinc-50">{kpi.valor}</p>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">{kpi.detalle}</p>
              </div>
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                  kpi.claseIcono,
                )}
              >
                <kpi.icono className="size-4" aria-hidden />
              </span>
            </div>
          </Card>
        ))}
      </div>

      {resumen.retrasadas > 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span>
            <strong className="font-semibold">{resumen.retrasadas}</strong> orden
            {resumen.retrasadas === 1 ? "" : "es"} con SLA vencido o más de 24 h sin movimiento.
          </span>
        </div>
      ) : null}

      <OrdenesTable ordenes={ordenes} cargando={cargando} />
    </div>
  );
}
