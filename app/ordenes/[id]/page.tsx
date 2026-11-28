"use client";

import { Suspense, use, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Loader2,
  Lock,
  MessageCircle,
  RotateCcw,
  Save,
  UserRound,
  Wrench,
} from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import { META_ESTADO, FLUJO_ESTADOS, TRANSICIONES_PERMITIDAS, type EstadoOrden } from "@/core/domain/estados";
import { calcularSaldo, ETIQUETA_EQUIPO, formatearBs, type OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  calcularTiempoEstado,
  estadoActualDe,
  formatearFechaHora,
  META_ALERTA,
} from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp, mensajeEstadoOrden } from "@/core/utils/whatsapp";
import { CotizadorServicios } from "@/modules/diagnostico/components/cotizador-servicios";
import { ChecklistQa } from "@/modules/qa/components/checklist-qa";
import { BitacoraNotas } from "@/modules/seguimiento/components/bitacora-notas";
import { SolucionProblema } from "@/modules/solucion/components/solucion-problema";
import { SugerenciasObservaciones } from "@/modules/sugerencias/components/sugerencias-observaciones";
import { useAccesoInterno } from "@/modules/taller/hooks/use-rol";

export default function OrdenDetallePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CargandoOrden />}>
      <ContenidoOrden params={params} />
    </Suspense>
  );
}

function ContenidoOrden({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [orden, setOrden] = useState<OrdenServicio | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    void ordenRepository
      .getById(id)
      .then((encontrada) => {
        if (!activo) return;
        setOrden(encontrada);
        setCargando(false);
      })
      .catch((problema: unknown) => {
        if (!activo) return;
        setErrorCarga(
          problema instanceof Error ? problema.message : "No se pudo cargar la orden.",
        );
        setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [id]);

  if (cargando) {
    return <CargandoOrden />;
  }

  if (errorCarga || !orden) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <AlertTriangle className="mx-auto size-8 text-amber-400" aria-hidden />
        <h1 className="text-lg font-semibold text-zinc-100">Orden no encontrada</h1>
        <p className="text-sm text-zinc-400">
          {errorCarga ?? "El enlace no corresponde a ninguna orden guardada."}
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/">
            <ArrowLeft aria-hidden />
            Volver al tablero
          </Link>
        </Button>
      </div>
    );
  }

  return <DetalleOrden key={orden.id} orden={orden} onActualizada={setOrden} />;
}

