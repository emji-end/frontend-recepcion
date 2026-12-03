"use client";

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { META_ROL, type RolUsuario } from "@/core/domain/usuario";

interface TallerAccesoRestringidoProps {
  rol: RolUsuario;
}

export function TallerAccesoRestringido({ rol }: TallerAccesoRestringidoProps) {
  return (
    <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-red-500/30 bg-red-500/5 p-8 text-center">
      <Lock className="mx-auto size-8 text-red-400" aria-hidden />
      <h1 className="text-lg font-semibold text-zinc-100">Área técnica restringida</h1>
      <p className="text-sm text-zinc-400">
        Esta sección contiene información interna del taller y solo está disponible para técnicos y
        encargados. No se muestra a los clientes finales.
      </p>
      <p className="text-xs text-zinc-500">
        Modo actual: {META_ROL[rol].etiqueta}. Cambie el modo en la barra superior.
      </p>
      <Button asChild variant="outline" size="sm">
        <Link href="/">
          <ArrowLeft aria-hidden />
          Volver al tablero
        </Link>
      </Button>
    </div>
  );
}
