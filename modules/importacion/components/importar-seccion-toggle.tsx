"use client";

import { Checkbox } from "@/components/ui/checkbox";

interface ImportarSeccionToggleProps {
  etiqueta: string;
  cantidad: number;
  activo: boolean;
  onCambio: (valor: boolean) => void;
}

export function ImportarSeccionToggle({
  etiqueta,
  cantidad,
  activo,
  onCambio,
}: ImportarSeccionToggleProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
      <Checkbox checked={activo} onCheckedChange={onCambio} aria-label={etiqueta} />
      <span>{etiqueta}</span>
      <span className="text-zinc-500">({cantidad})</span>
    </label>
  );
}
