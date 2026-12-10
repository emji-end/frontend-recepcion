"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  History,
  Loader2,
  Pencil,
  RotateCcw,
  Timer,
  Wrench,
} from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import {
  FLUJO_ESTADOS,
  META_ESTADO,
  TRANSICIONES_PERMITIDAS,
  type EstadoOrden,
} from "@/core/domain/estados";
import type { OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  calcularTiempoEstado,
  edicionesDeOrden,
  estadoActualDe,
  formatearDuracion,
  formatearFecha,
  formatearFechaHora,
  META_ALERTA,
  tiempoHastaEntregaEstimada,
} from "@/core/utils/tiempos";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import { BitacoraNotas } from "@/modules/seguimiento/components/bitacora-notas";

interface FlujoOrdenProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

/**
 * Pestaña "Flujo y Tiempos": avance/corrección de estado mediante botones,
 * métricas de permanencia, entrega estimada y bitácora auditable.
 */
export function FlujoOrden({ orden, onActualizada }: FlujoOrdenProps) {
  const usuario = useUsuario();
  const ahora = useAhora();

  const estado = useMemo<EstadoOrden>(() => {
    const calculado = estadoActualDe(orden);
    return calculado && META_ESTADO[calculado] ? calculado : FLUJO_ESTADOS[0];
  }, [orden]);

  const tiempo = useMemo(() => calcularTiempoEstado(orden, ahora), [orden, ahora]);
  const alerta = META_ALERTA[tiempo.alerta] ?? META_ALERTA.normal;
  const transiciones = TRANSICIONES_PERMITIDAS[estado] ?? [];
  const entrega = useMemo(() => tiempoHastaEntregaEstimada(orden, ahora), [orden, ahora]);

  const transcurrido = useMemo(() => {
    const inicio = orden?.fechaRecepcion ? new Date(orden.fechaRecepcion).getTime() : NaN;
    return Number.isFinite(inicio) ? Math.max(0, ahora - inicio) : 0;
  }, [orden?.fechaRecepcion, ahora]);

  const ediciones = useMemo(() => edicionesDeOrden(orden), [orden]);

  const [cambiandoA, setCambiandoA] = useState<EstadoOrden | null>(null);
  const [modoCorreccion, setModoCorreccion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Reinicia el modo corrección de forma segura al cambiar de orden o estado
  useEffect(() => {
    setModoCorreccion(false);
  }, [estado, orden?.id]);

  async function cambiarEstado(destino: EstadoOrden, esCorreccion = false): Promise<void> {
    if (!orden?.id || destino === estado) return;

    const metaActual = META_ESTADO[estado];
    const metaDestino = META_ESTADO[destino];
    if (!metaActual || !metaDestino) {
      setError("Estado de orden no válido.");
      return;
    }

    setCambiandoA(destino);
    setError(null);
    setAviso(null);

    try {
      const notaBitacora = esCorreccion
        ? `Corrección manual: ${metaActual.etiqueta} → ${metaDestino.etiqueta}`
        : undefined;

      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        destino,
        usuario?.id ?? "sistema",
        notaBitacora,
      );

      onActualizada(actualizada);
      setModoCorreccion(false);
      setAviso(
        esCorreccion
          ? `Estado corregido a ${metaDestino.etiqueta}.`
          : `Estado actualizado a ${metaDestino.etiqueta}.`,
      );
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo cambiar el estado.");
    } finally {
      setCambiandoA(null);
    }
  }

  const totalEventos = Array.isArray(orden?.eventos) ? orden.eventos.length : 0;

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Tarjetas de métricas responsive */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica
          etiqueta="Estado actual"
          valor={META_ESTADO[estado]?.etiqueta ?? String(estado)}
          detalle={tiempo?.texto ?? "Sin registro de tiempo"}
          icono={Wrench}
          tono="emerald"
        />
        <Metrica
          etiqueta="Tiempo en taller"
          valor={formatearDuracion(transcurrido)}
          detalle={
            orden?.fechaRecepcion
              ? `Recepción ${formatearFechaHora(orden.fechaRecepcion)}`
              : "Sin fecha de recepción"
          }
          icono={Timer}
          tono="sky"
        />
        <Metrica
          etiqueta="Entrega estimada"
          valor={
            orden?.fechaEntregaEstimada
              ? formatearFecha(orden.fechaEntregaEstimada)
              : "Sin fecha"
          }
          detalle={entrega?.texto ?? "No se prometió fecha"}
          icono={CalendarClock}
          tono={entrega?.vencido ? "red" : "amber"}
        />
        <Metrica
          etiqueta="Ediciones registradas"
          valor={String(ediciones)}
          detalle={
            orden?.actualizadoEn
              ? `Última: ${formatearFechaHora(orden.actualizadoEn)}`
              : "Sin ediciones posteriores"
          }
          icono={Pencil}
          tono="violet"
        />
      </div>

      <Card className="min-w-0 overflow-hidden">
        <CardHeader className="px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <History className="size-4 shrink-0 text-emerald-400" aria-hidden />
                <span className="truncate">Flujo de la orden</span>
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Un clic avanza el estado; activa corregir si necesitas saltar a otro paso.
              </CardDescription>
            </div>

            <Button
              type="button"
              size="sm"
              variant={modoCorreccion ? "secondary" : "outline"}
              onClick={() => setModoCorreccion((prev) => !prev)}
              disabled={cambiandoA !== null}
              className="w-full shrink-0 justify-center outline-none focus-visible:ring-0 sm:w-auto"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {modoCorreccion ? "Cancelar corrección" : "Corregir estado"}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 px-4 pb-4 sm:px-6 sm:pb-6">
          {/* Barra de resumen del estado y alerta actual */}
          <div className="flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Estado actual
              </span>
              <EstadoBadge estado={estado} />
              {alerta?.etiqueta ? (
                <Badge className={alerta.badge}>{alerta.etiqueta}</Badge>
              ) : null}
            </div>
            {tiempo?.texto ? (
              <span className={cn("text-[11px] break-words", alerta?.texto)}>
                {tiempo.texto}
              </span>
            ) : null}
          </div>

          {/* Botones rápidos de transición permitida */}
          {!modoCorreccion && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Siguiente paso rápido
              </p>

              {transiciones.length === 0 ? (
                <p className="rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-400">
                  La orden está cerrada. Pulsa &ldquo;Corregir estado&rdquo; arriba si necesitas
                  reabrirla o ajustarla.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 sm:flex sm:flex-wrap">
                  {transiciones.map((destino) => {
                    const metaDestino = META_ESTADO[destino];
                    if (!metaDestino) return null;

                    const esAvance =
                      (metaDestino.orden ?? 0) > (META_ESTADO[estado]?.orden ?? 0);
                    const cargando = cambiandoA === destino;

                    return (
                      <Button
                        key={destino}
                        type="button"
                        size="sm"
                        variant={esAvance ? "default" : "outline"}
                        onClick={() => void cambiarEstado(destino, false)}
                        disabled={cambiandoA !== null}
                        className="w-full justify-start outline-none focus-visible:ring-0 sm:w-auto sm:justify-center"
                      >
                        {cargando ? (
                          <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
                        ) : (
                          <ArrowRight className="size-3.5 shrink-0" aria-hidden />
                        )}
                        <span className="truncate">{metaDestino.etiqueta}</span>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Mapa visual de todos los estados con botones */}
          <div className="space-y-2.5 border-t border-zinc-800 pt-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                {modoCorreccion
                  ? "Elige el estado correcto para registrar la corrección"
                  : "Etapas del flujo"}
              </p>
              {modoCorreccion && (
                <span className="text-[11px] text-amber-300">
                  Quedará anotado en bitácora
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {FLUJO_ESTADOS.map((etapa, indice) => {
                const metaEtapa = META_ESTADO[etapa];
                if (!metaEtapa) return null;

                const esActual = etapa === estado;
                const esPermitida = transiciones.includes(etapa);
                const puedePulsar =
                  !esActual && cambiandoA === null && (modoCorreccion || esPermitida);
                const cargando = cambiandoA === etapa;

                return (
                  <button
                    key={etapa}
                    type="button"
                    disabled={!puedePulsar}
                    onClick={() => void cambiarEstado(etapa, modoCorreccion && !esPermitida)}
                    className={cn(
                      "flex min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium outline-none transition-colors focus-visible:ring-0",
                      esActual &&
                        "border-emerald-500/50 bg-emerald-500/15 text-emerald-200",
                      !esActual &&
                        esPermitida &&
                        "border-zinc-700 bg-zinc-900/90 text-zinc-100 hover:border-emerald-500/50 hover:bg-emerald-500/10",
                      !esActual &&
                        !esPermitida &&
                        modoCorreccion &&
                        "border-amber-500/40 bg-amber-500/5 text-amber-200 hover:border-amber-400 hover:bg-amber-500/15",
                      !esActual &&
                        !esPermitida &&
                        !modoCorreccion &&
                        "cursor-not-allowed border-zinc-800/80 bg-zinc-950/30 text-zinc-500 opacity-75",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                        {String(indice + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate">{metaEtapa.etiqueta}</span>
                    </span>

                    {cargando ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
                    ) : esActual ? (
                      <Check className="size-3.5 shrink-0 text-emerald-400" aria-hidden />
                    ) : puedePulsar ? (
                      <ArrowRight className="size-3.5 shrink-0 opacity-70" aria-hidden />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300 break-words">
              {error}
            </p>
          ) : null}
          {aviso ? (
            <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 break-words">
              {aviso}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <BitacoraNotas
        key={`bitacora-${orden?.id ?? "sin-id"}-${totalEventos}`}
        orden={orden}
        onActualizada={onActualizada}
      />
    </div>
  );
}

type TonoMetrica = "emerald" | "sky" | "amber" | "red" | "violet";

function Metrica({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono,
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  icono: typeof Clock;
  tono: TonoMetrica;
}) {
  const estilos: Record<TonoMetrica, string> = {
    emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    sky: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    red: "border-red-500/30 bg-red-500/10 text-red-300",
    violet: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  };

  const IconoSeguro = Icono ?? Clock;

  return (
    <Card className="min-w-0 p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 truncate text-base font-bold text-zinc-50 sm:text-lg">
            {valor}
          </p>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-400">
            {detalle}
          </p>
        </div>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
            estilos[tono] ?? estilos.emerald,
          )}
        >
          <IconoSeguro className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}