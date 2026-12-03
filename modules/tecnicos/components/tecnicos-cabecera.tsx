"use client";

import Link from "next/link";
import { ArrowRight, Loader2, RefreshCw, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  META_ROL,
  puedeVerAreaTecnica,
  type RolUsuario,
} from "@/core/domain/usuario";

interface TecnicosCabeceraProps {
  rol: RolUsuario;
  sincronizando: boolean;
  onSincronizar: () => void;
}

/** Título, rol activo y acciones del maestro de técnicos. */
export function TecnicosCabecera({ rol, sincronizando, onSincronizar }: TecnicosCabeceraProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
          <Users className="size-5 text-emerald-400" aria-hidden />
          Técnicos y tiempos
        </h1>
        <p className="text-xs text-zinc-500">
          Maestro del taller, carga activa y rendimiento calculado desde las órdenes. Los nombres
          se comparan sin distinguir mayúsculas ni acentos.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="neutral">Modo: {META_ROL[rol].etiqueta}</Badge>
        {puedeVerAreaTecnica(rol) ? (
          <Button asChild variant="outline" size="sm">
            <Link href="/taller">
              Área técnica
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={onSincronizar} disabled={sincronizando}>
          {sincronizando ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
          Sincronizar nombres
        </Button>
      </div>
    </div>
  );
}
