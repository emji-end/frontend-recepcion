"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  LayoutDashboard,
  PackageSearch,
  PlusCircle,
  Tags,
  Upload,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/components/ui/utils";
import { META_ROL, puedeImportar } from "@/core/domain/usuario";
import { useRol, useUsuario } from "@/modules/taller/hooks/use-rol";
import { BotonExportar } from "./boton-exportar";

interface EnlaceNav {
  href: string;
  etiqueta: string;
  icono: LucideIcon;
  exacto?: boolean;
}

interface GrupoNav {
  titulo: string;
  enlaces: EnlaceNav[];
}

const GRUPOS: readonly GrupoNav[] = [
  {
    titulo: "Operación",
    enlaces: [
      { href: "/", etiqueta: "Tablero", icono: LayoutDashboard, exacto: true },
      { href: "/ordenes/nueva", etiqueta: "Nueva Recepción", icono: PlusCircle, exacto: true },
      { href: "/clientes", etiqueta: "Clientes", icono: Users },
    ],
  },
  {
    titulo: "Taller y Ventas",
    enlaces: [
      { href: "/tecnicos", etiqueta: "Técnicos y Tiempos", icono: Wrench },
      { href: "/tarifario", etiqueta: "Tarifario", icono: Tags },
      { href: "/pedidos", etiqueta: "Pedidos / Repuestos", icono: PackageSearch },
    ],
  },
];

interface SidebarProps {
  abierto: boolean;
  onCerrar: () => void;
}

export function Sidebar({ abierto, onCerrar }: SidebarProps) {
  const rol = useRol();
  const usuario = useUsuario();

  return (
    <aside
      aria-label="Navegación principal"
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-800 bg-zinc-950/95 backdrop-blur transition-transform duration-200 lg:translate-x-0",
        abierto ? "translate-x-0" : "-translate-x-full",
      )}
    >
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-zinc-800 px-4">
        <Link href="/" className="group flex items-center gap-3" onClick={onCerrar}>
          <span className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Wrench className="size-5" aria-hidden />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-[0.16em] text-zinc-50">COMPMASTER</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Venta y Soporte
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {GRUPOS.map((grupo) => (
          <div key={grupo.titulo}>
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              {grupo.titulo}
            </p>
            <ul className="space-y-1">
              {grupo.enlaces.map(({ href, etiqueta, icono, exacto }) => (
                <li key={href}>
                  <Suspense
                    fallback={
                      <EnlaceSidebarVista
                        href={href}
                        etiqueta={etiqueta}
                        icono={icono}
                        activo={false}
                        onCerrar={onCerrar}
                      />
                    }
                  >
                    <EnlaceSidebar
                      href={href}
                      etiqueta={etiqueta}
                      icono={icono}
                      exacto={exacto}
                      onCerrar={onCerrar}
                    />
                  </Suspense>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Reportes
          </p>
          <ul className="space-y-1">
            <li>
              <BotonExportar
                className={cn(
                  "w-full justify-start gap-2.5 px-2.5 py-2 text-sm font-medium",
                  "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100",
                )}
              />
            </li>
            {puedeImportar(rol) ? (
              <li>
                <Suspense
                  fallback={
                    <EnlaceSidebarVista
                      href="/importar"
                      etiqueta="Importar Excel"
                      icono={Upload}
                      activo={false}
                      onCerrar={onCerrar}
                    />
                  }
                >
                  <EnlaceSidebar
                    href="/importar"
                    etiqueta="Importar Excel"
                    icono={Upload}
                    onCerrar={onCerrar}
                  />
                </Suspense>
              </li>
            ) : null}
          </ul>
        </div>
      </nav>

      <div className="shrink-0 border-t border-zinc-800 p-3">
        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-300">
            {usuario.nombre.slice(0, 2).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-zinc-200">
              {usuario.nombre}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-zinc-500">
              <ClipboardList className="size-3" aria-hidden />
              {META_ROL[usuario.rol].etiqueta}
            </span>
          </span>
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" title="Sesión activa" />
        </div>
        <p className="mt-2 px-1 text-[9px] uppercase tracking-[0.16em] text-zinc-600">
          v0.2 · localStorage
        </p>
      </div>
    </aside>
  );
}

interface EnlaceSidebarProps {
  href: string;
  etiqueta: string;
  icono: LucideIcon;
  exacto?: boolean;
  onCerrar: () => void;
}

/**
 * Enlace con estado activo. Se aísla en un Suspense para que `usePathname`
 * no bloquee el prerender del armazón (Cache Components): el HTML inicial
 * muestra todos los enlaces en estado inactivo y el cliente marca el actual.
 */
function EnlaceSidebar({ href, etiqueta, icono, exacto = false, onCerrar }: EnlaceSidebarProps) {
  const pathname = usePathname();
  const activo = exacto
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <EnlaceSidebarVista
      href={href}
      etiqueta={etiqueta}
      icono={icono}
      activo={activo}
      onCerrar={onCerrar}
    />
  );
}

function EnlaceSidebarVista({
  href,
  etiqueta,
  icono: Icono,
  activo,
  onCerrar,
}: {
  href: string;
  etiqueta: string;
  icono: LucideIcon;
  activo: boolean;
  onCerrar: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onCerrar}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        activo
          ? "bg-emerald-500/10 text-emerald-300"
          : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100",
      )}
    >
      <Icono className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{etiqueta}</span>
    </Link>
  );
}
