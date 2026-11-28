"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  EQUIPO_TIPOS,
  ETIQUETA_EQUIPO,
  type EquipoTipo,
  type OrdenServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { aDatetimeLocal } from "@/core/utils/tiempos";

interface RecepcionFormProps {
  /** Si se entrega, la página decide a dónde navegar después de guardar. */
  onCreada?: (orden: OrdenServicio) => void;
}

interface Formulario {
  numeroServicio: string;
  fechaEntregaEstimada: string;
  clienteNombre: string;
  clienteCelular: string;
  equipoTipo: EquipoTipo;
  equipoDetalle: string;
  marca: string;
  modelo: string;
  numeroSerie: string;
  accesorios: string;
  ubicacion: string;
  reporteProblema: string;
  tecnicoAsignado: string;
}

type Errores = Partial<Record<keyof Formulario, string>>;

const FORMULARIO_INICIAL: Formulario = {
  numeroServicio: "",
  fechaEntregaEstimada: "",
  clienteNombre: "",
  clienteCelular: "",
  equipoTipo: "LAPTOP",
  equipoDetalle: "",
  marca: "",
  modelo: "",
  numeroSerie: "",
  accesorios: "",
  ubicacion: "",
  reporteProblema: "",
  tecnicoAsignado: "",
};

function fechaEstimadaPorDefecto(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 2);
  fecha.setHours(18, 0, 0, 0);
  return aDatetimeLocal(fecha);
}

function validar(datos: Formulario): Errores {
  const errores: Errores = {};

  if (!datos.numeroServicio.trim()) {
    errores.numeroServicio = "Ingrese el N° de servicio de la boleta.";
  }
  if (datos.clienteNombre.trim().length < 3) {
    errores.clienteNombre = "Ingrese el nombre completo del cliente.";
  }
  if (datos.clienteCelular.replace(/\D/g, "").length < 7) {
    errores.clienteCelular = "Ingrese un celular válido (mínimo 7 dígitos).";
  }
  if (datos.reporteProblema.trim().length < 5) {
    errores.reporteProblema = "Describa el problema reportado por el cliente.";
  }

  return errores;
}

