"use client";

import { useState } from "react";

import type { Cliente } from "@/core/domain/cliente";
import { formatearBs } from "@/core/domain/orden";
import { generarEnlaceWhatsapp } from "@/core/utils/whatsapp";
import { ClienteCabecera } from "@/modules/clientes/components/cliente-cabecera";
import { ClienteEquiposCard } from "@/modules/clientes/components/cliente-equipos-card";
import { ClienteFichaForm } from "@/modules/clientes/components/cliente-ficha-form";
import { ClienteHistorial } from "@/modules/clientes/components/cliente-historial";
import { ClienteNotasCard, Dato } from "@/modules/clientes/components/cliente-notas-card";
import type { ClienteResumen } from "@/modules/clientes/utils/construir-clientes";

interface ClienteDetalleProps {
  cliente: ClienteResumen;
  onActualizado: (cliente: Cliente) => void;
}

export function ClienteDetalle({ cliente, onActualizado }: ClienteDetalleProps) {
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const whatsapp = cliente.celular
    ? generarEnlaceWhatsapp(
        cliente.celular,
        `Hola ${cliente.nombre}, le escribimos de *COMPMASTER · Servicio Técnico*.`,
      )
    : undefined;

  function cancelar(): void {
    setEditando(false);
    setError(null);
  }

  return (
    <div className="space-y-5">
      <ClienteCabecera
        cliente={cliente}
        whatsapp={whatsapp}
        editando={editando}
        onAlternarEdicion={() => {
          if (editando) cancelar();
          else setEditando(true);
        }}
      />

      {!cliente.registrado ? (
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/[0.05] px-3 py-2 text-[11px] text-amber-200">
          Este cliente todavía no tiene ficha propia: se calculó a partir de sus órdenes. Use
          “Editar datos” para registrarlo y poder guardar notas y contacto actualizado.
        </div>
      ) : null}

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

      {editando ? (
        <ClienteFichaForm
          cliente={cliente}
          onActualizado={onActualizado}
          onGuardada={() => {
            setEditando(false);
            setAviso("Ficha del cliente actualizada.");
          }}
          onCancelar={cancelar}
          onError={setError}
        />
      ) : cliente.notas ? (
        <ClienteNotasCard notas={cliente.notas} />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Dato
          etiqueta="Órdenes"
          valor={String(cliente.totalOrdenes)}
          detalle={`${cliente.activas} activas · ${cliente.entregadas} entregadas`}
        />
        <Dato etiqueta="Total aprobado" valor={formatearBs(cliente.totalAprobado)} />
        <Dato etiqueta="Total cobrado" valor={formatearBs(cliente.totalCobrado)} />
        <Dato etiqueta="Saldo" valor={formatearBs(cliente.saldo)} detalle="Pendiente de pago" />
      </div>

      <ClienteEquiposCard equipos={cliente.equipos} />

      <ClienteHistorial ordenes={cliente.ordenes} />
    </div>
  );
}
