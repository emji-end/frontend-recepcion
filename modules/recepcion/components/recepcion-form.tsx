"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { RecepcionAcciones } from "@/modules/recepcion/components/recepcion-acciones";
import { RecepcionClienteCard } from "@/modules/recepcion/components/recepcion-cliente-card";
import { RecepcionEquipoCard } from "@/modules/recepcion/components/recepcion-equipo-card";
import { RecepcionFechasCard } from "@/modules/recepcion/components/recepcion-fechas-card";
import { RecepcionProblemaCard } from "@/modules/recepcion/components/recepcion-problema-card";
import { RecepcionVentasCard } from "@/modules/recepcion/components/recepcion-ventas-card";
import { useRecepcionForm } from "@/modules/recepcion/hooks/use-recepcion-form";

interface RecepcionFormProps {
  /** Si se entrega, la página decide a dónde navegar después de guardar. */
  onCreada?: (orden: OrdenServicio) => void;
}

export function RecepcionForm({ onCreada }: RecepcionFormProps) {
  const {
    formulario,
    ventas,
    errores,
    errorGeneral,
    enviando,
    vinculado,
    categoria,
    buscandoCliente,
    sugerencias,
    totalVentas,
    entregaHoy,
    cambiar,
    cambiarEspecificacion,
    elegirTipoEquipo,
    vincularCliente,
    desvincularCliente,
    agregarVenta,
    actualizarVenta,
    eliminarVenta,
    enviar,
  } = useRecepcionForm({ onCreada });

  return (
    <form onSubmit={(evento) => void enviar(evento)} noValidate className="space-y-4">
      {/* 1. Fechas: primero lo que define el control de tiempos. */}
      <RecepcionFechasCard
        formulario={formulario}
        errores={errores}
        entregaHoy={entregaHoy}
        onCambiar={cambiar}
      />

      {/* 2. Cliente con búsqueda de recurrentes. */}
      <RecepcionClienteCard
        formulario={formulario}
        errores={errores}
        sugerencias={sugerencias}
        vinculado={vinculado}
        buscandoCliente={buscandoCliente}
        onCambiar={cambiar}
        onVincular={vincularCliente}
        onDesvincular={desvincularCliente}
      />

      {/* 3. Equipo y especificaciones dinámicas. */}
      <RecepcionEquipoCard
        formulario={formulario}
        categoria={categoria}
        onCambiar={cambiar}
        onCambiarEspecificacion={cambiarEspecificacion}
        onElegirTipoEquipo={elegirTipoEquipo}
      />

      {/* 4. Problema reportado y técnico. */}
      <RecepcionProblemaCard formulario={formulario} errores={errores} onCambiar={cambiar} />

      {/* 5. Ventas adicionales / upgrades. */}
      <RecepcionVentasCard
        ventas={ventas}
        errorVentas={errores.ventas}
        totalVentas={totalVentas}
        onAgregar={agregarVenta}
        onActualizar={actualizarVenta}
        onEliminar={eliminarVenta}
      />

      <RecepcionAcciones
        errorGeneral={errorGeneral}
        enviando={enviando}
        totalVentas={totalVentas}
      />
    </form>
  );
}
