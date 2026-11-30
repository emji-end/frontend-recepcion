"use client";

import { CheckCircle2, ClipboardList, Link2, Phone, UserCheck, UserPlus, Wrench, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatearFecha } from "@/core/utils/tiempos";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";

interface ClienteSugerenciasProps {
  sugerencias: readonly ClienteResumen[];
  vinculado: ClienteResumen | null;
  onVincular: (cliente: ClienteResumen) => void;
  onDesvincular: () => void;
  /** Hay datos suficientes para buscar (nombre o celular). */
  buscando: boolean;
}

function datosCliente(cliente: ClienteResumen): string {
  return [
    cliente.celular || "sin celular",
    `${cliente.totalOrdenes} orden(es)`,
    `${cliente.equipos.length} equipo(s)`,
  ].join(" · ");
}

/**
 * Aviso de cliente recurrente en recepción.
 * Permite vincular la nueva orden al cliente existente para conservar su
 * historial y evitar duplicados; también permite desvincular si fue un error.
 */
export function ClienteSugerencias({
  sugerencias,
  vinculado,
  onVincular,
  onDesvincular,
  buscando,
}: ClienteSugerenciasProps) {
  if (vinculado) {
    return (
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/[0.06] p-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <UserCheck className="size-3.5" aria-hidden />
              Orden vinculada a un cliente registrado
            </p>
            <p className="mt-0.5 truncate text-sm font-medium text-zinc-100">{vinculado.nombre}</p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <Phone className="size-3" aria-hidden />
                {vinculado.celular || "sin celular"}
              </span>
              <span className="inline-flex items-center gap-1">
                <ClipboardList className="size-3" aria-hidden />
                {vinculado.totalOrdenes} orden(es)
              </span>
              <span className="inline-flex items-center gap-1">
                <Wrench className="size-3" aria-hidden />
                {vinculado.equipos.length} equipo(s)
              </span>
            </p>
            <p className="mt-1 text-[10px] text-zinc-500">
              {vinculado.registrado ? "Ficha del maestro de clientes" : "Cliente derivado de órdenes anteriores"} ·{" "}
              Cliente desde {formatearFecha(vinculado.creadoEn)}
              {vinculado.notas ? ` · Notas: ${vinculado.notas}` : ""}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onDesvincular}>
            <X aria-hidden />
            Desvincular
          </Button>
        </div>
        <p className="mt-2 border-t border-emerald-500/20 pt-2 text-[10px] text-emerald-200/80">
          Si el nombre o el celular cambiaron, al guardar se actualizarán en la ficha del cliente.
        </p>
      </div>
    );
  }

  if (!buscando || sugerencias.length === 0) {
    return (
      <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        <UserPlus className="size-3.5 text-zinc-600" aria-hidden />
        Si no hay coincidencias, el cliente se crea automáticamente al guardar la recepción.
      </p>
    );
  }

  return (
    <div className="rounded-lg border border-amber-500/35 bg-amber-500/[0.05] p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
        <Link2 className="size-3.5" aria-hidden />
        Este cliente ya está registrado
      </p>
      <p className="mt-0.5 text-[11px] text-amber-200/80">
        Vincule la nueva orden para conservar su historial y evitar registros duplicados.
      </p>
      <ul className="mt-2 space-y-1.5">
        {sugerencias.map((cliente) => (
          <li
            key={cliente.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/20 bg-zinc-950/40 px-2.5 py-2"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-zinc-100">
                {cliente.nombre}
                {cliente.registrado ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-300">
                    <CheckCircle2 className="size-2.5" aria-hidden />
                    Registrado
                  </span>
                ) : (
                  <span className="rounded-full border border-zinc-700 bg-zinc-800/70 px-1.5 py-0.5 text-[9px] font-medium text-zinc-400">
                    Desde órdenes
                  </span>
                )}
              </p>
              <p className="text-[10px] text-zinc-400">{datosCliente(cliente)}</p>
              {cliente.notas ? (
                <p className="truncate text-[10px] text-zinc-500">Notas: {cliente.notas}</p>
              ) : null}
            </div>
            <Button
              size="sm"
              variant={cliente.registrado ? "default" : "secondary"}
              onClick={() => onVincular(cliente)}
              className="shrink-0"
            >
              <Link2 aria-hidden />
              Vincular
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
