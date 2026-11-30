"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Save,
  ShoppingCart,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { normalizarNombreCliente, type Cliente } from "@/core/domain/cliente";
import { categoriaTipoEquipo, type CategoriaEquipo, type TipoEquipo } from "@/core/domain/equipo";
import {
  crearItemServicio,
  formatearBs,
  generarId,
  normalizarCelularBolivia,
  type ItemServicio,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import {
  EVENTO_ORDENES,
  ordenRepository,
} from "@/core/repositories/local-orden.repository";
import { aDatetimeLocal, formatearFechaHora } from "@/core/utils/tiempos";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import {
  construirClientes,
  type ClienteResumen,
} from "@/modules/clientes/utils/construir-clientes";
import { ClienteSugerencias } from "@/modules/clientes/components/cliente-sugerencias";
import {
  ESPECIFICACIONES_VACIAS,
  EspecificacionesEquipo,
  type CampoEspecificacion,
  type EspecificacionesEquipoValores,
} from "@/modules/equipos/components/especificaciones-equipo";
import { SelectorTipoEquipo } from "@/modules/equipos/components/selector-tipo-equipo";

interface RecepcionFormProps {
  /** Si se entrega, la página decide a dónde navegar después de guardar. */
  onCreada?: (orden: OrdenServicio) => void;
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
  tecnicoAsignado: string;
  especificaciones: EspecificacionesEquipoValores;
}

interface VentaAdicional {
  id: string;
  descripcion: string;
  precio: string;
}

type CampoError =
  | "numeroServicio"
  | "fechaRecepcion"
  | "fechaEntregaEstimada"
  | "clienteNombre"
  | "clienteCelular"
  | "reporteProblema"
  | "ventas";

type Errores = Partial<Record<CampoError, string>>;

const FORMULARIO_INICIAL: Formulario = {
  numeroServicio: "",
  fechaRecepcion: "",
  fechaEntregaEstimada: "",
  clienteNombre: "",
  clienteCelular: "",
  equipoTipo: "LAPTOP",
  equipoTipoEtiqueta: "Laptop",
  equipoCategoria: "COMPUTO",
  equipoDetalle: "",
  marca: "",
  modelo: "",
  numeroSerie: "",
  accesorios: "",
  ubicacion: "",
  reporteProblema: "",
  tecnicoAsignado: "",
  especificaciones: { ...ESPECIFICACIONES_VACIAS },
};

function fechaEstimadaPorDefecto(): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + 2);
  fecha.setHours(18, 0, 0, 0);
  return aDatetimeLocal(fecha);
}

function hoyMismo(): string {
  const ahora = new Date();
  const finDeHoy = new Date(ahora);
  finDeHoy.setHours(18, 0, 0, 0);
  if (finDeHoy.getTime() <= ahora.getTime()) {
    return aDatetimeLocal(new Date(ahora.getTime() + 2 * 60 * 60 * 1000));
  }
  return aDatetimeLocal(finDeHoy);
}

function enDias(dias: number): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  fecha.setHours(18, 0, 0, 0);
  return aDatetimeLocal(fecha);
}

function esMismoDia(fechaLocal: string, referenciaLocal: string): boolean {
  if (!fechaLocal || !referenciaLocal) return false;
  return fechaLocal.slice(0, 10) === referenciaLocal.slice(0, 10);
}

