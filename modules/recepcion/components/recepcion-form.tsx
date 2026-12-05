"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { RecepcionAcciones } from "@/modules/recepcion/components/recepcion-acciones";
import { RecepcionClienteCard } from "@/modules/recepcion/components/recepcion-cliente-card";
import { RecepcionEquipoCard } from "@/modules/recepcion/components/recepcion-equipo-card";
import { RecepcionFechasCard } from "@/modules/recepcion/components/recepcion-fechas-card";
import { RecepcionProblemaCard } from "@/modules/recepcion/components/recepcion-problema-card";
import { RecepcionVentasCard } from "@/modules/recepcion/components/recepcion-ventas-card";
import { useRecepcionForm } from "@/modules/recepcion/hooks/use-recepcion-form";
import { EspecificacionesEquipo } from "@/modules/equipos/components/especificaciones-equipo";
import { Card, CardContent } from "@/components/ui/card";
import { Cpu } from "lucide-react";

interface RecepcionFormProps {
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
      {/* 1. Fechas */}
      <RecepcionFechasCard
        formulario={formulario}
        errores={errores}
        entregaHoy={entregaHoy}
        onCambiar={cambiar}
      />

      {/* 2. Cliente + Equipo lado a lado */}
      <div className="grid gap-4 lg:grid-cols-2">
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

        <RecepcionEquipoCard
          formulario={formulario}
          categoria={categoria}
          onCambiar={cambiar}
          onElegirTipoEquipo={elegirTipoEquipo}
        />
      </div>

      {/* 3. Especificaciones técnicas (abajo de las dos cards) */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="mb-3 flex items-center gap-2">
            <Cpu className="size-4 text-emerald-400" aria-hidden />
            <h3 className="text-sm font-medium text-zinc-100">Especificaciones técnicas</h3>
          </div>

          <EspecificacionesEquipo
            categoria={categoria}
            valores={formulario.especificaciones}
            onCambio={cambiarEspecificacion}
            idPrefix="recepcion"
          />
        </CardContent>
      </Card>

      {/* 4. Problema reportado */}
      <RecepcionProblemaCard formulario={formulario} errores={errores} onCambiar={cambiar} />

      {/* 5. Ventas */}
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