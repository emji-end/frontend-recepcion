"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, Wrench, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import {
  EVENTO_ORDENES,
  ordenRepository,
} from "@/core/repositories/local-orden.repository";
import {
  construirClientes,
  type ClienteResumen,
} from "@/modules/clientes/utils/construir-clientes";

/**
 * Búsqueda global de la barra superior:
 * encuentra órdenes por N°, cliente, celular o equipo, y clientes por
 * nombre/celular. Los datos se cargan al enfocar para no penalizar el inicio.
 */
export function BusquedaGlobal() {
  const router = useRouter();
  const contenedor = useRef<HTMLDivElement>(null);
  const [texto, setTexto] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [clientes, setClientes] = useState<ClienteResumen[]>([]);
  const cargado = useRef(false);

  async function cargar(): Promise<void> {
    if (cargado.current) return;
    cargado.current = true;
    setCargando(true);
    try {
      const [listaOrdenes, listaClientes] = await Promise.all([
        ordenRepository.getAll(),
        clienteRepository.getAll(),
      ]);
      setOrdenes(listaOrdenes);
      setClientes(construirClientes(listaClientes, listaOrdenes));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    const recargar = () => {
      if (!cargado.current) return;
      void Promise.all([ordenRepository.getAll(), clienteRepository.getAll()]).then(
        ([listaOrdenes, listaClientes]) => {
          setOrdenes(listaOrdenes);
          setClientes(construirClientes(listaClientes, listaOrdenes));
        },
      );
    };
    window.addEventListener(EVENTO_ORDENES, recargar);
    window.addEventListener(EVENTO_CLIENTES, recargar);
    return () => {
      window.removeEventListener(EVENTO_ORDENES, recargar);
      window.removeEventListener(EVENTO_CLIENTES, recargar);
    };
  }, []);

  useEffect(() => {
    function alClicFuera(evento: MouseEvent): void {
      if (!contenedor.current) return;
      if (!contenedor.current.contains(evento.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", alClicFuera);
    return () => document.removeEventListener("mousedown", alClicFuera);
  }, []);

  const busqueda = texto.trim().toLowerCase();

  const ordenesEncontradas = useMemo(() => {
    if (busqueda.length < 2) return [];
    return ordenes
      .filter(
        (orden) =>
          orden.numeroServicio.toLowerCase().includes(busqueda) ||
          orden.clienteNombre.toLowerCase().includes(busqueda) ||
          orden.clienteCelular.includes(busqueda) ||
          orden.clienteCelularNormalizado.includes(busqueda) ||
          orden.equipoDetalle.toLowerCase().includes(busqueda) ||
          orden.marca.toLowerCase().includes(busqueda) ||
          orden.modelo.toLowerCase().includes(busqueda) ||
          orden.numeroSerie.toLowerCase().includes(busqueda),
      )
      .slice(0, 5);
  }, [busqueda, ordenes]);

  const clientesEncontrados = useMemo(() => {
    if (busqueda.length < 2) return [];
    return clientes
      .filter(
        (cliente) =>
          cliente.nombre.toLowerCase().includes(busqueda) ||
          cliente.celular.toLowerCase().includes(busqueda) ||
          cliente.celularNormalizado.includes(busqueda),
      )
      .slice(0, 4);
  }, [busqueda, clientes]);

  const hayResultados = ordenesEncontradas.length > 0 || clientesEncontrados.length > 0;
  const mostrarPanel = abierto && busqueda.length >= 2;

  function abrirPrimero(): void {
    const primera = ordenesEncontradas[0];
    if (!primera) return;
    setAbierto(false);
    router.push(`/ordenes/${primera.id}`);
  }

  return (
    <div ref={contenedor} className="relative w-full sm:max-w-xs">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500"
        aria-hidden
      />
      <Input
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setAbierto(true);
          void cargar();
        }}
        onFocus={() => {
          setAbierto(true);
          void cargar();
        }}
        onKeyDown={(evento) => {
          if (evento.key === "Enter") {
            evento.preventDefault();
            abrirPrimero();
          }
          if (evento.key === "Escape") setAbierto(false);
        }}
        placeholder="Buscar orden, cliente o celular…"
        aria-label="Búsqueda global"
        className="h-9 pr-8"
      />
      {texto ? (
        <button
          type="button"
          onClick={() => {
            setTexto("");
            setAbierto(false);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200"
          aria-label="Limpiar búsqueda"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : null}

      {mostrarPanel ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900/95 shadow-2xl shadow-black/50 backdrop-blur sm:w-[26rem]">
          {cargando ? (
            <p className="flex items-center gap-2 px-3 py-4 text-xs text-zinc-500">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Buscando…
            </p>
          ) : !hayResultados ? (
            <p className="px-3 py-4 text-xs text-zinc-500">
              Sin resultados para “{texto.trim()}”.
            </p>
          ) : (
            <div className="max-h-[22rem] overflow-y-auto py-1">
              {ordenesEncontradas.length > 0 ? (
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Órdenes
                </p>
              ) : null}
              {ordenesEncontradas.map((orden) => (
                <Link
                  key={orden.id}
                  href={`/ordenes/${orden.id}`}
                  onClick={() => setAbierto(false)}
                  className="flex items-start gap-2 px-3 py-2 transition-colors hover:bg-zinc-800/70"
                >
                  <Wrench className="mt-0.5 size-3.5 shrink-0 text-emerald-400" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-zinc-100">
                        N° {orden.numeroServicio} · {orden.clienteNombre}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums text-zinc-500">
                        {formatearBs(orden.totalBs)}
                      </span>
                    </span>
                    <span className="block truncate text-[10px] text-zinc-500">
                      {etiquetaEquipoDe(orden)} · {orden.equipoDetalle || "sin detalle"} ·{" "}
                      {orden.clienteCelular || "sin celular"}
                    </span>
                  </span>
                </Link>
              ))}

              {clientesEncontrados.length > 0 ? (
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  Clientes
                </p>
              ) : null}
              {clientesEncontrados.map((cliente) => (
                <Link
                  key={cliente.id}
                  href={`/clientes/${encodeURIComponent(cliente.id)}`}
                  onClick={() => setAbierto(false)}
                  className="flex items-center gap-2 px-3 py-2 transition-colors hover:bg-zinc-800/70"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-zinc-300">
                    {cliente.nombre.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-zinc-200">
                      {cliente.nombre}
                    </span>
                    <span className="block truncate text-[10px] text-zinc-500">
                      {cliente.celular || "sin celular"} · {cliente.totalOrdenes} orden(es)
                    </span>
                  </span>
                  {cliente.registrado ? (
                    <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] text-emerald-300">
                      Registrado
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          )}
          <p className="border-t border-zinc-800 px-3 py-1.5 text-[9px] text-zinc-600">
            Enter abre la primera orden · Esc cierra
          </p>
        </div>
      ) : null}
    </div>
  );
}
