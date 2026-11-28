"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  PackageSearch,
  Plus,
  ShieldCheck,
  Tags,
  Users,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/components/ui/utils";
import {
  META_ROL,
  ROLES,
  puedeImportar,
  puedeVerAreaTecnica,
  type RolUsuario,
} from "@/core/domain/usuario";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { pedidoRepository } from "@/core/repositories/local-pedido.repository";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { tecnicoRepository } from "@/core/repositories/local-tecnico.repository";
import { guardarRol } from "@/core/utils/sesion";
import { useRol } from "@/modules/taller/hooks/use-rol";
import { exportarReporteCompleto, nombreReporte } from "@/modules/reportes/utils/exportar-excel";

const ENLACES = [
  { href: "/", etiqueta: "Tablero", icono: LayoutDashboard },
  { href: "/clientes", etiqueta: "Clientes", icono: Users },
  { href: "/tecnicos", etiqueta: "Técnicos", icono: Wrench },
  { href: "/tarifario", etiqueta: "Tarifario", icono: Tags },
  { href: "/pedidos", etiqueta: "Pedidos", icono: PackageSearch },
] as const;

type Aviso = { tipo: "ok" | "error"; texto: string };

export function Navbar() {
  const rol = useRol();
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  async function exportar(): Promise<void> {
    setExportando(true);
    try {
      const [ordenes, tecnicos, tarifas, pedidos] = await Promise.all([
        ordenRepository.getAll(),
        tecnicoRepository.getAll(),
        tarifaRepository.getAll(),
        pedidoRepository.getAll(),
      ]);
      await exportarReporteCompleto({ ordenes, tecnicos, tarifas, pedidos });
      setAviso({
        tipo: "ok",
        texto: `${nombreReporte()} generado con ${ordenes.length} órdenes.`,
      });
    } catch (error) {
      setAviso({
        tipo: "error",
        texto: error instanceof Error ? error.message : "No se pudo generar el reporte.",
      });
    } finally {
      setExportando(false);
    }
  }

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
      <div className="mx-auto flex min-h-16 w-full max-w-[1500px] flex-wrap items-center justify-between gap-2 px-4 py-2 lg:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-400">
            <Wrench className="size-5" aria-hidden />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-[0.16em] text-zinc-50">COMPMASTER</span>
            <span className="hidden text-[10px] uppercase tracking-[0.22em] text-zinc-500 sm:block">
              Control de Taller
            </span>
          </span>
        </Link>

        <Suspense fallback={<NavFallback mostrarImportar={puedeImportar(rol)} />}>
          <NavLinks mostrarImportar={puedeImportar(rol)} />
        </Suspense>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {puedeVerAreaTecnica(rol) ? (
            <Button asChild variant="ghost" size="sm" title="Área técnica (solo personal)">
              <Link href="/taller">
                <ShieldCheck aria-hidden />
                <span className="hidden lg:inline">Área técnica</span>
              </Link>
            </Button>
          ) : null}

          <Select
            aria-label="Modo de acceso"
            title={`Vista de demostración por rol (${META_ROL[rol].descripcion})`}
            value={rol}
            onChange={(evento) => guardarRol(evento.target.value as RolUsuario)}
            className="h-8 w-[7.5rem] text-xs"
          >
            {ROLES.map((valor) => (
              <option key={valor} value={valor}>
                {META_ROL[valor].etiqueta}
              </option>
            ))}
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void exportar()}
            disabled={exportando}
            title="Descargar reporte diario en Excel"
          >
            {exportando ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <FileSpreadsheet aria-hidden />
            )}
            <span className="hidden md:inline">{exportando ? "Generando…" : "Exportar Excel"}</span>
          </Button>
          <Button asChild size="sm">
            <Link href="/ordenes/nueva">
              <Plus aria-hidden />
              <span className="hidden sm:inline">Nueva Recepción</span>
            </Link>
          </Button>
        </div>
      </div>

      {aviso ? (
        <div
          role="status"
          className={cn(
            "fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-2 rounded-lg border px-3 py-2 text-xs shadow-lg",
            aviso.tipo === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/40 bg-red-500/10 text-red-200",
          )}
        >
          {aviso.tipo === "ok" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <span>{aviso.texto}</span>
        </div>
      ) : null}
    </header>
  );
}

function NavLinks({ mostrarImportar }: { mostrarImportar: boolean }) {
  const pathname = usePathname();

  return (
    <nav className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/60 p-1">
      {ENLACES.map(({ href, etiqueta, icono: Icono }) => {
        const activo = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
              activo
                ? "bg-zinc-800 text-zinc-50 shadow-sm"
                : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
            )}
          >
            <Icono className="size-3.5" aria-hidden />
            <span className="hidden xl:inline">{etiqueta}</span>
          </Link>
        );
      })}
      {mostrarImportar ? (
        <Link
          href="/importar"
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
            pathname.startsWith("/importar")
              ? "bg-zinc-800 text-zinc-50 shadow-sm"
              : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
          )}
          title="Importar Excel histórico"
        >
          <FileSpreadsheet className="size-3.5" aria-hidden />
          <span className="hidden xl:inline">Importar</span>
        </Link>
      ) : null}
    </nav>
  );
}

function NavFallback({ mostrarImportar }: { mostrarImportar: boolean }) {
  return (
    <nav className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/60 p-1">
      {ENLACES.map(({ href, etiqueta, icono: Icono }) => (
        <Link
          key={href}
          href={href}
          className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
        >
          <Icono className="size-3.5" aria-hidden />
          <span className="hidden xl:inline">{etiqueta}</span>
        </Link>
      ))}
      {mostrarImportar ? (
        <Link
          href="/importar"
          className="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
        >
          <FileSpreadsheet className="size-3.5" aria-hidden />
          <span className="hidden xl:inline">Importar</span>
        </Link>
      ) : null}
    </nav>
  );
}