export function RecepcionForm({ onCreada }: RecepcionFormProps) {
  const router = useRouter();
  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_INICIAL);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  // La fecha sugerida se calcula en el cliente para no fijarla en el prerender.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      setFormulario((previo) =>
        previo.fechaEntregaEstimada
          ? previo
          : { ...previo, fechaEntregaEstimada: fechaEstimadaPorDefecto() },
      );
    }, 0);
    return () => clearTimeout(temporizador);
  }, []);

  // Sugiere el siguiente número de servicio a partir del último registrado.
  useEffect(() => {
    let activo = true;
    void ordenRepository.getAll().then((ordenes) => {
      if (!activo) return;
      const maximo = ordenes.reduce((max, orden) => {
        const numero = Number.parseInt(orden.numeroServicio.replace(/\D/g, ""), 10);
        return Number.isFinite(numero) ? Math.max(max, numero) : max;
      }, 0);
      setFormulario((previo) =>
        previo.numeroServicio
          ? previo
          : { ...previo, numeroServicio: String(maximo + 1).padStart(4, "0") },
      );
    });
    return () => {
      activo = false;
    };
  }, []);

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]): void {
    setFormulario((previo) => ({ ...previo, [campo]: valor }));
    setErrores((previos) => ({ ...previos, [campo]: undefined }));
  }

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const nuevosErrores = validar(formulario);
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setEnviando(true);
    setErrorGeneral(null);
    try {
      const creada = await ordenRepository.create({
        numeroServicio: formulario.numeroServicio,
        clienteNombre: formulario.clienteNombre,
        clienteCelular: formulario.clienteCelular,
        equipoTipo: formulario.equipoTipo,
        equipoDetalle: formulario.equipoDetalle,
        marca: formulario.marca,
        modelo: formulario.modelo,
        numeroSerie: formulario.numeroSerie,
        accesorios: formulario.accesorios,
        ubicacion: formulario.ubicacion,
        reporteProblema: formulario.reporteProblema,
        tecnicoAsignado: formulario.tecnicoAsignado || undefined,
        fechaEntregaEstimada: formulario.fechaEntregaEstimada
          ? new Date(formulario.fechaEntregaEstimada).toISOString()
          : undefined,
      });

      if (onCreada) {
        onCreada(creada);
      } else {
        router.push(`/ordenes/${creada.id}`);
      }
    } catch (error) {
      setErrorGeneral(
        error instanceof Error ? error.message : "No se pudo registrar la recepción.",
      );
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={(evento) => void enviar(evento)} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>
            <Save className="size-4 text-emerald-400" aria-hidden />
            Recepción rápida
          </CardTitle>
          <CardDescription>
            Espejo de la boleta física: registre el equipo antes de pasarlo al técnico. Se guarda
            con la fecha y hora del ingreso.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="N° Servicio" htmlFor="numeroServicio" required error={errores.numeroServicio}>
              <Input
                id="numeroServicio"
                inputMode="numeric"
                autoFocus
                placeholder="0045"
                value={formulario.numeroServicio}
                onChange={(evento) => cambiar("numeroServicio", evento.target.value)}
              />
            </Field>

            <Field
              label="Entrega estimada"
              htmlFor="fechaEntregaEstimada"
              hint="Fecha y hora prometida al cliente."
            >
              <Input
                id="fechaEntregaEstimada"
                type="datetime-local"
                value={formulario.fechaEntregaEstimada}
                onChange={(evento) => cambiar("fechaEntregaEstimada", evento.target.value)}
              />
            </Field>

            <Field label="Cliente" htmlFor="clienteNombre" required error={errores.clienteNombre}>
              <Input
                id="clienteNombre"
                placeholder="Nombre y apellido"
                value={formulario.clienteNombre}
                onChange={(evento) => cambiar("clienteNombre", evento.target.value)}
              />
            </Field>

            <Field
              label="Celular"
              htmlFor="clienteCelular"
              required
              error={errores.clienteCelular}
              hint="Ej: 71234567 (se añade 591 para WhatsApp)."
            >
              <Input
                id="clienteCelular"
                inputMode="tel"
                placeholder="71234567"
                value={formulario.clienteCelular}
                onChange={(evento) => cambiar("clienteCelular", evento.target.value)}
              />
            </Field>

            <Field label="Equipo" htmlFor="equipoTipo">
              <Select
                id="equipoTipo"
                value={formulario.equipoTipo}
                onChange={(evento) => cambiar("equipoTipo", evento.target.value as EquipoTipo)}
              >
                {EQUIPO_TIPOS.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {ETIQUETA_EQUIPO[tipo]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Marca / modelo / accesorios"
              htmlFor="equipoDetalle"
              hint="Incluya cargador, funda u otros accesorios."
            >
              <Input
                id="equipoDetalle"
                placeholder="Lenovo IdeaPad 3 + cargador"
                value={formulario.equipoDetalle}
                onChange={(evento) => cambiar("equipoDetalle", evento.target.value)}
              />
            </Field>

            <Field label="Marca" htmlFor="marca">
              <Input
                id="marca"
                placeholder="Lenovo"
                value={formulario.marca}
                onChange={(evento) => cambiar("marca", evento.target.value)}
              />
            </Field>

            <Field label="Modelo" htmlFor="modelo">
              <Input
                id="modelo"
                placeholder="IdeaPad 3"
                value={formulario.modelo}
                onChange={(evento) => cambiar("modelo", evento.target.value)}
              />
            </Field>

            <Field label="N° de serie" htmlFor="numeroSerie">
              <Input
                id="numeroSerie"
                placeholder="Opcional"
                value={formulario.numeroSerie}
                onChange={(evento) => cambiar("numeroSerie", evento.target.value)}
              />
            </Field>

            <Field label="Accesorios recibidos" htmlFor="accesorios">
              <Input
                id="accesorios"
                placeholder="Cargador, funda, mouse…"
                value={formulario.accesorios}
                onChange={(evento) => cambiar("accesorios", evento.target.value)}
              />
            </Field>

            <Field label="Ubicación física" htmlFor="ubicacion">
              <Input
                id="ubicacion"
                placeholder="Estante 2 / fila 3"
                value={formulario.ubicacion}
                onChange={(evento) => cambiar("ubicacion", evento.target.value)}
              />
            </Field>

            <Field
              label="Problema reportado"
              htmlFor="reporteProblema"
              required
              error={errores.reporteProblema}
              className="md:col-span-2"
            >
              <Textarea
                id="reporteProblema"
                rows={3}
                placeholder="El cliente indica que el equipo no enciende, se apaga solo…"
                value={formulario.reporteProblema}
                onChange={(evento) => cambiar("reporteProblema", evento.target.value)}
              />
            </Field>

            <Field
              label="Técnico asignado (opcional)"
              htmlFor="tecnicoAsignado"
              hint="Puede asignarlo ahora o después en el detalle."
            >
              <Input
                id="tecnicoAsignado"
                placeholder="Nombre del técnico"
                value={formulario.tecnicoAsignado}
                onChange={(evento) => cambiar("tecnicoAsignado", evento.target.value)}
              />
            </Field>
          </div>

          {errorGeneral ? (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {errorGeneral}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-zinc-500">
              Se registra en estado <span className="text-zinc-300">RECIBIDO</span> y comienza el
              control de tiempos.
            </p>
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link href="/">Cancelar</Link>
              </Button>
              <Button type="submit" disabled={enviando}>
                {enviando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                {enviando ? "Guardando…" : "Registrar recepción"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
