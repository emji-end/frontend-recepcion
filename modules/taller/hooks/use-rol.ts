"use client";

import { useSyncExternalStore } from "react";

import { puedeVerAreaTecnica, type RolUsuario } from "@/core/domain/usuario";
import { EVENTO_ROL, leerRol, rolEnServidor } from "@/core/utils/sesion";

function suscribir(callback: () => void): () => void {
  const alCambiar = () => callback();
  window.addEventListener(EVENTO_ROL, alCambiar);
  window.addEventListener("storage", alCambiar);
  return () => {
    window.removeEventListener(EVENTO_ROL, alCambiar);
    window.removeEventListener("storage", alCambiar);
  };
}

function instantaneo(): RolUsuario {
  return leerRol();
}

export function useRol(): RolUsuario {
  return useSyncExternalStore(suscribir, instantaneo, rolEnServidor);
}

/** true solo para técnicos y encargados (nunca para el cliente final). */
export function useAccesoInterno(): boolean {
  return puedeVerAreaTecnica(useRol());
}
