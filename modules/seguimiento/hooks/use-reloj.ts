"use client";

import { useSyncExternalStore } from "react";

/**
 * Reloj compartido para recalcular tiempos cada minuto.
 *
 * `useSyncExternalStore` evita leer `Date.now()` durante el prerender
 * (Cache Components lo rechaza): el servidor siempre ve 0 y el cliente
 * actualiza el valor después de hidratar.
 */
let relojActual = 0;
const oyentes = new Set<() => void>();
let temporizador: ReturnType<typeof setInterval> | null = null;

function suscribir(oyente: () => void): () => void {
  relojActual = Date.now();
  oyentes.add(oyente);
  if (temporizador === null) {
    temporizador = setInterval(() => {
      relojActual = Date.now();
      for (const notificar of oyentes) notificar();
    }, 60_000);
  }
  return () => {
    oyentes.delete(oyente);
    if (oyentes.size === 0 && temporizador !== null) {
      clearInterval(temporizador);
      temporizador = null;
    }
  };
}

function leer(): number {
  return relojActual;
}

function leerEnServidor(): number {
  return 0;
}

/** Milisegundos actuales, 0 durante el prerender. */
export function useAhora(): number {
  return useSyncExternalStore(suscribir, leer, leerEnServidor);
}
