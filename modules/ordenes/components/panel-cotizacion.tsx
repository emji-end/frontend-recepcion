"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { CotizadorServicios } from "@/modules/diagnostico/components/cotizador-servicios";

interface PanelCotizacionProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function PanelCotizacion({ orden, onActualizada }: PanelCotizacionProps) {
  return (
    <div
      role="tabpanel"
      id="panel-COTIZACION"
      aria-labelledby="tab-COTIZACION"
      className="space-y-4"
    >
      <CotizadorServicios
        key={`cotizador-${orden.id}-${orden.items.length}`}
        orden={orden}
        onActualizada={onActualizada}
      />
    </div>
  );
}