function DetalleOrden({
  orden,
  onActualizada,
}: {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}) {
  const accesoInterno = useAccesoInterno();
  const [tecnico, setTecnico] = useState(
    orden.tecnicos.length > 0 ? orden.tecnicos.join(", ") : orden.tecnicoAsignado,
  );
  const [diagnostico, setDiagnostico] = useState(orden.diagnosticoObservaciones);
  const [guardandoTecnico, setGuardandoTecnico] = useState(false);
  const [guardandoDiagnostico, setGuardandoDiagnostico] = useState(false);
  const [cambiandoA, setCambiandoA] = useState<EstadoOrden | null>(null);
  const [correccion, setCorreccion] = useState<EstadoOrden>(() => estadoActualDe(orden));
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const estado = estadoActualDe(orden);
  const tiempo = calcularTiempoEstado(orden);
  const alerta = META_ALERTA[tiempo.alerta];
  const transiciones = TRANSICIONES_PERMITIDAS[estado];
  const enlaceEstado = orden.clienteCelular
    ? generarEnlaceWhatsapp(orden.clienteCelular, mensajeEstadoOrden(orden))
    : undefined;

  async function cambiarEstado(destino: EstadoOrden): Promise<void> {
    setCambiandoA(destino);
    setError(null);
    setAviso(null);
    try {
      const actualizada = await ordenRepository.cambiarEstado(orden.id, destino, "tecnico");
      onActualizada(actualizada);
      setCorreccion(destino);
      setAviso(`Estado actualizado a ${META_ESTADO[destino].etiqueta}.`);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo cambiar el estado.");
    } finally {
      setCambiandoA(null);
    }
  }

  /** Corrige manualmente un estado (clic equivocado), dejando rastro en la bitácora. */
  async function aplicarCorreccion(): Promise<void> {
    if (correccion === estado) return;

    const destino = correccion;
    setCambiandoA(destino);
    setError(null);
    setAviso(null);
    try {
      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        destino,
        "mostrador",
        `Corrección manual: ${META_ESTADO[estado].etiqueta} → ${META_ESTADO[destino].etiqueta}`,
      );
      onActualizada(actualizada);
      setAviso(`Estado corregido a ${META_ESTADO[destino].etiqueta}.`);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo corregir el estado.");
    } finally {
      setCambiandoA(null);
    }
  }

  async function guardarTecnico(): Promise<void> {
    setGuardandoTecnico(true);
    setError(null);
    try {
      const nombres = tecnico
        .split(",")
        .map((nombre) => nombre.trim())
        .filter(Boolean);
      const actualizada = await ordenRepository.update(orden.id, {
        tecnicoAsignado: nombres[0] ?? "",
        tecnicos: nombres,
      });
      onActualizada(actualizada);
      setAviso("Técnico actualizado.");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo asignar el técnico.");
    } finally {
      setGuardandoTecnico(false);
    }
  }

  async function guardarDiagnostico(): Promise<void> {
    setGuardandoDiagnostico(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.update(orden.id, {
        diagnosticoObservaciones: diagnostico.trim(),
      });
      onActualizada(actualizada);
      setAviso("Diagnóstico guardado.");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar el diagnóstico.");
    } finally {
      setGuardandoDiagnostico(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Volver al tablero
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
              Orden N° {orden.numeroServicio}
            </h1>
            <EstadoBadge estado={estado} />
            {orden.requiereRevision ? (
              <Badge variant="warning" title={orden.motivosRevision.join("\n")}>
                <AlertTriangle className="size-3" aria-hidden />
                Requiere revisión
              </Badge>
            ) : null}
            <Badge className={alerta.badge}>
              <CalendarClock className="size-3" aria-hidden />
              {tiempo.texto}
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            {orden.clienteNombre} · {ETIQUETA_EQUIPO[orden.equipoTipo]}
            {orden.equipoDetalle ? ` · ${orden.equipoDetalle}` : ""} · Ingreso{" "}
            {formatearFechaHora(orden.fechaRecepcion)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {enlaceEstado ? (
            <Button asChild variant="whatsapp" size="sm">
              <a href={enlaceEstado} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden />
                Avisar estado
              </a>
            </Button>
          ) : (
            <Button variant="whatsapp" size="sm" disabled>
              <MessageCircle aria-hidden />
              Avisar estado
            </Button>
          )}
        </div>
      </div>

      {error ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}
      {aviso ? (
        <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
          {aviso}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-5">
        <div className="space-y-4 xl:col-span-3">
          {orden.requiereRevision ? (
            <Card className="border-amber-500/40 bg-amber-500/[0.04]">
              <CardContent className="space-y-1 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <AlertTriangle className="size-4" aria-hidden />
                  Este registro necesita revisión
                </p>
                <ul className="list-inside list-disc text-[11px] text-amber-200/90">
                  {orden.motivosRevision.map((motivo) => (
                    <li key={motivo}>{motivo}</li>
                  ))}
                </ul>
                {orden.origen ? (
                  <p className="pt-1 text-[10px] text-zinc-500">
                    Origen: {orden.origen.sourceFile} · {orden.origen.sourceSheet} · fila{" "}
                    {orden.origen.sourceRow}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Datos de recepción</CardTitle>
              <CardDescription>Copia digital de la boleta física.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <Dato etiqueta="Cliente" valor={orden.clienteNombre} />
                <Dato
                  etiqueta="Celular"
                  valor={
                    <a
                      href={`tel:${orden.clienteCelular}`}
                      className="text-zinc-200 hover:text-emerald-300"
                    >
                      {orden.clienteCelular}
                    </a>
                  }
                />
                <Dato etiqueta="Equipo" valor={ETIQUETA_EQUIPO[orden.equipoTipo]} />
                <Dato etiqueta="Marca" valor={orden.marca || "—"} />
                <Dato etiqueta="Modelo" valor={orden.modelo || "—"} />
                <Dato etiqueta="N° de serie" valor={orden.numeroSerie || "—"} />
                <Dato etiqueta="Accesorios" valor={orden.accesorios || "—"} />
                <Dato etiqueta="Ubicación física" valor={orden.ubicacion || "—"} />
                <Dato
                  etiqueta="Detalle del equipo"
                  valor={orden.equipoDetalle || "—"}
                  className="sm:col-span-2"
                />
                <Dato
                  etiqueta="Problema reportado"
                  valor={orden.reporteProblema}
                  className="sm:col-span-2"
                />
                <Dato etiqueta="Sucursal" valor={orden.sucursal} />
                <Dato
                  etiqueta="Técnico(s) asignado(s)"
                  valor={orden.tecnicos.length > 0 ? orden.tecnicos.join(", ") : "Sin asignar"}
                />
                <Dato etiqueta="Recepción" valor={formatearFechaHora(orden.fechaRecepcion)} />
                <Dato etiqueta="Diagnóstico" valor={formatearFechaHora(orden.fechaDiagnostico)} />
                <Dato
                  etiqueta="Entrega estimada"
                  valor={formatearFechaHora(orden.fechaEntregaEstimada)}
                />
                <Dato etiqueta="Entrega real" valor={formatearFechaHora(orden.fechaEntregaReal)} />
                <Dato
                  etiqueta="Total aprobado"
                  valor={
                    <span className="font-semibold text-emerald-400">
                      {formatearBs(orden.totalBs)}
                    </span>
                  }
                />
                <Dato etiqueta="Costo servicio" valor={formatearBs(orden.costoServicio)} />
                <Dato etiqueta="Costo repuestos" valor={formatearBs(orden.costoProducto)} />
                <Dato etiqueta="Anticipo" valor={formatearBs(orden.anticipo)} />
                <Dato etiqueta="Total cobrado" valor={formatearBs(orden.totalCobrado)} />
                <Dato
                  etiqueta="Saldo pendiente"
                  valor={
                    <span
                      className={
                        calcularSaldo(orden) > 0 ? "font-semibold text-amber-300" : "text-zinc-300"
                      }
                    >
                      {formatearBs(Math.max(0, calcularSaldo(orden)))}
                    </span>
                  }
                />
              </dl>
              {orden.origen ? (
                <p className="mt-3 border-t border-zinc-800 pt-2 text-[10px] text-zinc-500">
                  Importado desde <span className="text-zinc-400">{orden.origen.sourceFile}</span> ·
                  hoja {orden.origen.sourceSheet} · fila {orden.origen.sourceRow} · lote{" "}
                  {orden.origen.importBatchId}
                  {orden.origen.originalId ? ` · ID original ${orden.origen.originalId}` : ""}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <Wrench className="size-4 text-emerald-400" aria-hidden />
                Flujo de la orden
              </CardTitle>
              <CardDescription>
                Cada cambio registra fecha y hora exactas en la bitácora.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
                <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">
                  Estado actual
                </span>
                <EstadoBadge estado={estado} />
                <span className={cn("text-[11px]", alerta.texto)}>{alerta.etiqueta}</span>
              </div>

              {transiciones.length === 0 ? (
                <p className="rounded-md border border-zinc-800 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-500">
                  La orden está entregada. Si se equivocó al marcarla, corríjala con el selector de
                  abajo.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {transiciones.map((destino) => {
                    const esAvance =
                      META_ESTADO[destino].orden > META_ESTADO[estado].orden;
                    return (
                      <Button
                        key={destino}
                        size="sm"
                        variant={esAvance ? "default" : "outline"}
                        onClick={() => void cambiarEstado(destino)}
                        disabled={cambiandoA !== null}
                      >
                        {cambiandoA === destino ? (
                          <Loader2 className="animate-spin" aria-hidden />
                        ) : (
                          <ArrowRight aria-hidden />
                        )}
                        {META_ESTADO[destino].etiqueta}
                      </Button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2 border-t border-zinc-800 pt-3">
                <p className="text-[11px] text-zinc-500">
                  ¿Se equivocó de estado? Seleccione el correcto y aplique la corrección. Queda
                  registrada en la bitácora con fecha y hora.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Select
                    aria-label="Corregir estado de la orden"
                    value={correccion}
                    onChange={(evento) => setCorreccion(evento.target.value as EstadoOrden)}
                    disabled={cambiandoA !== null}
                  >
                    {FLUJO_ESTADOS.map((valor) => (
                      <option key={valor} value={valor}>
                        {META_ESTADO[valor].etiqueta}
                      </option>
                    ))}
                  </Select>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void aplicarCorreccion()}
                    disabled={correccion === estado || cambiandoA !== null}
                    className="shrink-0"
                  >
                    {cambiandoA === correccion && correccion !== estado ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <RotateCcw aria-hidden />
                    )}
                    Aplicar corrección
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>
                <UserRound className="size-4 text-emerald-400" aria-hidden />
                Evaluación técnica
              </CardTitle>
              <CardDescription>Asigne el técnico y registre el diagnóstico.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Técnicos asignados" htmlFor="tecnico" hint="Separe varios nombres con coma.">
                <div className="flex gap-2">
                  <Input
                    id="tecnico"
                    value={tecnico}
                    onChange={(evento) => setTecnico(evento.target.value)}
                    placeholder="Ej: Felix, Mateo"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void guardarTecnico()}
                    disabled={guardandoTecnico || tecnico.trim() === orden.tecnicoAsignado}
                  >
                    {guardandoTecnico ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <Save aria-hidden />
                    )}
                    Guardar
                  </Button>
                </div>
              </Field>

              <Field
                label="Diagnóstico / observaciones"
                htmlFor="diagnostico"
                hint="Se incluye en el mensaje de WhatsApp y en el reporte Excel."
              >
                <Textarea
                  id="diagnostico"
                  rows={4}
                  value={diagnostico}
                  onChange={(evento) => setDiagnostico(evento.target.value)}
                  placeholder="Ej: Disco con sectores dañados, se recomienda cambio de SSD…"
                />
              </Field>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={() => void guardarDiagnostico()}
                  disabled={
                    guardandoDiagnostico || diagnostico.trim() === orden.diagnosticoObservaciones
                  }
                >
                  {guardandoDiagnostico ? (
                    <Loader2 className="animate-spin" aria-hidden />
                  ) : (
                    <Save aria-hidden />
                  )}
                  Guardar diagnóstico
                </Button>
              </div>
            </CardContent>
          </Card>

          <BitacoraNotas orden={orden} onActualizada={onActualizada} />

          {accesoInterno ? (
            <section className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-3">
              <div className="flex items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                <Lock className="size-3.5" aria-hidden />
                Uso interno · oculto para el cliente
              </div>
              <SolucionProblema
                key={`solucion-${orden.id}`}
                orden={orden}
                onActualizada={onActualizada}
              />
              <SugerenciasObservaciones
                key={`sugerencias-${orden.id}`}
                orden={orden}
                onActualizada={onActualizada}
              />
            </section>
          ) : null}
        </div>

        <div className="space-y-4 xl:col-span-2">
          <CotizadorServicios orden={orden} onActualizada={onActualizada} />
          <ChecklistQa orden={orden} onActualizada={onActualizada} />
        </div>
      </div>
    </div>
  );
}

function Dato({
  etiqueta,
  valor,
  className,
}: {
  etiqueta: string;
  valor: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {etiqueta}
      </dt>
      <dd className="mt-0.5 break-words text-sm text-zinc-200">{valor}</dd>
    </div>
  );
}

function CargandoOrden() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-zinc-500">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-xs uppercase tracking-[0.2em]">Cargando orden…</p>
    </div>
  );
}

