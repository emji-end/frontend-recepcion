"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ChevronRight, Clock, Pencil, Search } from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/components/ui/utils";
import { FLUJO_ESTADOS, META_ESTADO, type EstadoOrden } from "@/core/domain/estados";
import {
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  calcularTiempoEstado,
  esEditadaRecientemente,
  estadoActualDe,
  formatearFecha,
  formatearFechaHora,
  META_ALERTA,
} from "@/core/utils/tiempos";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";

interface OrdenesTableProps {
  ordenes: readonly OrdenServicio[];
  cargando?: boolean;
  /**
   * Se dibuja encima de la tabla cuando hay texto en el buscador
   * (aquí va la ficha rápida del cliente).
   */
  renderBusqueda?: (texto: string, resultados: readonly OrdenServicio[]) => ReactNode;
  /** Si hay un cliente elegido en la ficha, la tabla solo muestra sus órdenes. */
  clienteId?: string | null;
  /** Se avisa cada vez que cambia el texto del buscador. */
  onCambiarTexto?: (texto: string) => void;
}

type FiltroEstado = EstadoOrden | "TODOS";

const PAGINA = 150;

export function OrdenesTable({
  ordenes,
  cargando = false,
  renderBusqueda,
  clienteId = null,
  onCambiarTexto,
}: OrdenesTableProps) {
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<FiltroEstado>("TODOS");
  const [limite, setLimite] = useState(PAGINA);
  const ahora = useAhora();
  const inputRef = useRef<HTMLInputElement>(null);

  // Atajo "/" para ir al buscador desde cualquier parte de la página.
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, []);

  const conteos = useMemo(() => {
    const mapa = new Map<EstadoOrden, number>();
    for (const orden of ordenes) {
      const estado = estadoActualDe(orden);
      mapa.set(estado, (mapa.get(estado) ?? 0) + 1);
    }
    return mapa;
  }, [ordenes]);

  // La búsqueda ignora el chip de estado: sirve para ubicar al cliente
  // y luego se acota por estado si hace falta.
  const coincidenTodas = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    if (!busqueda) return ordenes;
    return ordenes.filter(
      (orden) =>
        orden.numeroServicio.toLowerCase().includes(busqueda) ||
        orden.clienteNombre.toLowerCase().includes(busqueda) ||
        orden.clienteCelular.toLowerCase().includes(busqueda) ||
        orden.tecnicoAsignado.toLowerCase().includes(busqueda) ||
        orden.tecnicos.some((nombre) => nombre.toLowerCase().includes(busqueda)),
    );
  }, [ordenes, texto]);

  // Si se eligió un cliente en la ficha, solo sus órdenes.
  const coincidenTexto = useMemo(
    () =>
      clienteId
        ? coincidenTodas.filter((orden) => (orden.clienteId || `cli-${orden.id}`) === clienteId)
        : coincidenTodas,
    [coincidenTodas, clienteId],
  );

  const filtradas = useMemo(
    () =>
      filtro === "TODOS"
        ? coincidenTexto
        : coincidenTexto.filter((orden) => estadoActualDe(orden) === filtro),
    [coincidenTexto, filtro],
  );

  const visibles = filtradas.slice(0, limite);
  const hayTexto = texto.trim().length > 0;

  const elegirFiltro = (nuevo: FiltroEstado) => {
    setFiltro(nuevo);
    setLimite(PAGINA);
  };

  return (
    <div className="space-y-3">
      {/* Buscador principal */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
          aria-hidden
        />
        <Input
          ref={inputRef}
          value={texto}
          onChange={(evento) => {
            setTexto(evento.target.value);
            setLimite(PAGINA);
            onCambiarTexto?.(evento.target.value);
          }}
          placeholder="Buscar cliente, celular, N° de servicio o técnico…"
          className="h-11 pl-10 pr-12 text-sm"
          aria-label="Buscar órdenes"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 py-0.5 text-[10px] text-subtle sm:block">
          /
        </kbd>
      </div>

      {hayTexto && renderBusqueda ? renderBusqueda(texto, coincidenTodas) : null}

      {/* Chips de estado: los que no tienen órdenes se ocultan */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        <TabFiltro
          activo={filtro === "TODOS"}
          onClick={() => elegirFiltro("TODOS")}
          etiqueta="Todas"
          cantidad={coincidenTexto.length}
        />
        {FLUJO_ESTADOS.map((estado) => {
          const meta = META_ESTADO[estado];
          if (!meta) return null;

          const cantidad = hayTexto
            ? coincidenTexto.filter((o) => estadoActualDe(o) === estado).length
            : (conteos.get(estado) ?? 0);

          if (cantidad === 0 && filtro !== estado) return null;

          return (
            <TabFiltro
              key={estado}
              activo={filtro === estado}
              onClick={() => elegirFiltro(estado)}
              etiqueta={meta.etiqueta}
              cantidad={cantidad}
              punto={meta.punto}
            />
          );
        })}
      </div>

      <div className="overflow-hidden rounded-card border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[10px] uppercase tracking-[0.12em] text-subtle">
                <th className="px-4 py-2.5 font-semibold">Orden</th>
                <th className="px-3 py-2.5 font-semibold">Cliente</th>
                <th className="px-3 py-2.5 font-semibold">Equipo</th>
                <th className="px-3 py-2.5 font-semibold">Estado</th>
                <th className="px-3 py-2.5 font-semibold">Técnico</th>
                <th className="px-3 py-2.5 text-right font-semibold">Total</th>
                <th className="px-2 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {cargando ? (
                <FilasEsqueleto />
              ) : filtradas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-subtle">
                    No hay órdenes que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                visibles.map((orden) => {
                  const estado = estadoActualDe(orden);
                  const tiempo = calcularTiempoEstado(orden, ahora);
                  const alerta = META_ALERTA[tiempo.alerta];
                  const editada = esEditadaRecientemente(orden, ahora);
                  return (
                    <tr
                      key={orden.id}
                      className={cn(
                        "group transition-colors hover:bg-surface-2",
                        editada && "shadow-[inset_2px_0_0_var(--color-brand)]",
                      )}
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <Link
                          href={`/ordenes/${orden.id}`}
                          className="num font-semibold text-foreground hover:text-brand"
                        >
                          {orden.numeroServicio || "S/T"}
                        </Link>
                        <p className="text-[11px] text-subtle">
                          {formatearFecha(orden.fechaRecepcion)}
                        </p>
                        {datosIncompletos(orden) ? (
                          <Badge
                            variant="warning"
                            className="mt-1 px-1.5 text-[9px]"
                            title="Falta el nombre del cliente o el N° de servicio"
                          >
                            <AlertTriangle className="size-2.5" aria-hidden />
                            Incompleto
                          </Badge>
                        ) : null}
                        {editada ? (
                          <Badge
                            variant="info"
                            className="mt-1 px-1.5 text-[9px]"
                            title={`Última edición: ${formatearFechaHora(orden.actualizadoEn)}`}
                          >
                            <Pencil className="size-2.5" aria-hidden />
                            Editado
                          </Badge>
                        ) : null}
                      </td>

                      <td className="px-3 py-3">
                        <p className="max-w-[16rem] truncate font-medium text-foreground">
                          {orden.clienteNombre}
                        </p>
                        <p className="num text-[11px] text-subtle">{orden.clienteCelular}</p>
                      </td>

                      <td className="px-3 py-3">
                        <p className="text-muted">{etiquetaEquipoDe(orden)}</p>
                        <p className="max-w-[14rem] truncate text-[11px] text-subtle">
                          {orden.equipoDetalle || "—"}
                        </p>
                      </td>

                      {/* Estado y tiempo con alineación y separación uniformes */}
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex flex-col items-start gap-1.5">
                          <EstadoBadge
                            estado={estado}
                            className="min-w-[8.75rem] justify-start px-2.5 py-0.5 text-[11px]"
                          />
                          <Badge
                            className={cn(
                              "min-w-[8.75rem] justify-start gap-1 px-2.5 py-0.5 text-[10px]",
                              alerta.badge,
                            )}
                          >
                            <Clock className="size-3 shrink-0" aria-hidden />
                            <span className="num">{tiempo.texto}</span>
                          </Badge>
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        {orden.tecnicoAsignado ? (
                          <span className="text-muted">{orden.tecnicoAsignado}</span>
                        ) : (
                          <span className="text-xs text-subtle">Sin asignar</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <p className="num font-semibold text-foreground">
                          {formatearBs(orden.totalBs)}
                        </p>
                        <p className="text-[11px] text-subtle">
                          Entrega {formatearFecha(orden.fechaEntregaEstimada)}
                        </p>
                      </td>

                      <td className="px-2 py-3 text-right">
                        <Link
                          href={`/ordenes/${orden.id}`}
                          className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-brand"
                          aria-label={`Abrir orden ${orden.numeroServicio}`}
                        >
                          Abrir
                          <ChevronRight className="size-3.5" aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {limite < filtradas.length ? (
          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-subtle">
            <span className="num">
              Mostrando {visibles.length} de {filtradas.length}
            </span>
            <button
              type="button"
              onClick={() => setLimite((actual) => actual + PAGINA)}
              className="rounded px-2 py-1 text-brand transition-colors hover:bg-brand-soft"
            >
              Mostrar {PAGINA} más
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Mismo criterio que el tablero: sin nombre o sin N° de servicio. */
function datosIncompletos(orden: OrdenServicio): boolean {
  const nombre = orden.clienteNombre.trim().toLowerCase();
  const numero = orden.numeroServicio.trim();
  return (
    !nombre ||
    nombre === "-" ||
    nombre === "—" ||
    nombre.startsWith("sin nombre") ||
    !numero ||
    numero === "-" ||
    numero === "—" ||
    /^s\s*\/?\s*t\b/i.test(numero)
  );
}

function TabFiltro({
  activo,
  onClick,
  etiqueta,
  cantidad,
  punto,
}: {
  activo: boolean;
  onClick: () => void;
  etiqueta: string;
  cantidad: number;
  punto?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
        activo
          ? "border-brand/50 bg-brand-soft text-brand"
          : "border-line bg-surface text-muted hover:border-line-strong hover:text-foreground",
      )}
    >
      {punto ? <span className={cn("size-1.5 rounded-full", punto)} aria-hidden /> : null}
      {etiqueta}
      <span
        className={cn(
          "num rounded-full px-1.5 py-0.5 text-[10px]",
          activo ? "bg-brand/20 text-brand" : "bg-surface-2 text-subtle",
        )}
      >
        {cantidad}
      </span>
    </button>
  );
}

function FilasEsqueleto() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, indice) => (
        <tr key={indice} className="animate-pulse">
          {Array.from({ length: 7 }).map((__, celda) => (
            <td key={celda} className="px-3 py-4">
              <div className="h-3 rounded bg-surface-2" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}