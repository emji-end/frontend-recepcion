"use client";

import { useState, type FormEvent } from "react";
import { CalendarClock, Loader2, Save, UserRound, Wrench, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  categoriaTipoEquipo,
  type CategoriaEquipo,
  type TipoEquipo,
} from "@/core/domain/equipo";
import {
  formatearBs,
  type CambiosOrden,
  type OrdenServicio,
} from "@/core/domain/orden";
import { clienteRepository } from "@/core/repositories/local-cliente.repository";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { aDatetimeLocal, formatearFechaHora } from "@/core/utils/tiempos";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import {
  EspecificacionesEquipo,
  type CampoEspecificacion,
  type EspecificacionesEquipoValores,
} from "@/modules/equipos/components/especificaciones-equipo";
import { SelectorTipoEquipo } from "@/modules/equipos/components/selector-tipo-equipo";

interface EditarOrdenFormProps {
  orden: OrdenServicio;
  onGuardada: (orden: OrdenServicio) => void;
  onCancelar: () => void;
}

interface Formulario {
  numeroServicio: string;
  fechaRecepcion: string;
  fechaEntregaEstimada: string;
  clienteNombre: string;
  clienteCelular: string;
  equipoTipo: string;
  equipoTipoEtiqueta: string;
  equipoCategoria: CategoriaEquipo;
  equipoDetalle: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  accesorios: string;
  ubicacion: string;
  reporteProblema: string;
  especificaciones: EspecificacionesEquipoValores;
}

function estadoInicial(orden: OrdenServicio): Formulario {
  return {
    numeroServicio: orden.numeroServicio,
    fechaRecepcion: aDatetimeLocal(new Date(orden.fechaRecepcion)),
    fechaEntregaEstimada: orden.fechaEntregaEstimada
      ? aDatetimeLocal(new Date(orden.fechaEntregaEstimada))
      : "",
    clienteNombre: orden.clienteNombre,
    clienteCelular: orden.clienteCelular,
    equipoTipo: orden.equipoTipo,
    equipoTipoEtiqueta: orden.equipoTipoEtiqueta,
    equipoCategoria: orden.equipoCategoria,
    equipoDetalle: orden.equipoDetalle,
    marca: orden.marca,
    modelo: orden.modelo,
    numeroSerie: orden.numeroSerie,
    accesorios: orden.accesorios,
    ubicacion: orden.ubicacion,
    reporteProblema: orden.reporteProblema,
    especificaciones: {
      ram: orden.ram,
      procesador: orden.procesador,
      almacenamiento: orden.almacenamiento,
      tipoImpresora: orden.tipoImpresora,
      estadoConsumible: orden.estadoConsumible,
      observacionesEquipo: orden.observacionesEquipo,
    },
  };
}

/**
 * Edición de los datos de recepción y del equipo.
 * Cada guardado exitoso registra `actualizadoEn` y un evento EDICION en el
 * historial (visible en la pestaña "Flujo y Tiempos").
 */
