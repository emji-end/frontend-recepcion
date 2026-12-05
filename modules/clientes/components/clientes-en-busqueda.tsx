"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, MessageCircle, Phone, StickyNote } from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { cn } from "@/components/ui/utils";
import { etiquetaEquipoDe, formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { estadoActualDe, esOrdenActiva, formatearFecha } from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp } from "@/core/utils/whatsapp";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";

interface ClientesEnBusquedaProps {
  texto: string;
  /** Todos los clientes (ficha + derivados de órdenes). */
  clientes: readonly ClienteResumen[];
  /** Órdenes que coinciden con el texto, sin acotar por cliente ni estado. */
  coincidenOrdenes: readonly OrdenServicio[];
  seleccionadoId: string | null;
  onSeleccionar: (id: string | null) => void;
}

const MAX_OPCIONES = 4;

function normalizar(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/**
 * Debajo del buscador: si el texto corresponde a un cliente, muestra su ficha
 * rápida (estado de sus equipos, saldo, contacto). Si hay varios, deja elegir.
 */
export function ClientesEnBusqueda({
  texto,
  clientes,
  coincidenOrdenes,
  seleccionadoId,
  onSeleccionar,
}: ClientesEnBusquedaProps) {
  const candidatos = useMemo(() => {
    const consulta = normalizar(texto);
    if (consulta.length < 2) return [];
    const digitos = texto.replace(/\D/g, "");

    const porDatos = clientes.filter(
      (cliente) =>
        normalizar(cliente.nombre).includes(consulta) ||
        (digitos.length >= 3 && cliente.celular.replace(/\D/g, "").includes(digitos)),
    );
    if (porDatos.length > 0) return porDatos;

    // Búsqueda por N° de servicio: el cliente sale de la orden encontrada.
    const ids = new Set(coincidenOrdenes.map((orden) => orden.clienteId || `cli-${orden.id}`));
    if (ids.size === 0 || ids.size > MAX_OPCIONES) return [];
    return clientes.filter((cliente) => ids.has(cliente.id));
  }, [texto, clientes, coincidenOrdenes]);

  if (candidatos.length === 0) return null;

  const elegido =
    (seleccionadoId ? clientes.find((cliente) => cliente.id === seleccionadoId) : null) ??
    (candidatos.length === 1 ? candidatos[0] : null);

  if (elegido) {
    return (
      <FichaRapida
        cliente={elegido}
        onVolver={candidatos.length > 1 ? () => onSeleccionar(null) : undefined}
      />
    );
  }

  const opciones = candidatos.slice(0, MAX_OPCIONES);

  return (
    <div className="rounded-card border border-line bg-surface p-3">
      <p className="mb-2 text-xs text-subtle">
        <span className="num">{candidatos.length}</span> clientes coinciden. Elige uno para ver su
        ficha:
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {opciones.map((cliente) => (
          <button
            key={cliente.id}
            type="button"
            onClick={() => onSeleccionar(cliente.id)}
            className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-2/40 px-3 py-2 text-left transition-colors hover:border-brand/50 hover:bg-surface-2"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">
                {cliente.nombre}
              </span>
              <span className="num block text-[11px] text-subtle">
                {cliente.celular || "Sin celular"}
              </span>
            </span>
            <span className="shrink-0 text-right text-[11px] text-muted">
              <span className="num">{cliente.totalOrdenes}</span> órdenes
              {cliente.activas > 0 ? (
                <span className="block text-brand">
                  <span className="num">{cliente.activas}</span> activas
                </span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
      {candidatos.length > MAX_OPCIONES ? (
        <p className="mt-2 text-[11px] text-subtle">
          Y {candidatos.length - MAX_OPCIONES} más. Escribe más letras o el celular para acotar.
        </p>
      ) : null}
    </div>
  );
}

function FichaRapida({
  cliente,
  onVolver,
}: {
  cliente: ClienteResumen;
  onVolver?: () => void;
}) {
  const activas = cliente.ordenes.filter(esOrdenActiva);
  const mostrar = activas.length > 0 ? activas.slice(0, 4) : cliente.ordenes.slice(0, 1);
  const tituloOrdenes = activas.length > 0 ? "Órdenes activas" : "Última orden";

  const whatsapp = cliente.celular
    ? generarEnlaceWhatsapp(
        cliente.celular,
        `Hola ${cliente.nombre}, le escribimos de *COMPMASTER · Servicio Técnico*.`,
      )
    : undefined;

  return (
    <section
      aria-label={`Ficha de ${cliente.nombre}`}
      className="space-y-4 rounded-card border border-brand/30 bg-surface p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {onVolver ? (
            <button
              type="button"
              onClick={onVolver}
              className="mb-1 inline-flex items-center gap-1 text-[11px] text-subtle transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3" aria-hidden />
              Ver otras coincidencias
            </button>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold text-foreground">{cliente.nombre}</h2>
            {!cliente.registrado ? (
              <Badge
                variant="warning"
                className="px-1.5 text-[9px]"
                title="Aparece solo en sus órdenes; aún no tiene ficha propia"
              >
                Sin ficha
              </Badge>
            ) : null}
          </div>
          <p className="num mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted">
            <Phone className="size-3.5 text-subtle" aria-hidden />
            {cliente.celular || "Sin celular"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {whatsapp ? (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-brand/40 bg-brand-soft px-3 text-xs text-brand transition-colors hover:bg-brand/20"
            >
              <MessageCircle className="size-3.5" aria-hidden />
              WhatsApp
            </a>
          ) : null}
          <Link
            href={`/clientes/${cliente.id}`}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-line bg-surface-2 px-3 text-xs text-foreground transition-colors hover:border-brand/50 hover:text-brand"
          >
            Ver ficha completa
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Dato
          etiqueta="Órdenes activas"
          valor={String(cliente.activas)}
          resaltado={cliente.activas > 0}
        />
        <Dato etiqueta="Órdenes totales" valor={String(cliente.totalOrdenes)} />
        <Dato
          etiqueta="Saldo pendiente"
          valor={formatearBs(cliente.saldo)}
          tono={cliente.saldo > 0 ? "warn" : undefined}
        />
        <Dato
          etiqueta="Última visita"
          valor={cliente.ultimaVisita ? formatearFecha(cliente.ultimaVisita) : "—"}
        />
      </dl>

      {mostrar.length > 0 ? (
        <div>
          <h3 className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
            {tituloOrdenes}
          </h3>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
            {mostrar.map((orden) => (
              <li key={orden.id}>
                <Link
                  href={`/ordenes/${orden.id}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-surface-2"
                >
                  <span className="min-w-0">
                    <span className="num text-sm font-semibold text-foreground">
                      {orden.numeroServicio || "S/T"}
                    </span>
                    <span className="block truncate text-[11px] text-subtle">
                      {etiquetaEquipoDe(orden)}
                      {orden.equipoDetalle ? ` · ${orden.equipoDetalle}` : ""}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <EstadoBadge estado={estadoActualDe(orden)} />
                    <span className="num hidden text-sm font-semibold text-foreground sm:inline">
                      {formatearBs(orden.totalBs)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {activas.length > mostrar.length ? (
            <p className="mt-1.5 text-[11px] text-subtle">
              Y {activas.length - mostrar.length} activas más en la tabla de abajo.
            </p>
          ) : null}
        </div>
      ) : null}

      {cliente.notas.trim() ? (
        <p className="flex items-start gap-2 rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
          <StickyNote className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-hidden />
          <span className="line-clamp-2">{cliente.notas}</span>
        </p>
      ) : null}
    </section>
  );
}

function Dato({
  etiqueta,
  valor,
  tono,
  resaltado = false,
}: {
  etiqueta: string;
  valor: string;
  tono?: "warn";
  resaltado?: boolean;
}) {
  return (
    <div className="rounded-lg bg-surface-2/60 px-3 py-2">
      <dt className="text-[10px] uppercase tracking-[0.1em] text-subtle">{etiqueta}</dt>
      <dd
        className={cn(
          "num mt-0.5 text-base font-semibold text-foreground",
          tono === "warn" && "text-warn",
          resaltado && "text-brand",
        )}
      >
        {valor}
      </dd>
    </div>
  );
}