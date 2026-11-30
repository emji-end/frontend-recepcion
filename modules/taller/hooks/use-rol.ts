"use client";

import { useSyncExternalStore } from "react";

import {
  puedeVerAreaTecnica,
  type RolUsuario,
  type Usuario,
} from "@/core/domain/usuario";
import {
  EVENTO_ROL,
  leerRol,
  leerUsuario,
  rolEnServidor,
  usuarioEnServidor,
} from "@/core/utils/sesion";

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

function instantaneoUsuario(): Usuario {
  return leerUsuario();
}

export function useRol(): RolUsuario {
  return useSyncExternalStore(suscribir, instantaneo, rolEnServidor);
}

/** Usuario que firma las acciones (demo: selector de la barra superior). */
export function useUsuario(): Usuario {
  return useSyncExternalStore(suscribir, instantaneoUsuario, usuarioEnServidor);
}

/** true solo para técnicos y encargados (nunca para el cliente final). */
export function useAccesoInterno(): boolean {
  return puedeVerAreaTecnica(useRol());
}
