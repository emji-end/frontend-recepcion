"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, Lock, RefreshCw, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { META_ROL, type RolUsuario } from "@/core/domain/usuario";

interface TallerCabeceraProps {
  rol: RolUsuario;
  cargando: boolean;
  onActualizar: () => void;
}

export function TallerCabecera({ rol, cargando, onActualizar }: TallerCabeceraProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Volver al tablero
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            Área técnica
          </h1>
          <Badge variant="warning">
            <Lock className="size-3" aria-hidden />
            Solo técnicos y encargados
          </Badge>
        </div>
        <p className="text-xs text-zinc-500">
          Solución del problema y sugerencias internas. Esta sección no se muestra al cliente.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="neutral">
          <ShieldCheck className="size-3" aria-hidden />
          Modo: {META_ROL[rol].etiqueta}
        </Badge>
        <Button
          variant="outline"
          size="sm"
          onClick={onActualizar}
          disabled={cargando}
        >
          {cargando ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
          Actualizar
        </Button>
      </div>
    </div>
  );
}
