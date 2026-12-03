"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, CalendarClock, MessageCircle, Pencil } from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { EstadoOrden } from "@/core/domain/estados";
import type { OrdenServicio } from "@/core/domain/orden";
import { formatearFechaHora } from "@/core/utils/tiempos";

interface OrdenCabeceraProps {
  orden: OrdenServicio;
  estado: EstadoOrden;
  alerta: { badge: string; etiqueta: string };
  tiempoTexto: string;
  ultimaEdicion: string | null;
  editadaReciente: boolean;
  enlaceEstado?: string;
  editando: boolean;
  onAlternarEdicion: () => void;
}

export function OrdenCabecera({
  orden,
  estado,
  alerta,
  tiempoTexto,
  ultimaEdicion,
  editadaReciente,
  enlaceEstado,
  editando,
  onAlternarEdicion,
}: OrdenCabeceraProps) {
  return (
    <header className="sticky top-14 z-30 -mx-3 -mt-5 border-b border-zinc-800 bg-zinc-950/95 px-3 py-3 backdrop-blur sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Volver al tablero
          </Link>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">
              Orden N° {orden.numeroServicio}
            </h1>
            <EstadoBadge estado={estado} />
            {editadaReciente ? (
              <Badge
                variant="violet"
                title={ultimaEdicion ?? "Editada en las últimas 24 horas"}
              >
                <Pencil className="size-3" aria-hidden />
                Editado recientemente
              </Badge>
            ) : null}
            {orden.requiereRevision ? (
              <Badge variant="warning" title={orden.motivosRevision.join("\n")}>
                <AlertTriangle className="size-3" aria-hidden />
                Requiere revisión
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {orden.clienteNombre} · {orden.clienteCelular || "sin celular"} ·{" "}
            {orden.equipoTipoEtiqueta} · Ingreso {formatearFechaHora(orden.fechaRecepcion)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge className={alerta.badge} title={alerta.etiqueta}>
            <CalendarClock className="size-3" aria-hidden />
            {tiempoTexto}
          </Badge>
          {ultimaEdicion && !editadaReciente ? (
            <span className="text-[10px] text-zinc-500">{ultimaEdicion}</span>
          ) : null}
          {enlaceEstado ? (
            <Button asChild variant="whatsapp" size="sm">
              <a href={enlaceEstado} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden />
                WhatsApp
              </a>
            </Button>
          ) : (
            <Button variant="whatsapp" size="sm" disabled>
              <MessageCircle aria-hidden />
              WhatsApp
            </Button>
          )}
          <Button
            size="sm"
            variant={editando ? "secondary" : "default"}
            onClick={onAlternarEdicion}
          >
            <Pencil aria-hidden />
            {editando ? "Cerrar edición" : "Editar"}
          </Button>
        </div>
      </div>
    </header>
  );
}
