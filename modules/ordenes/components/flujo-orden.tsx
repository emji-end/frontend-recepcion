"use client";

import { useState } from "react";
import {
  ArrowRight,
  CalendarClock,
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
import { Select } from "@/components/ui/select";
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
 * Pestaña "Flujo y Tiempos": avance/corrección de estado, métricas de
 * permanencia, entrega estimada y bitácora auditable.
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
  const [correccion, setCorreccion] = useState<EstadoOrden>(estado);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  async function cambiarEstado(destino: EstadoOrden): Promise<void> {
    setCambiandoA(destino);
    setError(null);
    setAviso(null);
    try {
      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        destino,
        usuario.id,
      );
      onActualizada(actualizada);
      setCorreccion(destino);
      setAviso(`Estado actualizado a ${META_ESTADO[destino].etiqueta}.`);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo cambiar el estado.");
    } finally {
      setCambiandoA(null);
    }
  }

  /** Corrige manualmente un estado (clic equivocado), dejando rastro en la bitácora. */
  async function aplicarCorreccion(): Promise<void> {
    if (correccion === estado) return;

    const destino = correccion;
    setCambiandoA(destino);
    setError(null);
    setAviso(null);
    try {
      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        destino,
        usuario.id,
        `Corrección manual: ${META_ESTADO[estado].etiqueta} → ${META_ESTADO[destino].etiqueta}`,
      );
      onActualizada(actualizada);
      setAviso(`Estado corregido a ${META_ESTADO[destino].etiqueta}.`);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo corregir el estado.");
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
          <CardTitle>
            <History className="size-4 text-emerald-400" aria-hidden />
            Flujo de la orden
          </CardTitle>
          <CardDescription>
            Cada cambio registra fecha, hora y usuario en la bitácora.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
            <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Estado actual
            </span>
            <EstadoBadge estado={estado} />
            <Badge className={alerta.badge}>{alerta.etiqueta}</Badge>
            <span className={cn("text-[11px]", alerta.texto)}>{tiempo.texto}</span>
          </div>

          {transiciones.length === 0 ? (
            <p className="rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-500">
              La orden está cerrada. Si se equivocó al marcarla, corríjala con el selector de abajo.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {transiciones.map((destino) => {
                const esAvance = META_ESTADO[destino].orden > META_ESTADO[estado].orden;
                return (
                  <Button
                    key={destino}
                    size="sm"
                    variant={esAvance ? "default" : "outline"}
                    onClick={() => void cambiarEstado(destino)}
                    disabled={cambiandoA !== null}
                  >
                    {cambiandoA === destino ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <ArrowRight aria-hidden />
                    )}
                    {META_ESTADO[destino].etiqueta}
                  </Button>
                );
              })}
            </div>
          )}

          <div className="space-y-2 border-t border-zinc-800 pt-3">
            <p className="text-[11px] text-zinc-500">
              ¿Se equivocó de estado? Seleccione el correcto y aplique la corrección. Queda
              registrada en la bitácora con fecha y hora.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                aria-label="Corregir estado de la orden"
                value={correccion}
                onChange={(evento) => setCorreccion(evento.target.value as EstadoOrden)}
                disabled={cambiandoA !== null}
              >
                {FLUJO_ESTADOS.map((valor) => (
                  <option key={valor} value={valor}>
                    {META_ESTADO[valor].etiqueta}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void aplicarCorreccion()}
                disabled={correccion === estado || cambiandoA !== null}
                className="shrink-0"
              >
                {cambiandoA === correccion && correccion !== estado ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <RotateCcw aria-hidden />
                )}
                Aplicar corrección
              </Button>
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

      <BitacoraNotas key={`bitacora-${orden.id}-${orden.eventos.length}`} orden={orden} onActualizada={onActualizada} />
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
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border", estilos[tono])}>
          <Icono className="size-4" aria-hidden />
        </span>
      </div>
    </Card>
  );
}
