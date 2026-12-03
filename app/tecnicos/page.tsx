"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Wrench } from "lucide-react";

import type { OrdenServicio } from "@/core/domain/orden";
import type { NivelTecnico, RendimientoTecnico, Tecnico } from "@/core/domain/tecnico";
import { puedeAdministrarCatalogo } from "@/core/domain/usuario";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { tecnicoRepository } from "@/core/repositories/local-tecnico.repository";
import { useRol } from "@/modules/taller/hooks/use-rol";
import { NuevoTecnicoForm } from "@/modules/tecnicos/components/nuevo-tecnico-form";
import { TecnicosCabecera } from "@/modules/tecnicos/components/tecnicos-cabecera";
import { TecnicosKpis } from "@/modules/tecnicos/components/tecnicos-kpis";
import { TecnicosTabla } from "@/modules/tecnicos/components/tecnicos-tabla";
import { calcularRendimiento, resumirTiempos } from "@/modules/tecnicos/utils/calcular-rendimiento";

export default function TecnicosPage() {
  const rol = useRol();
  const administra = puedeAdministrarCatalogo(rol);
  const [tecnicos, setTecnicos] = useState<Tecnico[]>([]);
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [nuevo, setNuevo] = useState({ nombre: "", nivel: "Intermedio", especialidad: "", sucursal: "La Paz" });
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (): Promise<void> => {
    const [listaTecnicos, listaOrdenes] = await Promise.all([
      tecnicoRepository.getAll(),
      ordenRepository.getAll(),
    ]);
    setTecnicos(listaTecnicos.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    setOrdenes(listaOrdenes);
    setCargando(false);
  }, []);

  useEffect(() => {
    const temporizador = setTimeout(() => void cargar(), 0);
    const alCambiar = () => void cargar();
    window.addEventListener(EVENTO_ORDENES, alCambiar);
    window.addEventListener("compmaster:datos", alCambiar);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_ORDENES, alCambiar);
      window.removeEventListener("compmaster:datos", alCambiar);
    };
  }, [cargar]);

  const rendimiento = useMemo<RendimientoTecnico[]>(
    () => calcularRendimiento(tecnicos, ordenes),
    [tecnicos, ordenes],
  );

  const resumenTiempos = useMemo(() => resumirTiempos(rendimiento), [rendimiento]);

  async function agregar(): Promise<void> {
    if (!nuevo.nombre.trim()) {
      setError("Escriba el nombre del técnico.");
      return;
    }
    setError(null);
    await tecnicoRepository.crear({
      nombre: nuevo.nombre.trim(),
      nivel: nuevo.nivel as NivelTecnico,
      especialidad: nuevo.especialidad.trim(),
      sucursal: nuevo.sucursal,
      telefono: "",
      estado: "Activo",
    });
    setNuevo({ nombre: "", nivel: "Intermedio", especialidad: "", sucursal: "La Paz" });
    await cargar();
  }

  async function sincronizarNombres(): Promise<void> {
    setSincronizando(true);
    const nombres = new Set<string>();
    for (const orden of ordenes) {
      for (const nombre of orden.tecnicos) {
        if (nombre.trim()) nombres.add(nombre.trim());
      }
    }
    for (const nombre of nombres) {
      await tecnicoRepository.asegurarNombre(nombre);
    }
    await cargar();
    setSincronizando(false);
  }

  return (
    <div className="space-y-5">
      <TecnicosCabecera
        rol={rol}
        sincronizando={sincronizando}
        onSincronizar={() => void sincronizarNombres()}
      />

      <TecnicosKpis tecnicos={tecnicos} resumenTiempos={resumenTiempos} />

      {administra ? (
        <NuevoTecnicoForm nuevo={nuevo} setNuevo={setNuevo} onAgregar={() => void agregar()} />
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <TecnicosTabla cargando={cargando} rendimiento={rendimiento} />

      <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
        <Wrench className="size-3" aria-hidden />
        “Sincronizar nombres” crea técnicos faltantes desde las órdenes, sin fusionar nombres
        distintos. Quedan marcados para revisión.
      </p>
    </div>
  );
}
