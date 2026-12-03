"use client";

import { useRef } from "react";
import Link from "next/link";
import { Download, FileSpreadsheet, RotateCcw, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { META_ROL, type RolUsuario } from "@/core/domain/usuario";

interface ImportarCabeceraProps {
  rol: RolUsuario;
  onDescargarRespaldo: () => void;
  onRestaurarArchivo: (archivo: File) => Promise<void>;
}

export function ImportarCabecera({
  rol,
  onDescargarRespaldo,
  onRestaurarArchivo,
}: ImportarCabeceraProps) {
  const respaldoRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300"
        >
          ← Volver al tablero
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
          <FileSpreadsheet className="size-5 text-emerald-400" aria-hidden />
          Importar Excel histórico
        </h1>
        <p className="text-xs text-zinc-500">
          Simulación previa obligatoria. No se guarda nada hasta confirmar. Los datos actuales se
          conservan.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="warning">
          <ShieldCheck className="size-3" aria-hidden />
          Modo: {META_ROL[rol].etiqueta}
        </Badge>
        <Button variant="outline" size="sm" onClick={onDescargarRespaldo}>
          <Download aria-hidden />
          Respaldo JSON
        </Button>
        <Button variant="outline" size="sm" onClick={() => respaldoRef.current?.click()}>
          <RotateCcw aria-hidden />
          Restaurar
        </Button>
        <input
          ref={respaldoRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(evento) => {
            const archivo = evento.target.files?.[0];
            if (archivo) void onRestaurarArchivo(archivo);
            evento.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
