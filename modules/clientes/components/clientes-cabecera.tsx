"use client";

import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ClientesCabeceraProps {
  /** Texto del buscador del listado. */
  texto: string;
  onTextoChange: (texto: string) => void;
}

/** Cabecera del listado: título, descripción, buscador y acceso a nueva recepción. */
export function ClientesCabecera({ texto, onTextoChange }: ClientesCabeceraProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
          <Users className="size-5 text-emerald-400" aria-hidden />
          Clientes
        </h1>
        <p className="text-xs text-zinc-500">
          Fichas registradas y clientes históricos derivados de las órdenes, con su historial y
          equipos. Se agrupan por celular normalizado + nombre, sin fusiones automáticas.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <Input
            value={texto}
            onChange={(evento) => onTextoChange(evento.target.value)}
            placeholder="Buscar cliente, celular o equipo…"
            className="pl-9"
            aria-label="Buscar clientes"
          />
        </div>
        <Button asChild size="sm">
          <Link href="/ordenes/nueva">
            <Plus aria-hidden />
            Nueva recepción
          </Link>
        </Button>
      </div>
    </div>
  );
}
