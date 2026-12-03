"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function OrdenZonaPeligro({ onEliminar }: { onEliminar: () => void }) {
  return (
    <Card className="border-red-500/30 bg-red-500/[0.03]">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold text-red-300">
            <Trash2 className="size-4" aria-hidden />
            Zona de peligro
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Elimina permanentemente esta orden y su historial local. Se pedirá escribir{" "}
            <span className="font-semibold text-red-300">ELIMINAR</span> para confirmar.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onEliminar}
          className="shrink-0 border-red-500/40 text-red-300 hover:border-red-500/60 hover:bg-red-500/10 hover:text-red-200"
        >
          <Trash2 aria-hidden />
          Eliminar registro
        </Button>
      </CardContent>
    </Card>
  );
}
