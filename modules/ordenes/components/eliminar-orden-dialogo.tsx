"use client";

import { EstadoBadge } from "@/components/ui/badge";
import { ConfirmarEliminacion } from "@/components/ui/confirmar-eliminacion";
import type { EstadoOrden } from "@/core/domain/estados";
import type { OrdenServicio } from "@/core/domain/orden";

interface EliminarOrdenDialogoProps {
  orden: OrdenServicio;
  estado: EstadoOrden;
  onCancelar: () => void;
  onConfirmar: () => Promise<void>;
}

export function EliminarOrdenDialogo({
  orden,
  estado,
  onCancelar,
  onConfirmar,
}: EliminarOrdenDialogoProps) {
  return (
    <ConfirmarEliminacion
      titulo={`Eliminar orden N° ${orden.numeroServicio}`}
      descripcion="Se borrará el registro completo de la orden y su historial local. Esta acción no se puede deshacer."
      detalle={
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Cliente</dt>
            <dd className="truncate text-zinc-200">{orden.clienteNombre}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Equipo</dt>
            <dd className="truncate text-zinc-200">{orden.equipoTipoEtiqueta}</dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Estado</dt>
            <dd className="text-zinc-200">
              <EstadoBadge estado={estado} />
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Total</dt>
            <dd className="tabular-nums text-zinc-200">{orden.totalBs.toFixed(2)} Bs.</dd>
          </div>
        </dl>
      }
      onCancelar={onCancelar}
      onConfirmar={onConfirmar}
    />
  );
}