function validar(datos: Formulario, ventas: readonly VentaAdicional[]): Errores {
  const errores: Errores = {};

  if (!datos.numeroServicio.trim()) {
    errores.numeroServicio = "Ingrese el N° de servicio de la boleta.";
  }
  if (!datos.fechaRecepcion) {
    errores.fechaRecepcion = "Indique la fecha y hora de recepción.";
  }
  if (
    datos.fechaRecepcion &&
    datos.fechaEntregaEstimada &&
    new Date(datos.fechaEntregaEstimada).getTime() < new Date(datos.fechaRecepcion).getTime()
  ) {
    errores.fechaEntregaEstimada = "La entrega estimada no puede ser anterior a la recepción.";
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
  for (const venta of ventas) {
    const descripcion = venta.descripcion.trim();
    const precio = Number.parseFloat(venta.precio.replace(",", "."));
    if (!descripcion || !Number.isFinite(precio) || precio < 0) {
      errores.ventas = "Complete la descripción y el precio de cada venta adicional (o elimine la fila).";
      break;
    }
  }

  return errores;
}

export function RecepcionForm({ onCreada }: RecepcionFormProps) {
  const router = useRouter();
  const usuario = useUsuario();
  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_INICIAL);
  const [ventas, setVentas] = useState<VentaAdicional[]>([]);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [clientesResumen, setClientesResumen] = useState<ClienteResumen[]>([]);
  const [vinculado, setVinculado] = useState<ClienteResumen | null>(null);

  // Fechas iniciales calculadas en el cliente para no fijarlas en el prerender.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      setFormulario((previo) => ({
        ...previo,
        fechaRecepcion: previo.fechaRecepcion || aDatetimeLocal(new Date()),
        fechaEntregaEstimada: previo.fechaEntregaEstimada || fechaEstimadaPorDefecto(),
      }));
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

  // Maestro de clientes + clientes históricos derivados de órdenes.
  useEffect(() => {
    let activo = true;
    const cargar = () =>
      void Promise.all([clienteRepository.getAll(), ordenRepository.getAll()]).then(
        ([clientes, ordenes]) => {
          if (!activo) return;
          setClientesResumen(construirClientes(clientes, ordenes));
        },
      );
    const temporizador = setTimeout(cargar, 0);
    window.addEventListener(EVENTO_CLIENTES, cargar);
    window.addEventListener(EVENTO_ORDENES, cargar);
    return () => {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_CLIENTES, cargar);
      window.removeEventListener(EVENTO_ORDENES, cargar);
    };
  }, []);

  const categoria = formulario.equipoCategoria || categoriaTipoEquipo(formulario.equipoTipo);
  const buscandoCliente =
    formulario.clienteNombre.trim().length >= 3 ||
    formulario.clienteCelular.replace(/\D/g, "").length >= 3;

  const sugerencias = useMemo(() => {
    if (vinculado || !buscandoCliente) return [];
    const nombreBuscado = normalizarNombreCliente(formulario.clienteNombre);
    const celularBuscado = normalizarCelularBolivia(formulario.clienteCelular);
    const digitos = celularBuscado.slice(3);

    return clientesResumen
      .filter((cliente) => {
        const porCelular =
          digitos.length >= 3 &&
          (cliente.celularNormalizado.includes(digitos) ||
            cliente.celular.replace(/\D/g, "").includes(digitos));
        const porNombre =
          nombreBuscado.length >= 3 &&
          normalizarNombreCliente(cliente.nombre).includes(nombreBuscado);
        return porCelular || porNombre;
      })
      .slice(0, 3);
  }, [
    vinculado,
    buscandoCliente,
    clientesResumen,
    formulario.clienteNombre,
    formulario.clienteCelular,
  ]);

  const totalVentas = useMemo(
    () =>
      ventas.reduce((total, venta) => {
        const precio = Number.parseFloat(venta.precio.replace(",", "."));
        return total + (Number.isFinite(precio) && precio > 0 ? precio : 0);
      }, 0),
    [ventas],
  );

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]): void {
    setFormulario((previo) => ({ ...previo, [campo]: valor }));
    setErrores((previos) => ({ ...previos, [campo]: undefined }));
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

  function vincularCliente(cliente: ClienteResumen): void {
    setVinculado(cliente);
    setFormulario((previo) => ({
      ...previo,
      clienteNombre: cliente.nombre,
      clienteCelular: cliente.celular || previo.clienteCelular,
    }));
    setErrores((previos) => ({
      ...previos,
      clienteNombre: undefined,
      clienteCelular: undefined,
    }));
  }

  function agregarVenta(): void {
    setVentas((previas) => [...previas, { id: generarId(), descripcion: "", precio: "" }]);
    setErrores((previos) => ({ ...previos, ventas: undefined }));
  }

  function actualizarVenta(id: string, campo: "descripcion" | "precio", valor: string): void {
    setVentas((previas) =>
      previas.map((venta) => (venta.id === id ? { ...venta, [campo]: valor } : venta)),
    );
    setErrores((previos) => ({ ...previos, ventas: undefined }));
  }

  function eliminarVenta(id: string): void {
    setVentas((previas) => previas.filter((venta) => venta.id !== id));
  }

  async function resolverCliente(): Promise<Cliente> {
    const nombre = formulario.clienteNombre.trim();
    const celular = formulario.clienteCelular.trim();
    const normalizado = normalizarCelularBolivia(celular);

    if (vinculado) {
      const previo = await clienteRepository.getById(vinculado.id);
      return clienteRepository.guardar({
        id: vinculado.id,
        nombre,
        celular,
        celularNormalizado: normalizado,
        notas: previo?.notas ?? vinculado.notas,
        creadoEn: previo?.creadoEn ?? vinculado.creadoEn,
        actualizadoEn: new Date().toISOString(),
      });
    }

    if (normalizado.length >= 11) {
      const coincidencias = await clienteRepository.buscar({ celular, limite: 5 });
      const exacto = coincidencias.find(
        (cliente) => cliente.celularNormalizado === normalizado,
      );
      if (exacto) return exacto;
    }

    return clienteRepository.crear({ nombre, celular });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const nuevasErrores = validar(formulario, ventas);
    setErrores(nuevasErrores);
    if (Object.keys(nuevasErrores).length > 0) return;

    setEnviando(true);
    setErrorGeneral(null);
    try {
      const cliente = await resolverCliente();
      const itemsVenta: ItemServicio[] = ventas.flatMap((venta) => {
        const descripcion = venta.descripcion.trim();
        const precio = Number.parseFloat(venta.precio.replace(",", "."));
        if (!descripcion || !Number.isFinite(precio)) return [];
        return [
          crearItemServicio({
            tipo: "VENTA",
            descripcion,
            precioBs: precio,
            manoObraModo: "SIN_DESGLOSE",
            aprobado: true,
            ventaAdicional: true,
          }),
        ];
      });

      const creada = await ordenRepository.create({
        numeroServicio: formulario.numeroServicio,
        fechaRecepcion: formulario.fechaRecepcion
          ? new Date(formulario.fechaRecepcion).toISOString()
          : undefined,
        fechaEntregaEstimada: formulario.fechaEntregaEstimada
          ? new Date(formulario.fechaEntregaEstimada).toISOString()
          : undefined,
        clienteId: cliente.id,
        clienteNombre: formulario.clienteNombre,
        clienteCelular: formulario.clienteCelular,
        equipoTipo: formulario.equipoTipo,
        equipoTipoEtiqueta: formulario.equipoTipoEtiqueta,
        equipoCategoria: formulario.equipoCategoria,
        equipoDetalle: formulario.equipoDetalle,
        marca: formulario.marca,
        modelo: formulario.modelo,
        numeroSerie: formulario.numeroSerie,
        accesorios: formulario.accesorios,
        ubicacion: formulario.ubicacion,
        ram: categoria === "COMPUTO" ? formulario.especificaciones.ram : "",
        procesador: categoria === "COMPUTO" ? formulario.especificaciones.procesador : "",
        almacenamiento:
          categoria === "COMPUTO" ? formulario.especificaciones.almacenamiento : "",
        tipoImpresora:
          categoria === "IMPRESORA" ? formulario.especificaciones.tipoImpresora : "",
        estadoConsumible:
          categoria === "IMPRESORA" ? formulario.especificaciones.estadoConsumible : "",
        observacionesEquipo: formulario.especificaciones.observacionesEquipo,
        reporteProblema: formulario.reporteProblema,
        tecnicoAsignado: formulario.tecnicoAsignado || undefined,
        usuarioId: usuario.id,
        items: itemsVenta,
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

  const entregaHoy = esMismoDia(
    formulario.fechaEntregaEstimada,
    formulario.fechaRecepcion,
  );

  return (
    <form onSubmit={(evento) => void enviar(evento)} noValidate className="space-y-4">
      {/* 1. Fechas: primero lo que define el control de tiempos. */}
      <Card className="border-emerald-500/25 bg-emerald-500/[0.03]">
        <CardHeader>
          <CardTitle>
            <CalendarClock className="size-4 text-emerald-400" aria-hidden />
            Fechas de recepción y entrega
          </CardTitle>
          <CardDescription>
            La recepción arranca el control de tiempos. Por defecto es ahora, pero puede editarla si
            la boleta es de otro momento.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Fecha y hora de recepción"
              htmlFor="fechaRecepcion"
              required
              error={errores.fechaRecepcion}
              hint="Se usa para calcular el tiempo en taller y las alertas de SLA."
            >
              <Input
                id="fechaRecepcion"
                type="datetime-local"
                value={formulario.fechaRecepcion}
                onChange={(evento) => cambiar("fechaRecepcion", evento.target.value)}
              />
            </Field>

            <Field
              label="Fecha y hora de entrega estimada"
              htmlFor="fechaEntregaEstimada"
              error={errores.fechaEntregaEstimada}
              hint="Puede quedar vacía si todavía no hay fecha prometida."
            >
              <Input
                id="fechaEntregaEstimada"
                type="datetime-local"
                value={formulario.fechaEntregaEstimada}
                onChange={(evento) => cambiar("fechaEntregaEstimada", evento.target.value)}
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
              <Clock className="size-3" aria-hidden />
              Atajos
            </span>
            <Button
              type="button"
              variant={entregaHoy ? "default" : "outline"}
              size="sm"
              onClick={() => cambiar("fechaEntregaEstimada", hoyMismo())}
            >
              <CalendarDays aria-hidden />
              Hoy mismo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => cambiar("fechaEntregaEstimada", enDias(1))}
            >
              Mañana
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => cambiar("fechaEntregaEstimada", enDias(2))}
            >
              +2 días
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => cambiar("fechaEntregaEstimada", "")}
            >
              Sin fecha
            </Button>
          </div>

          {formulario.fechaEntregaEstimada ? (
            <p className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
              <Badge variant={entregaHoy ? "success" : "neutral"}>
                {entregaHoy ? "Entrega hoy" : "Entrega prometida"}
              </Badge>
              {formatearFechaHora(new Date(formulario.fechaEntregaEstimada).toISOString())}
              <span className="text-zinc-600">·</span>
              Recepción {formulario.fechaRecepcion
                ? formatearFechaHora(new Date(formulario.fechaRecepcion).toISOString())
                : "—"}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {/* 2. Cliente con búsqueda de recurrentes. */}
      <Card>
        <CardHeader>
          <CardTitle>
            <UserRound className="size-4 text-emerald-400" aria-hidden />
            Cliente
          </CardTitle>
          <CardDescription>
            Escriba el celular o el nombre: si ya está registrado, vincule la orden para conservar su
            historial.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Nombre del cliente" htmlFor="clienteNombre" required error={errores.clienteNombre}>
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
          </div>

          <ClienteSugerencias
            sugerencias={sugerencias}
            vinculado={vinculado}
            onVincular={vincularCliente}
            onDesvincular={() => setVinculado(null)}
            buscando={buscandoCliente}
          />
        </CardContent>
      </Card>

      {/* 3. Equipo y especificaciones dinámicas. */}
      <Card>
        <CardHeader>
          <CardTitle>
            <Wrench className="size-4 text-emerald-400" aria-hidden />
            Equipo recibido
          </CardTitle>
          <CardDescription>
            Tipo de equipo y especificaciones técnicas según la categoría. Puede agregar tipos nuevos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Tipo de equipo" htmlFor="equipoTipo">
              <SelectorTipoEquipo
                id="equipoTipo"
                value={formulario.equipoTipo}
                etiquetaActual={formulario.equipoTipoEtiqueta}
                onChange={elegirTipoEquipo}
              />
            </Field>

            <Field
              label="Detalle corto del equipo"
              htmlFor="equipoDetalle"
              hint="Ej: Lenovo IdeaPad 3 + cargador."
            >
              <Input
                id="equipoDetalle"
                placeholder="Marca / modelo / accesorios incluidos"
                value={formulario.equipoDetalle}
                onChange={(evento) => cambiar("equipoDetalle", evento.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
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
          </div>

          <EspecificacionesEquipo
            categoria={categoria}
            valores={formulario.especificaciones}
            onCambio={cambiarEspecificacion}
            idPrefix="recepcion"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label={categoria === "IMPRESORA" ? "Accesorios / cables" : "Accesorios recibidos"}
              htmlFor="accesorios"
            >
              <Input
                id="accesorios"
                placeholder="Cargador, funda, cables, bandeja…"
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
          </div>
        </CardContent>
      </Card>

      {/* 4. Problema reportado y técnico. */}
      <Card>
        <CardHeader>
          <CardTitle>
            <CheckCircle2 className="size-4 text-emerald-400" aria-hidden />
            Recepción y problema reportado
          </CardTitle>
          <CardDescription>
            Lo que el cliente declara al dejar el equipo. El diagnóstico se completa después.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Field label="N° Servicio" htmlFor="numeroServicio" required error={errores.numeroServicio}>
            <Input
              id="numeroServicio"
              inputMode="numeric"
              placeholder="0045"
              value={formulario.numeroServicio}
              onChange={(evento) => cambiar("numeroServicio", evento.target.value)}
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
        </CardContent>
      </Card>

      {/* 5. Ventas adicionales / upgrades. */}
      <Card className="border-amber-500/25 bg-amber-500/[0.02]">
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>
              <ShoppingCart className="size-4 text-amber-400" aria-hidden />
              Ventas adicionales / upgrades
            </CardTitle>
            <CardDescription>
              Insumos o mejoras que el cliente acepta al dejar el equipo (ej. RAM de 4 GB para llegar
              a 8 GB). Se suman al total de la orden como venta adicional.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={agregarVenta} className="shrink-0">
            <Plus aria-hidden />
            Agregar venta
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {ventas.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-700 bg-zinc-950/40 px-3 py-4 text-center text-xs text-zinc-500">
              Sin ventas adicionales. La cotización de servicios se completa en el detalle de la orden.
            </p>
          ) : (
            <ul className="space-y-2">
              {ventas.map((venta) => (
                <li key={venta.id} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
                  <Input
                    aria-label="Descripción de la venta adicional"
                    placeholder="Ej: Memoria RAM 4 GB DDR4"
                    value={venta.descripcion}
                    onChange={(evento) =>
                      actualizarVenta(venta.id, "descripcion", evento.target.value)
                    }
                  />
                  <Input
                    aria-label="Precio de la venta adicional en bolivianos"
                    inputMode="decimal"
                    placeholder="Bs."
                    value={venta.precio}
                    onChange={(evento) => actualizarVenta(venta.id, "precio", evento.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => eliminarVenta(venta.id)}
                    aria-label="Eliminar venta adicional"
                    className="text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {errores.ventas ? (
            <p className="text-[11px] font-medium text-red-400">{errores.ventas}</p>
          ) : null}

          {totalVentas > 0 ? (
            <p className="flex items-center justify-between border-t border-amber-500/20 pt-2 text-xs">
              <span className="text-zinc-400">
                {ventas.length} venta(s) adicional(es) · se registran aprobadas
              </span>
              <span className="font-semibold tabular-nums text-amber-300">
                {formatearBs(totalVentas)}
              </span>
            </p>
          ) : null}
        </CardContent>
      </Card>

      {errorGeneral ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {errorGeneral}
        </p>
      ) : null}

      <Card>
        <CardContent className="flex flex-col-reverse gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] text-zinc-500">
            <p>
              Se registra en estado <span className="text-zinc-300">RECIBIDO</span> y comienza el
              control de tiempos.
            </p>
            <p className="mt-0.5">
              Total inicial:{" "}
              <span className="font-semibold text-zinc-300">{formatearBs(totalVentas)}</span> en
              ventas adicionales.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">Cancelar</Link>
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              {enviando ? "Guardando…" : "Registrar recepción"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
