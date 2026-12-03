"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  MessageCircle,
  Pencil,
  Phone,
  StickyNote,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";
import { formatearFecha, formatearFechaHora } from "@/core/utils/tiempos";

interface ClienteCabeceraProps {
  cliente: ClienteResumen;
  whatsapp?: string;
  editando: boolean;
  onAlternarEdicion: () => void;
}

export function ClienteCabecera({
  cliente,
  whatsapp,
  editando,
  onAlternarEdicion,
}: ClienteCabeceraProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <Link
          href="/clientes"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300"
        >
          <ArrowLeft className="size-3.5" aria-hidden /> Volver a clientes
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
            {cliente.nombre}
          </h1>
          {cliente.registrado ? (
            <Badge variant="success">
              <BadgeCheck className="size-3" aria-hidden />
              Ficha registrada
            </Badge>
          ) : (
            <Badge variant="warning">Cliente derivado de órdenes</Badge>
          )}
          {cliente.notas ? (
            <Badge variant="neutral" title={cliente.notas}>
              <StickyNote className="size-3" aria-hidden />
              Con notas
            </Badge>
          ) : null}
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
          {cliente.celular ? (
            <a href={`tel:${cliente.celular}`} className="inline-flex items-center gap-1">
              <Phone className="size-3" aria-hidden /> {cliente.celular}
            </a>
          ) : (
            <span>Sin celular</span>
          )}
          <span>Cliente desde {formatearFecha(cliente.creadoEn)}</span>
          {cliente.ultimaEdicion ? (
            <span>Última edición de orden: {formatearFechaHora(cliente.ultimaEdicion)}</span>
          ) : null}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {whatsapp ? (
          <Button asChild variant="whatsapp" size="sm">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden /> WhatsApp
            </a>
          </Button>
        ) : null}
        <Button
          variant={editando ? "secondary" : "outline"}
          size="sm"
          onClick={onAlternarEdicion}
        >
          <Pencil aria-hidden />
          {editando ? "Cancelar edición" : "Editar datos"}
        </Button>
        <Button asChild size="sm">
          <Link href="/ordenes/nueva">
            <Wrench aria-hidden /> Nueva recepción
          </Link>
        </Button>
      </div>
    </div>
  );
}
