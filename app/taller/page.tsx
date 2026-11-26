"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ClipboardList,
  Lightbulb,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { OrdenServicio } from "@/core/domain/orden";
import { META_ROL, puedeVerAreaTecnica, type RolUsuario } from "@/core/domain/usuario";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { estadoActualDe, formatearFechaHora } from "@/core/utils/tiempos";
import { SolucionProblema } from "@/modules/solucion/components/solucion-problema";
import { SugerenciasObservaciones } from "@/modules/sugerencias/components/sugerencias-observaciones";
import { useRol } from "@/modules/taller/hooks/use-rol";

/**
 * ÁREA TÉCNICA (uso interno).
 * Solo técnicos y encargados. Nunca se enlaza desde la boleta ni desde
 * los mensajes que recibe el cliente final.
 */
export default function AreaTecnicaPage() {
  const rol = useRol();
  const permitido = puedeVerAreaTecnica(rol);

  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (): Promise<void> => {
    const lista = await ordenRepository.getAll();
    setOrdenes(lista);
    setCargando(false);
    setSeleccionadaId((actual) => {
      if (actual && lista.some((orden) => orden.id === actual)) return actual;
      const activa = lista.find((orden) => estadoActualDe(orden) !== "ENTREGADO");
      return activa?.id ?? lista[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    if (!permitido) return;
    // Carga diferida para no encadenar renders dentro del efecto.
    const temporizador = setTimeout(() => void cargar(), 0);
    const alCambiar = () => void cargar();
    window.addEventListener(EVENTO_ORDENES, alCambiar);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_ORDENES, alCambiar);
    };
  }, [permitido, cargar]);

  if (!permitido) {
    return <AccesoRestringido rol={rol} />;
  }

  const activas = ordenes.filter((orden) => estadoActualDe(orden) !== "ENTREGADO");
  const conSolucion = ordenes.filter(
    (orden) =>
      Boolean(orden.solucionProblema.trabajoRealizado.trim()) ||
      Boolean(orden.solucionProblema.causaRaiz.trim()),
  ).length;
  const sugerenciasPendientes = ordenes.reduce(
    (total, orden) => total + orden.sugerencias.filter((sugerencia) => !sugerencia.atendida).length,
    0,
  );
  const seleccionada = ordenes.find((orden) => orden.id === seleccionadaId) ?? null;

  function actualizar(actualizada: OrdenServicio): void {
    setOrdenes((previas) =>
      previas.map((orden) => (orden.id === actualizada.id ? actualizada : orden)),
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Volver al tablero
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Área técnica
            </h1>
            <Badge variant="warning">
              <Lock className="size-3" aria-hidden />
              Solo técnicos y encargados
            </Badge>
          </div>
          <p className="text-xs text-zinc-500">
            Solución del problema y sugerencias internas. Esta sección no se muestra al cliente.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="neutral">
            <ShieldCheck className="size-3" aria-hidden />
            Modo: {META_ROL[rol].etiqueta}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void cargar()}
            disabled={cargando}
          >
            {cargando ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
            Actualizar
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <MiniKpi
          etiqueta="Órdenes activas"
          valor={activas.length}
          detalle="En taller, sin entregar"
          icono={Wrench}
        />
        <MiniKpi
          etiqueta="Con solución registrada"
          valor={conSolucion}
          detalle="Causa raíz o trabajo documentado"
          icono={ClipboardList}
        />
        <MiniKpi
          etiqueta="Sugerencias pendientes"
          valor={sugerenciasPendientes}
          detalle="Observaciones sin atender"
          icono={Lightbulb}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
              Órdenes del taller
            </CardTitle>
            <span className="text-[10px] text-zinc-500">{ordenes.length} en total</span>
          </CardHeader>
          <CardContent className="p-0">
            {cargando ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-zinc-500">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Cargando órdenes…
              </div>
            ) : ordenes.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-zinc-400">Todavía no hay órdenes registradas.</p>
                <Button asChild size="sm" variant="outline" className="mt-3">
                  <Link href="/ordenes/nueva">Crear recepción</Link>
                </Button>
              </div>
            ) : (
              <ul className="max-h-[65vh] divide-y divide-zinc-800/70 overflow-y-auto">
                {ordenes.map((orden) => {
                  const pendientes = orden.sugerencias.filter(
                    (sugerencia) => !sugerencia.atendida,
                  ).length;
                  const tieneSolucion =
                    Boolean(orden.solucionProblema.trabajoRealizado.trim()) ||
                    Boolean(orden.solucionProblema.causaRaiz.trim());
                  return (
                    <li key={orden.id}>
                      <button
                        type="button"
                        onClick={() => setSeleccionadaId(orden.id)}
                        className={cn(
                          "w-full px-3 py-2.5 text-left transition-colors hover:bg-zinc-800/40",
                          orden.id === seleccionadaId && "bg-zinc-800/60",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-100">
                            N° {orden.numeroServicio}
                          </span>
                          <EstadoBadge estado={estadoActualDe(orden)} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {orden.clienteNombre}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                          <span className={tieneSolucion ? "text-emerald-400" : "text-zinc-600"}>
                            {tieneSolucion ? "Solución registrada" : "Sin solución"}
                          </span>
                          {pendientes > 0 ? (
                            <span className="text-amber-400">
                              {pendientes} sugerencia{pendientes === 1 ? "" : "s"} pendiente
                              {pendientes === 1 ? "" : "s"}
                            </span>
                          ) : null}
                          <span className="text-zinc-600">
                            {formatearFechaHora(orden.fechaRecepcion)}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {seleccionada ? (
            <>
              <Card className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-zinc-100">
                    Orden N° {seleccionada.numeroServicio}
                  </span>
                  <EstadoBadge estado={estadoActualDe(seleccionada)} />
                  <span className="text-xs text-zinc-500">{seleccionada.clienteNombre}</span>
                </div>
                <Link
                  href={`/ordenes/${seleccionada.id}`}
                  className="inline-flex items-center gap-1 text-xs text-emerald-400 transition-colors hover:text-emerald-300"
                >
                  Abrir orden completa
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </Card>

              <SolucionProblema
                key={`solucion-${seleccionada.id}`}
                orden={seleccionada}
                onActualizada={actualizar}
              />
              <SugerenciasObservaciones
                key={`sugerencias-${seleccionada.id}`}
                orden={seleccionada}
                onActualizada={actualizar}
              />
            </>
          ) : (
            <Card className="flex min-h-[20rem] flex-col items-center justify-center gap-2 p-8 text-center">
              <Wrench className="size-8 text-zinc-600" aria-hidden />
              <p className="text-sm text-zinc-400">Seleccione una orden del listado.</p>
              <p className="text-xs text-zinc-600">
                Podrá registrar la causa raíz, el trabajo realizado y las observaciones internas.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniKpi({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
}: {
  etiqueta: string;
  valor: number;
  detalle: string;
  icono: typeof Wrench;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{valor}</p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{detalle}</p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 text-zinc-300">
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}

function AccesoRestringido({ rol }: { rol: RolUsuario }) {
  return (
    <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-8 text-center">
      <Lock className="mx-auto size-8 text-red-400" aria-hidden />
      <h1 className="text-lg font-semibold text-zinc-100">Área técnica restringida</h1>
      <p className="text-sm text-zinc-400">
        Esta sección contiene información interna del taller y solo está disponible para técnicos y
        encargados. No se muestra a los clientes finales.
      </p>
      <p className="text-xs text-zinc-500">
        Modo actual: {META_ROL[rol].etiqueta}. Cambie el modo en la barra superior.
      </p>
      <Button asChild variant="outline" size="sm">
        <Link href="/">
          <ArrowLeft aria-hidden />
          Volver al tablero
        </Link>
      </Button>
    </div>
  );
}