export function EditarOrdenForm({ orden, onGuardada, onCancelar }: EditarOrdenFormProps) {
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

  function construirCambios(): CambiosOrden {
    const esComputo = formulario.equipoCategoria === "COMPUTO";
    const esImpresora = formulario.equipoCategoria === "IMPRESORA";
    const recepcionOriginal = aDatetimeLocal(new Date(orden.fechaRecepcion));
    const entregaOriginal = orden.fechaEntregaEstimada
      ? aDatetimeLocal(new Date(orden.fechaEntregaEstimada))
      : "";
    return {
      numeroServicio: formulario.numeroServicio.trim(),
      fechaRecepcion:
        formulario.fechaRecepcion === recepcionOriginal
          ? orden.fechaRecepcion
          : formulario.fechaRecepcion
            ? new Date(formulario.fechaRecepcion).toISOString()
            : orden.fechaRecepcion,
      fechaEntregaEstimada:
        formulario.fechaEntregaEstimada === entregaOriginal
          ? orden.fechaEntregaEstimada
          : formulario.fechaEntregaEstimada
            ? new Date(formulario.fechaEntregaEstimada).toISOString()
            : undefined,
      clienteNombre: formulario.clienteNombre.trim(),
      clienteCelular: formulario.clienteCelular.trim(),
      equipoTipo: formulario.equipoTipo,
      equipoTipoEtiqueta: formulario.equipoTipoEtiqueta,
      equipoCategoria: formulario.equipoCategoria,
      equipoDetalle: formulario.equipoDetalle.trim(),
      marca: formulario.marca.trim(),
      modelo: formulario.modelo.trim(),
      numeroSerie: formulario.numeroSerie.trim(),
      accesorios: formulario.accesorios.trim(),
      ubicacion: formulario.ubicacion.trim(),
      ram: esComputo ? formulario.especificaciones.ram.trim() : "",
      procesador: esComputo ? formulario.especificaciones.procesador.trim() : "",
      almacenamiento: esComputo ? formulario.especificaciones.almacenamiento.trim() : "",
      tipoImpresora: esImpresora ? formulario.especificaciones.tipoImpresora.trim() : "",
      estadoConsumible: esImpresora ? formulario.especificaciones.estadoConsumible.trim() : "",
      observacionesEquipo: formulario.especificaciones.observacionesEquipo.trim(),
      reporteProblema: formulario.reporteProblema.trim(),
    };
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
      const actualizada = await ordenRepository.update(orden.id, construirCambios(), {
        usuarioId: usuario.id,
        descripcion: "Edición de recepción y equipo",
      });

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

  return (
    <form onSubmit={(evento) => void guardar(evento)} noValidate className="space-y-4">
      <div className="rounded-lg border border-sky-500/30 bg-sky-500/[0.05] px-3 py-2 text-[11px] text-sky-200">
        Está editando una orden ya registrada. Al guardar se actualizará{" "}
        <span className="font-semibold">actualizadoEn</span> y quedará un evento{" "}
        <span className="font-semibold">EDICIÓN</span> en el historial con su usuario y la fecha.
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <CalendarClock className="size-4 text-emerald-400" aria-hidden />
            Fechas
          </CardTitle>
          <CardDescription>Puede corregir la recepción o reprogramar la entrega.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <Field label="Fecha y hora de recepción" htmlFor="editar-fechaRecepcion">
            <Input
              id="editar-fechaRecepcion"
              type="datetime-local"
              value={formulario.fechaRecepcion}
              onChange={(evento) => cambiar("fechaRecepcion", evento.target.value)}
            />
          </Field>
          <Field
            label="Entrega estimada"
            htmlFor="editar-fechaEntrega"
            hint="Vacía = sin fecha prometida."
          >
            <Input
              id="editar-fechaEntrega"
              type="datetime-local"
              value={formulario.fechaEntregaEstimada}
              onChange={(evento) => cambiar("fechaEntregaEstimada", evento.target.value)}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <UserRound className="size-4 text-emerald-400" aria-hidden />
            Cliente y N° de servicio
          </CardTitle>
          <CardDescription>
            Si el cliente ya existe, los datos también se actualizan en su ficha.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <Field label="N° Servicio" htmlFor="editar-numero">
            <Input
              id="editar-numero"
              value={formulario.numeroServicio}
              onChange={(evento) => cambiar("numeroServicio", evento.target.value)}
            />
          </Field>
          <Field label="Cliente" htmlFor="editar-cliente">
            <Input
              id="editar-cliente"
              value={formulario.clienteNombre}
              onChange={(evento) => cambiar("clienteNombre", evento.target.value)}
            />
          </Field>
          <Field label="Celular" htmlFor="editar-celular">
            <Input
              id="editar-celular"
              inputMode="tel"
              value={formulario.clienteCelular}
              onChange={(evento) => cambiar("clienteCelular", evento.target.value)}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <Wrench className="size-4 text-emerald-400" aria-hidden />
            Equipo y especificaciones
          </CardTitle>
          <CardDescription>
            Tipo, marca, serie, accesorios y campos técnicos según la categoría.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Tipo de equipo" htmlFor="editar-equipoTipo">
              <SelectorTipoEquipo
                id="editar-equipoTipo"
                value={formulario.equipoTipo}
                etiquetaActual={formulario.equipoTipoEtiqueta}
                onChange={elegirTipoEquipo}
              />
            </Field>
            <Field label="Detalle corto" htmlFor="editar-equipoDetalle">
              <Input
                id="editar-equipoDetalle"
                value={formulario.equipoDetalle}
                onChange={(evento) => cambiar("equipoDetalle", evento.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Marca" htmlFor="editar-marca">
              <Input
                id="editar-marca"
                value={formulario.marca}
                onChange={(evento) => cambiar("marca", evento.target.value)}
              />
            </Field>
            <Field label="Modelo" htmlFor="editar-modelo">
              <Input
                id="editar-modelo"
                value={formulario.modelo}
                onChange={(evento) => cambiar("modelo", evento.target.value)}
              />
            </Field>
            <Field label="N° de serie" htmlFor="editar-serie">
              <Input
                id="editar-serie"
                value={formulario.numeroSerie}
                onChange={(evento) => cambiar("numeroSerie", evento.target.value)}
              />
            </Field>
          </div>

          <EspecificacionesEquipo
            categoria={categoria}
            valores={formulario.especificaciones}
            onCambio={cambiarEspecificacion}
            idPrefix="editar"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={categoria === "IMPRESORA" ? "Accesorios / cables" : "Accesorios"}
              htmlFor="editar-accesorios"
            >
              <Input
                id="editar-accesorios"
                value={formulario.accesorios}
                onChange={(evento) => cambiar("accesorios", evento.target.value)}
              />
            </Field>
            <Field label="Ubicación física" htmlFor="editar-ubicacion">
              <Input
                id="editar-ubicacion"
                value={formulario.ubicacion}
                onChange={(evento) => cambiar("ubicacion", evento.target.value)}
              />
            </Field>
          </div>

          <Field label="Problema reportado" htmlFor="editar-problema">
            <Textarea
              id="editar-problema"
              rows={3}
              value={formulario.reporteProblema}
              onChange={(evento) => cambiar("reporteProblema", evento.target.value)}
            />
          </Field>
        </CardContent>
      </Card>

      {error ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-zinc-500">
          Última edición: {formatearFechaHora(orden.actualizadoEn)} ·{" "}
          {orden.actualizadoPor ?? "sin usuario"} · Total actual {formatearBs(orden.totalBs)}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancelar} disabled={guardando}>
            <X aria-hidden />
            Cancelar
          </Button>
          <Button type="submit" size="sm" disabled={guardando}>
            {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
            {guardando ? "Guardando…" : "Guardar cambios"}
          </Button>
        </div>
      </div>
    </form>
  );
}
