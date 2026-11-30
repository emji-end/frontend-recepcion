"use client";

import { useRef, type KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "./utils";

export interface TabDef<T extends string> {
  id: T;
  etiqueta: string;
  icono?: LucideIcon;
  /** Contador o texto corto a la derecha de la etiqueta. */
  contador?: number | string;
  /** Punto de color para indicar alertas. */
  punto?: string;
}

interface TabsProps<T extends string> {
  tabs: readonly TabDef<T>[];
  value: T;
  onChange: (id: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Pestañas accesibles con navegación por flechas, sin dependencias externas.
 * El panel se renderiza fuera del componente para que cada página decida
 * cuánto contenido mostrar.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
  className,
}: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function alPresionarTecla(evento: KeyboardEvent<HTMLDivElement>): void {
    const indiceActual = tabs.findIndex((tab) => tab.id === value);
    if (indiceActual < 0) return;

    let destino: number | null = null;
    if (evento.key === "ArrowRight") destino = (indiceActual + 1) % tabs.length;
    if (evento.key === "ArrowLeft") destino = (indiceActual - 1 + tabs.length) % tabs.length;
    if (evento.key === "Home") destino = 0;
    if (evento.key === "End") destino = tabs.length - 1;
    if (destino === null) return;

    evento.preventDefault();
    const tab = tabs[destino];
    onChange(tab.id);
    refs.current[destino]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={alPresionarTecla}
      className={cn(
        "flex gap-1 overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/60 p-1",
        className,
      )}
    >
      {tabs.map((tab, indice) => {
        const activo = tab.id === value;
        const Icono = tab.icono;
        return (
          <button
            key={tab.id}
            ref={(elemento) => {
              refs.current[indice] = elemento;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={activo}
            aria-controls={`panel-${tab.id}`}
            tabIndex={activo ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60",
              activo
                ? "bg-zinc-800 text-zinc-50 shadow-sm"
                : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200",
            )}
          >
            {Icono ? <Icono className="size-3.5" aria-hidden /> : null}
            {tab.punto ? (
              <span className={cn("size-1.5 rounded-full", tab.punto)} aria-hidden />
            ) : null}
            <span>{tab.etiqueta}</span>
            {tab.contador !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  activo ? "bg-emerald-500/20 text-emerald-200" : "bg-zinc-800 text-zinc-500",
                )}
              >
                {tab.contador}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
