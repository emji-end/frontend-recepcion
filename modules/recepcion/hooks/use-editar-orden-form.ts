"use client";

import { useState, type FormEvent } from "react";

import { categoriaTipoEquipo, type TipoEquipo } from "@/core/domain/equipo";
import type { OrdenServicio } from "@/core/domain/orden";
import { clienteRepository } from "@/core/repositories/local-cliente.repository";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import type { CampoEspecificacion } from "@/modules/equipos/components/especificaciones-equipo";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import {
  construirCambios,
  estadoInicial,
  type Formulario,
} from "@/modules/recepcion/utils/editar-orden-formulario";

export interface UseEditarOrdenFormProps {
  orden: OrdenServicio;
  onGuardada: (orden: OrdenServicio) => void;
}

export interface UseEditarOrdenFormResultado {
  formulario: Formulario;
  error: string | null;
  guardando: boolean;
  categoria: ReturnType<typeof categoriaTipoEquipo>;
  cambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  cambiarEspecificacion: (campo: CampoEspecificacion, valor: string) => void;
  elegirTipoEquipo: (tipo: TipoEquipo) => void;
  guardar: (evento: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useEditarOrdenForm({
  orden,
  onGuardada,
}: UseEditarOrdenFormProps): UseEditarOrdenFormResultado {
  const usuario = useUsuario();
  const [formulario, setFormulario] = useState<Formulario>(() => estadoInicial(orden));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const categoria = formulario.equipoCategoria || categoriaTipoEquipo(formulario.equipoTipo);

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]): void {
    setFormulario((previo) => ({ ...previo, [campo]: valor }));
    setError(null);
  }

  function cambiarEspecificacion(campo: CampoEspecificacion, valor: string): void {
    setFormulario((previo) => ({
      ...previo,
      especificaciones: { ...previo.especificaciones, [campo]: valor },
    }));
  }

  function elegirTipoEquipo(tipo: TipoEquipo): void {
    setFormulario((previo) => ({
      ...previo,
      equipoTipo: tipo.id,
      equipoTipoEtiqueta: tipo.etiqueta,
      equipoCategoria: tipo.categoria,
    }));
  }

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (!formulario.numeroServicio.trim()) {
      setError("El N° de servicio no puede quedar vacío.");
      return;
    }
    if (formulario.clienteNombre.trim().length < 3) {
      setError("Ingrese el nombre completo del cliente.");
      return;
    }
    if (formulario.clienteCelular.replace(/\D/g, "").length < 7) {
      setError("Ingrese un celular válido (mínimo 7 dígitos).");
      return;
    }
    if (
      formulario.fechaEntregaEstimada &&
      formulario.fechaRecepcion &&
      new Date(formulario.fechaEntregaEstimada).getTime() <
        new Date(formulario.fechaRecepcion).getTime()
    ) {
      setError("La entrega estimada no puede ser anterior a la recepción.");
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.update(
        orden.id,
        construirCambios(orden, formulario),
        {
          usuarioId: usuario.id,
          descripcion: "Edición de recepción y equipo",
        },
      );

      // Mantiene sincronizada la ficha del cliente si ya existe en el maestro.
      if (actualizada.clienteId) {
        const cliente = await clienteRepository.getById(actualizada.clienteId);
        if (cliente) {
          await clienteRepository.actualizar(cliente.id, {
            nombre: actualizada.clienteNombre,
            celular: actualizada.clienteCelular,
          });
        }
      }

      onGuardada(actualizada);
    } catch (problema) {
      setError(
        problema instanceof Error ? problema.message : "No se pudieron guardar los cambios.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return {
    formulario,
    error,
    guardando,
    categoria,
    cambiar,
    cambiarEspecificacion,
    elegirTipoEquipo,
    guardar,
  };
}
