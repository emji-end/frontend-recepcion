"use client";

import Link from "next/link";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { META_ROL, type RolUsuario } from "@/core/domain/usuario";

interface ImportarAccesoRestringidoProps {
  rol: RolUsuario;
}

export function ImportarAccesoRestringido({ rol }: ImportarAccesoRestringidoProps) {
  return (
    <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-8 text-center">
      <Lock className="mx-auto size-8 text-red-400" aria-hidden />
      <h1 className="text-lg font-semibold text-zinc-100">Importación restringida</h1>
      <p className="text-sm text-zinc-400">
        Solo el encargado puede importar los Excel históricos. Cambie el modo a “Encargado” en la
        barra superior.
      </p>
      <p className="text-xs text-zinc-500">Modo actual: {META_ROL[rol].etiqueta}</p>
      <Button asChild variant="outline" size="sm">
        <Link href="/">Volver al tablero</Link>
      </Button>
    </div>
  );
}
