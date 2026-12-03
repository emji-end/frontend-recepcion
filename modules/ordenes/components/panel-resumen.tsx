"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { EditarOrdenForm } from "@/modules/recepcion/components/editar-orden-form";
import { ResumenOrden } from "@/modules/ordenes/components/resumen-orden";
import { OrdenZonaPeligro } from "@/modules/ordenes/components/orden-zona-peligro";

interface PanelResumenProps {
  orden: OrdenServicio;
  editando: boolean;
  onGuardada: (orden: OrdenServicio, mensaje: string) => void;
  onCerrarEdicion: () => void;
  onEditar: () => void;
  onEliminar: () => void;
}

export function PanelResumen({
  orden,
  editando,
  onGuardada,
  onCerrarEdicion,
  onEditar,
  onEliminar,
}: PanelResumenProps) {
  return (
    <div
      role="tabpanel"
      id="panel-RESUMEN"
      aria-labelledby="tab-RESUMEN"
      className="space-y-4"
    >
      {editando ? (
        <EditarOrdenForm
          orden={orden}
          onGuardada={(actualizada) => {
            const hayCambios = actualizada.eventos.length > orden.eventos.length;
            onGuardada(
              actualizada,
              hayCambios
                ? "Orden actualizada y registrada en el historial."
                : "No había cambios que guardar.",
            );
            onCerrarEdicion();
          }}
          onCancelar={onCerrarEdicion}
        />
      ) : (
        <>
          <ResumenOrden orden={orden} onEditar={onEditar} />

          <OrdenZonaPeligro onEliminar={onEliminar} />
        </>
      )}
    </div>
  );
}
