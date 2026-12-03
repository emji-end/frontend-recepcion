"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { FlujoOrden } from "@/modules/ordenes/components/flujo-orden";

interface PanelFlujoProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function PanelFlujo({ orden, onActualizada }: PanelFlujoProps) {
  return (
    <div role="tabpanel" id="panel-FLUJO" aria-labelledby="tab-FLUJO">
      <FlujoOrden orden={orden} onActualizada={onActualizada} />
    </div>
  );
}
