"use client";

import { useCallback, useEffect, useState } from "react";

import type { OrdenServicio } from "@/core/domain/orden";
import { puedeVerAreaTecnica } from "@/core/domain/usuario";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { esOrdenActiva } from "@/core/utils/tiempos";
import { TallerAccesoRestringido } from "@/modules/taller/components/taller-acceso-restringido";
import { TallerCabecera } from "@/modules/taller/components/taller-cabecera";
import { TallerDetalleOrden } from "@/modules/taller/components/taller-detalle-orden";
import { TallerKpis } from "@/modules/taller/components/taller-kpis";
import { TallerListaOrdenes } from "@/modules/taller/components/taller-lista-ordenes";
import { useRol } from "@/modules/taller/hooks/use-rol";

/**
 * ÁREA TÉCNICA (uso interno).
 * Solo técnicos y encargados. Nunca se enlaza desde la boleta ni desde
 * los mensajes que recibe el cliente final.
 */
export default function AreaTecnicaPage() {
  const rol = useRol();
  const permitido = puedeVerAreaTecnica(rol);

  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async (): Promise<void> => {
    const lista = await ordenRepository.getAll();
    setOrdenes(lista);
    setCargando(false);
    setSeleccionadaId((actual) => {
      if (actual && lista.some((orden) => orden.id === actual)) return actual;
      const activa = lista.find(esOrdenActiva);
      return activa?.id ?? lista[0]?.id ?? null;
    });
  }, []);

  useEffect(() => {
    if (!permitido) return;
    // Carga diferida para no encadenar renders dentro del efecto.
    const temporizador = setTimeout(() => void cargar(), 0);
    const alCambiar = () => void cargar();
    window.addEventListener(EVENTO_ORDENES, alCambiar);
    return () => {
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_ORDENES, alCambiar);
    };
  }, [permitido, cargar]);

  if (!permitido) {
    return <TallerAccesoRestringido rol={rol} />;
  }

  const activas = ordenes.filter(esOrdenActiva);
  const conSolucion = ordenes.filter(
    (orden) =>
      Boolean(orden.solucionProblema.trabajoRealizado.trim()) ||
      Boolean(orden.solucionProblema.causaRaiz.trim()),
  ).length;
  const sugerenciasPendientes = ordenes.reduce(
    (total, orden) => total + orden.sugerencias.filter((sugerencia) => !sugerencia.atendida).length,
    0,
  );
  const seleccionada = ordenes.find((orden) => orden.id === seleccionadaId) ?? null;

  function actualizar(actualizada: OrdenServicio): void {
    setOrdenes((previas) =>
      previas.map((orden) => (orden.id === actualizada.id ? actualizada : orden)),
    );
  }

  return (
    <div className="space-y-5">
      <TallerCabecera rol={rol} cargando={cargando} onActualizar={() => void cargar()} />

      <TallerKpis
        activas={activas.length}
        conSolucion={conSolucion}
        sugerenciasPendientes={sugerenciasPendientes}
      />

      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <TallerListaOrdenes
          ordenes={ordenes}
          seleccionadaId={seleccionadaId}
          cargando={cargando}
          onSeleccionar={setSeleccionadaId}
        />

        <div className="space-y-4">
          <TallerDetalleOrden orden={seleccionada} onActualizada={actualizar} />
        </div>
      </div>
    </div>
  );
}
