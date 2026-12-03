"use client";

import { Calculator } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { OrdenServicio } from "@/core/domain/orden";
import type { Usuario } from "@/core/domain/usuario";
import { EvaluacionTecnicaCard } from "@/modules/ordenes/components/evaluacion-tecnica-card";
import { OrdenUsoInterno } from "@/modules/ordenes/components/orden-uso-interno";

interface PanelDiagnosticoProps {
  orden: OrdenServicio;
  usuario: Usuario;
  accesoInterno: boolean;
  onGuardada: (orden: OrdenServicio, mensaje: string) => void;
  onError: (mensaje: string | null) => void;
  onActualizada: (orden: OrdenServicio) => void;
  onIrACotizacion: () => void;
}

export function PanelDiagnostico({
  orden,
  usuario,
  accesoInterno,
  onGuardada,
  onError,
  onActualizada,
  onIrACotizacion,
}: PanelDiagnosticoProps) {
  return (
    <div
      role="tabpanel"
      id="panel-DIAGNOSTICO"
      aria-labelledby="tab-DIAGNOSTICO"
      className="space-y-4"
    >
      <div className={cn("grid gap-4", accesoInterno && "xl:grid-cols-2")}>
        <EvaluacionTecnicaCard
          orden={orden}
          usuario={usuario}
          onGuardada={onGuardada}
          onError={onError}
        />

        {accesoInterno ? (
          <OrdenUsoInterno
            orden={orden}
            onActualizada={(actualizada) => onActualizada(actualizada)}
          />
        ) : null}
      </div>

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-zinc-200">Siguiente paso: cotizar</p>
          <p className="text-[11px] text-zinc-500">
            Con el diagnóstico listo, arme la cotización con precio total, mano de obra e
            insumos en su propia pestaña.
          </p>
        </div>
        <Button size="sm" onClick={onIrACotizacion} className="shrink-0">
          <Calculator aria-hidden />
          Abrir Cotización
        </Button>
      </Card>
    </div>
  );
}
