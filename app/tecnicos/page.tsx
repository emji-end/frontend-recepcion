"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Plus, RefreshCw, Timer, Users, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { OrdenServicio } from "@/core/domain/orden";
import type { NivelTecnico, RendimientoTecnico, Tecnico } from "@/core/domain/tecnico";
import { normalizarNombreTecnico } from "@/core/domain/tecnico";
import {
  META_ROL,
  puedeAdministrarCatalogo,
  puedeVerAreaTecnica,
} from "@/core/domain/usuario";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { tecnicoRepository } from "@/core/repositories/local-tecnico.repository";
import { estadoActualDe, esOrdenActiva } from "@/core/utils/tiempos";
import { useRol } from "@/modules/taller/hooks/use-rol";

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

  const rendimiento = useMemo<RendimientoTecnico[]>(() => {
    return tecnicos.map((tecnico) => {
      const clave = normalizarNombreTecnico(tecnico.nombre);
      const asignadas = ordenes.filter((orden) =>
        orden.tecnicos.some((nombre) => normalizarNombreTecnico(nombre) === clave) ||
        normalizarNombreTecnico(orden.tecnicoAsignado) === clave,
      );
      const entregadas = asignadas.filter((orden) => estadoActualDe(orden) === "ENTREGADO");
      const conFecha = entregadas.filter((orden) => orden.fechaEntregaReal);
      const promedioDias =
        conFecha.length === 0
          ? null
          : conFecha.reduce((total, orden) => {
              const inicio = new Date(orden.fechaRecepcion).getTime();
              const fin = new Date(orden.fechaEntregaReal ?? "").getTime();
              return total + Math.max(0, (fin - inicio) / 86_400_000);
            }, 0) / conFecha.length;

      return {
        tecnico,
        asignados: asignadas.length,
        activos: asignadas.filter(esOrdenActiva).length,
        entregados: entregadas.length,
        sinSolucion: asignadas.filter((orden) => estadoActualDe(orden) === "SIN_SOLUCION").length,
        totalAprobadoBs: asignadas.reduce((total, orden) => total + orden.totalBs, 0),
        promedioDias,
      };
    });
  }, [tecnicos, ordenes]);

  const resumenTiempos = useMemo(() => {
    const activos = rendimiento.reduce((total, fila) => total + fila.activos, 0);
    const entregados = rendimiento.reduce((total, fila) => total + fila.entregados, 0);
    const promedios = rendimiento
      .map((fila) => fila.promedioDias)
      .filter((valor): valor is number => valor !== null);
    return {
      activos,
      entregados,
      promedio: promedios.length
        ? promedios.reduce((total, valor) => total + valor, 0) / promedios.length
        : null,
    };
  }, [rendimiento]);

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
            <Users className="size-5 text-emerald-400" aria-hidden />
            Técnicos y tiempos
          </h1>
          <p className="text-xs text-zinc-500">
            Maestro del taller, carga activa y rendimiento calculado desde las órdenes. Los nombres
            se comparan sin distinguir mayúsculas ni acentos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="neutral">Modo: {META_ROL[rol].etiqueta}</Badge>
          {puedeVerAreaTecnica(rol) ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/taller">
                Área técnica
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => void sincronizarNombres()} disabled={sincronizando}>
            {sincronizando ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
            Sincronizar nombres
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Técnicos</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{tecnicos.length}</p>
          <p className="text-[11px] text-zinc-500">En el maestro del taller</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Órdenes activas</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-400">
            {resumenTiempos.activos}
          </p>
          <p className="text-[11px] text-zinc-500">Asignadas y en taller</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Promedio de entrega</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">
            {resumenTiempos.promedio === null ? "—" : `${resumenTiempos.promedio.toFixed(1)} d`}
          </p>
          <p className="text-[11px] text-zinc-500">Recepción → entrega real</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Entregados</p>
          <p className="mt-1 flex items-center gap-1.5 text-2xl font-bold tabular-nums text-zinc-50">
            <Timer className="size-4 text-zinc-500" aria-hidden />
            {resumenTiempos.entregados}
          </p>
          <p className="text-[11px] text-zinc-500">Órdenes cerradas</p>
        </Card>
      </div>

      {administra ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
              Nuevo técnico
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-[1fr_9rem_1fr_8rem_auto]">
            <Input
              placeholder="Nombre"
              value={nuevo.nombre}
              onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))}
              aria-label="Nombre del técnico"
            />
            <Select
              value={nuevo.nivel}
              onChange={(e) => setNuevo((n) => ({ ...n, nivel: e.target.value }))}
              aria-label="Nivel"
            >
              <option value="Básico">Básico</option>
              <option value="Intermedio">Intermedio</option>
              <option value="Avanzado">Avanzado</option>
            </Select>
            <Input
              placeholder="Especialidad"
              value={nuevo.especialidad}
              onChange={(e) => setNuevo((n) => ({ ...n, especialidad: e.target.value }))}
              aria-label="Especialidad"
            />
            <Select
              value={nuevo.sucursal}
              onChange={(e) => setNuevo((n) => ({ ...n, sucursal: e.target.value }))}
              aria-label="Sucursal"
            >
              <option value="La Paz">La Paz</option>
              <option value="El Alto">El Alto</option>
            </Select>
            <Button onClick={() => void agregar()}>
              <Plus aria-hidden /> Agregar
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <Card className="overflow-hidden">
        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando técnicos…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-3 py-2.5 font-semibold">Técnico</th>
                  <th className="px-3 py-2.5 font-semibold">Nivel</th>
                  <th className="px-3 py-2.5 font-semibold">Especialidad</th>
                  <th className="px-3 py-2.5 font-semibold">Sucursal</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Asignados</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Activos</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Entregados</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Prom. días</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Total Bs.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {rendimiento.map((fila) => (
                  <tr key={fila.tecnico.id} className="hover:bg-zinc-800/40">
                    <td className="px-3 py-2.5">
                      <span className="font-medium text-zinc-100">{fila.tecnico.nombre}</span>
                      {fila.tecnico.requiereRevision ? (
                        <Badge variant="warning" className="ml-2">
                          Revisar
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-400">
                      {fila.tecnico.nivel || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-400">
                      {fila.tecnico.especialidad || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-400">
                      {fila.tecnico.sucursal || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {fila.asignados}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-300">
                      {fila.activos}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {fila.entregados}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                      {fila.promedioDias === null ? "—" : fila.promedioDias.toFixed(1)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {fila.totalAprobadoBs.toFixed(2)}
                    </td>
                  </tr>
                ))}
                {rendimiento.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-sm text-zinc-500">
                      Sin técnicos registrados. Importe la hoja “Técnicos” o agregue uno.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
        <Wrench className="size-3" aria-hidden />
        “Sincronizar nombres” crea técnicos faltantes desde las órdenes, sin fusionar nombres
        distintos. Quedan marcados para revisión.
      </p>
    </div>
  );
}
