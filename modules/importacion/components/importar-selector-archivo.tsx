"use client";

import { useRef } from "react";
import { Loader2, Upload } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { Fase } from "@/modules/importacion/hooks/use-importar";

interface ImportarSelectorArchivoProps {
  fase: Fase;
  onAnalizarArchivo: (archivo: File) => Promise<void>;
}

export function ImportarSelectorArchivo({ fase, onAnalizarArchivo }: ImportarSelectorArchivoProps) {
  const archivoRef = useRef<HTMLInputElement>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Seleccionar archivo</CardTitle>
        <CardDescription>
          Acepta RECEPCION CAMACHO COMPMASTER…xlsx, Reporte_COMPMASTER…xlsx o cualquier archivo con
          las hojas de registro, técnicos, tarifario y pedidos.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/40 px-6 py-12 text-center transition-colors hover:border-emerald-500/50 hover:bg-emerald-500/[0.03]",
            fase === "analizando" && "pointer-events-none opacity-60",
          )}
        >
          <input
            ref={archivoRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(evento) => {
              const archivo = evento.target.files?.[0];
              if (archivo) void onAnalizarArchivo(archivo);
              evento.target.value = "";
            }}
          />
          {fase === "analizando" ? (
            <>
              <Loader2 className="size-8 animate-spin text-emerald-400" aria-hidden />
              <span className="text-sm text-zinc-300">Leyendo hojas y validando datos…</span>
              <span className="text-xs text-zinc-500">Puede tardar unos segundos.</span>
            </>
          ) : (
            <>
              <Upload className="size-8 text-emerald-400" aria-hidden />
              <span className="text-sm font-medium text-zinc-200">
                Haga clic para elegir el Excel
              </span>
              <span className="text-xs text-zinc-500">.xlsx — no se modifica el archivo</span>
            </>
          )}
        </label>

        <div className="mt-4 grid gap-2 text-[11px] text-zinc-500 sm:grid-cols-2">
          <p>• Órdenes: conserva N° original, fechas, montos, técnico y estado de la fuente.</p>
          <p>• Clientes: se registran en el maestro al confirmar (celular normalizado + nombre).</p>
          <p>• Técnicos y tarifario: se cargan desde sus hojas.</p>
          <p>• Pedidos: se asocian al ticket solo si coincide exactamente.</p>
        </div>
      </CardContent>
    </Card>
  );
}
