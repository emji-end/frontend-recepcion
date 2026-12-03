"use client";

import { useState } from "react";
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
  const estado = estadoActualDe(orden);
  const tiempo = calcularTiempoEstado(orden, ahora);
  const alerta = META_ALERTA[tiempo.alerta];
  const transiciones = TRANSICIONES_PERMITIDAS[estado];
  const entrega = tiempoHastaEntregaEstimada(orden, ahora);
  const inicio = new Date(orden.fechaRecepcion).getTime();
  const transcurrido = Number.isFinite(inicio) ? Math.max(0, ahora - inicio) : 0;
  const ediciones = edicionesDeOrden(orden);

  const [cambiandoA, setCambiandoA] = useState<EstadoOrden | null>(null);
  const [modoCorreccion, setModoCorreccion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // Contexto de la orden/estado: si cambia, se cancela el modo corrección.
  const [contextoEstado, setContextoEstado] = useState(`${estado}:${orden.id}`);

  if (contextoEstado !== `${estado}:${orden.id}`) {
    setContextoEstado(`${estado}:${orden.id}`);
    setModoCorreccion(false);
  }

  async function cambiarEstado(destino: EstadoOrden, esCorreccion = false): Promise<void> {
    if (destino === estado) return;

    setCambiandoA(destino);
    setError(null);
    setAviso(null);
    try {
      const notaBitacora = esCorreccion
        ? `Corrección manual: ${META_ESTADO[estado].etiqueta} → ${META_ESTADO[destino].etiqueta}`
        : undefined;

      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        destino,
        usuario.id,
        notaBitacora,
      );
      onActualizada(actualizada);
      setModoCorreccion(false);
      setAviso(
        esCorreccion
          ? `Estado corregido a ${META_ESTADO[destino].etiqueta}.`
          : `Estado actualizado a ${META_ESTADO[destino].etiqueta}.`,
      );
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo cambiar el estado.");
    } finally {
      setCambiandoA(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metrica
          etiqueta="Estado actual"
          valor={META_ESTADO[estado].etiqueta}
          detalle={tiempo.texto}
          icono={Wrench}
          tono="emerald"
        />
        <Metrica
          etiqueta="Tiempo en taller"
          valor={formatearDuracion(transcurrido)}
          detalle={`Recepción ${formatearFechaHora(orden.fechaRecepcion)}`}
          icono={Timer}
          tono="sky"
        />
        <Metrica
          etiqueta="Entrega estimada"
          valor={orden.fechaEntregaEstimada ? formatearFecha(orden.fechaEntregaEstimada) : "Sin fecha"}
          detalle={entrega?.texto ?? "No se prometió fecha"}
          icono={CalendarClock}
          tono={entrega?.vencido ? "red" : "amber"}
        />
        <Metrica
          etiqueta="Ediciones registradas"
          valor={String(ediciones)}
          detalle={
            orden.actualizadoEn
              ? `Última: ${formatearFechaHora(orden.actualizadoEn)}`
              : "Sin ediciones posteriores"
          }
          icono={Pencil}
          tono="violet"
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                <History className="size-4 text-emerald-400" aria-hidden />
                Flujo de la orden
              </CardTitle>
              <CardDescription>
                Un clic avanza el estado; activa corregir si necesitas saltar a otro paso.
              </CardDescription>
            </div>

            <Button
              type="button"
              size="sm"
              variant={modoCorreccion ? "secondary" : "outline"}
              onClick={() => setModoCorreccion((prev) => !prev)}
              disabled={cambiandoA !== null}
              className="outline-none focus-visible:ring-0"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {modoCorreccion ? "Cancelar corrección" : "Corregir estado"}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Barra de resumen del estado y alerta actual */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
            <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Estado actual
            </span>
            <EstadoBadge estado={estado} />
            <Badge className={alerta.badge}>{alerta.etiqueta}</Badge>
            <span className={cn("text-[11px]", alerta.texto)}>{tiempo.texto}</span>
          </div>

          {/* Botones rápidos de transición permitida (ocultos mientras se corrige libremente) */}
          {!modoCorreccion && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Siguiente paso rápido
              </p>

              {transiciones.length === 0 ? (
                <p className="rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-500">
                  La orden está cerrada. Pulsa &ldquo;Corregir estado&rdquo; arriba si necesitas reabrirla o ajustarla.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {transiciones.map((destino) => {
                    const esAvance = META_ESTADO[destino].orden > META_ESTADO[estado].orden;
                    const cargando = cambiandoA === destino;
                    return (
                      <Button
                        key={destino}
                        type="button"
                        size="sm"
                        variant={esAvance ? "default" : "outline"}
                        onClick={() => void cambiarEstado(destino, false)}
                        disabled={cambiandoA !== null}
                        className="outline-none focus-visible:ring-0"
                      >
                        {cargando ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden />
                        ) : (
                          <ArrowRight className="size-3.5" aria-hidden />
                        )}
                        {META_ESTADO[destino].etiqueta}
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Mapa visual de todos los estados con botones */}
          <div className="space-y-2 border-t border-zinc-800 pt-3">
            <div className="flex items-center justify-between gap-2">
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

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {FLUJO_ESTADOS.map((etapa, indice) => {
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
                      "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium outline-none transition-colors focus-visible:ring-0",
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
                      <span className="text-[10px] font-mono text-zinc-500">
                        {String(indice + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate">{META_ESTADO[etapa].etiqueta}</span>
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
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          ) : null}
          {aviso ? (
            <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {aviso}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <BitacoraNotas
        key={`bitacora-${orden.id}-${orden.eventos.length}`}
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

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            {etiqueta}
          </p>
          <p className="mt-1 truncate text-lg font-bold text-zinc-50">{valor}</p>
          <p className="mt-0.5 truncate text-[10px] text-zinc-500">{detalle}</p>
        </div>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
            estilos[tono],
          )}
        >
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}