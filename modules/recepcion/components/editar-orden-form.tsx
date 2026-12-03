"use client";

import type { OrdenServicio } from "@/core/domain/orden";
import { EditarOrdenAcciones } from "@/modules/recepcion/components/editar-orden-acciones";
import { EditarOrdenClienteCard } from "@/modules/recepcion/components/editar-orden-cliente-card";
import { EditarOrdenEquipoCard } from "@/modules/recepcion/components/editar-orden-equipo-card";
import { EditarOrdenFechasCard } from "@/modules/recepcion/components/editar-orden-fechas-card";
import { useEditarOrdenForm } from "@/modules/recepcion/hooks/use-editar-orden-form";

interface EditarOrdenFormProps {
  orden: OrdenServicio;
  onGuardada: (orden: OrdenServicio) => void;
  onCancelar: () => void;
}

/**
 * Edición de los datos de recepción y del equipo.
 * Cada guardado exitoso registra `actualizadoEn` y un evento EDICION en el
 * historial (visible en la pestaña "Flujo y Tiempos").
 */
export function EditarOrdenForm({ orden, onGuardada, onCancelar }: EditarOrdenFormProps) {
  const {
    formulario,
    error,
    guardando,
    categoria,
    cambiar,
    cambiarEspecificacion,
    elegirTipoEquipo,
    guardar,
  } = useEditarOrdenForm({ orden, onGuardada });

  return (
    <form onSubmit={(evento) => void guardar(evento)} noValidate className="space-y-4">
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/[0.05] px-3 py-2 text-[11px] text-sky-200">
        Está editando una orden ya registrada. Al guardar se actualizará{" "}
        <span className="font-semibold">actualizadoEn</span> y quedará un evento{" "}
        <span className="font-semibold">EDICIÓN</span> en el historial con su usuario y la fecha.
      </div>

      <EditarOrdenFechasCard formulario={formulario} onCambiar={cambiar} />

      <EditarOrdenClienteCard formulario={formulario} onCambiar={cambiar} />

      <EditarOrdenEquipoCard
        formulario={formulario}
        categoria={categoria}
        onCambiar={cambiar}
        onCambiarEspecificacion={cambiarEspecificacion}
        onElegirTipoEquipo={elegirTipoEquipo}
      />

      <EditarOrdenAcciones
        orden={orden}
        error={error}
        guardando={guardando}
        onCancelar={onCancelar}
      />
    </form>
  );
}
