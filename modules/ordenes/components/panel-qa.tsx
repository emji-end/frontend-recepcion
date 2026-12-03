"use client";

import { Wrench } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { OrdenServicio } from "@/core/domain/orden";
import { ChecklistQa } from "@/modules/qa/components/checklist-qa";

interface PanelQaProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function PanelQa({ orden, onActualizada }: PanelQaProps) {
  return (
    <div
      role="tabpanel"
      id="panel-QA"
      aria-labelledby="tab-QA"
      className="mx-auto max-w-3xl space-y-4"
    >
      <Card className="border-zinc-800 bg-zinc-900/40 p-4">
        <p className="flex items-center gap-2 text-xs text-zinc-400">
          <Wrench className="size-4 text-emerald-400" aria-hidden />
          Complete los 5 controles antes de marcar el equipo como listo. El aviso de WhatsApp se
          habilita al 5/5.
        </p>
      </Card>
      <ChecklistQa
        key={`qa-${orden.id}`}
        orden={orden}
        onActualizada={onActualizada}
      />
    </div>
  );
}
