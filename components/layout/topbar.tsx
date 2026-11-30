"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Menu, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  META_ROL,
  USUARIOS_DEMO,
  usuarioPorId,
} from "@/core/domain/usuario";
import { guardarUsuario } from "@/core/utils/sesion";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import { BusquedaGlobal } from "./busqueda-global";

function tituloDeRuta(pathname: string): string {
  if (pathname === "/") return "Tablero";
  if (pathname === "/ordenes/nueva") return "Nueva recepción";
  if (pathname.startsWith("/ordenes/")) return "Detalle de orden";
  if (pathname.startsWith("/clientes/")) return "Ficha del cliente";
  if (pathname === "/clientes") return "Clientes";
  if (pathname === "/tecnicos") return "Técnicos y tiempos";
  if (pathname === "/tarifario") return "Tarifario";
  if (pathname === "/pedidos") return "Pedidos / Repuestos";
  if (pathname === "/importar") return "Importar Excel";
  if (pathname === "/taller") return "Área técnica";
  return "COMPMASTER";
}

interface TopbarProps {
  onAbrirMenu: () => void;
}

/**
 * Barra superior delgada: contexto de sucursal, sección actual, búsqueda
 * rápida, selector de usuario/rol y acceso a nueva recepción.
 */
export function Topbar({ onAbrirMenu }: TopbarProps) {
  const usuario = useUsuario();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={onAbrirMenu}
          className="rounded-md p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="size-5" aria-hidden />
        </button>

        <div className="hidden min-w-0 flex-col leading-tight md:flex">
          <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-zinc-500">
            <Building2 className="size-3" aria-hidden />
            Sucursal
            <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
              CENTRAL
            </span>
          </span>
          <span className="truncate text-sm font-semibold text-zinc-100">
            <Suspense fallback="COMPMASTER">
              <TituloSeccion />
            </Suspense>
          </span>
        </div>

        <div className="min-w-0 flex-1 sm:ml-auto sm:max-w-sm">
          <BusquedaGlobal />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Select
            aria-label="Usuario y rol activo"
            title={`${META_ROL[usuario.rol].etiqueta} · ${META_ROL[usuario.rol].descripcion}`}
            value={usuario.id}
            onChange={(evento) => guardarUsuario(usuarioPorId(evento.target.value))}
            className="h-8 w-[8.5rem] text-[11px] md:w-[10.5rem] md:text-xs"
          >
            {USUARIOS_DEMO.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.nombre} · {META_ROL[opcion.rol].etiqueta}
              </option>
            ))}
          </Select>

          <Button asChild size="sm" className="gap-1.5">
            <Link href="/ordenes/nueva">
              <Plus aria-hidden />
              <span className="hidden sm:inline">Nueva Recepción</span>
              <span className="sm:hidden">Nueva</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

/** Aislado en Suspense para no bloquear el prerender del armazón. */
function TituloSeccion() {
  const pathname = usePathname();
  return <>{tituloDeRuta(pathname)}</>;
}
