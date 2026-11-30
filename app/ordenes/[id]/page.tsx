"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  CalendarClock,
  ClipboardList,
  Loader2,
  Lock,
  MessageCircle,
  Pencil,
  Save,
  ShieldCheck,
  Timer,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmarEliminacion } from "@/components/ui/confirmar-eliminacion";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, type TabDef } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import {
  contarChecklist,
  type OrdenServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  calcularTiempoEstado,
  esEditadaRecientemente,
  estadoActualDe,
  formatearFechaHora,
  META_ALERTA,
  textoUltimaEdicion,
} from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp, mensajeEstadoOrden } from "@/core/utils/whatsapp";
import { CotizadorServicios } from "@/modules/diagnostico/components/cotizador-servicios";
import { EditarOrdenForm } from "@/modules/recepcion/components/editar-orden-form";
import { FlujoOrden } from "@/modules/ordenes/components/flujo-orden";
import { ResumenOrden } from "@/modules/ordenes/components/resumen-orden";
import { ChecklistQa } from "@/modules/qa/components/checklist-qa";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";
import { SolucionProblema } from "@/modules/solucion/components/solucion-problema";
import { SugerenciasObservaciones } from "@/modules/sugerencias/components/sugerencias-observaciones";
import { useAccesoInterno, useUsuario } from "@/modules/taller/hooks/use-rol";

type Pestana = "RESUMEN" | "DIAGNOSTICO" | "COTIZACION" | "FLUJO" | "QA";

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
  const router = useRouter();
  const accesoInterno = useAccesoInterno();
  const usuario = useUsuario();
  const ahora = useAhora();
  const [pestana, setPestana] = useState<Pestana>("RESUMEN");
  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [tecnico, setTecnico] = useState(
    orden.tecnicos.length > 0 ? orden.tecnicos.join(", ") : orden.tecnicoAsignado,
  );
  const [diagnostico, setDiagnostico] = useState(orden.diagnosticoObservaciones);
  const [guardandoTecnico, setGuardandoTecnico] = useState(false);
  const [guardandoDiagnostico, setGuardandoDiagnostico] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const estado = estadoActualDe(orden);
  const tiempo = calcularTiempoEstado(orden, ahora);
  const alerta = META_ALERTA[tiempo.alerta];
  const editadaReciente = esEditadaRecientemente(orden, ahora);
  const ultimaEdicion = textoUltimaEdicion(orden, ahora);
  const enlaceEstado = orden.clienteCelular
    ? generarEnlaceWhatsapp(orden.clienteCelular, mensajeEstadoOrden(orden))
    : undefined;
  const checklistAprobados = contarChecklist(orden.checklistQa);

  const tabs: readonly TabDef<Pestana>[] = [
    {
      id: "RESUMEN",
      etiqueta: "Resumen y Edición",
      icono: ClipboardList,
      contador: editadaReciente ? "editada" : undefined,
    },
    {
      id: "DIAGNOSTICO",
      etiqueta: "Diagnóstico",
      icono: UserRound,
    },
    {
      id: "COTIZACION",
      etiqueta: "Cotización",
      icono: Calculator,
      contador: orden.items.length > 0 ? orden.items.length : undefined,
    },
    {
      id: "FLUJO",
      etiqueta: "Flujo y Tiempos",
      icono: Timer,
      contador: orden.eventos.length,
    },
    {
      id: "QA",
      etiqueta: "Control QA",
      icono: ShieldCheck,
      contador: `${checklistAprobados}/5`,
      punto: checklistAprobados === 5 ? "bg-emerald-400" : "bg-amber-400",
    },
  ];

  function actualizar(actualizada: OrdenServicio, mensaje?: string): void {
    onActualizada(actualizada);
    setError(null);
    if (mensaje) setAviso(mensaje);
  }

  async function guardarTecnico(): Promise<void> {
    setGuardandoTecnico(true);
    setError(null);
    try {
      const nombres = tecnico
        .split(",")
        .map((nombre) => nombre.trim())
        .filter(Boolean);
      const actualizada = await ordenRepository.update(
        orden.id,
        {
          tecnicoAsignado: nombres[0] ?? "",
          tecnicos: nombres,
        },
        {
          usuarioId: usuario.id,
          descripcion: "Evaluación técnica: técnicos asignados",
        },
      );
      actualizar(actualizada, "Técnico actualizado.");
      setTecnico(actualizada.tecnicos.join(", "));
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
      const actualizada = await ordenRepository.update(
        orden.id,
        { diagnosticoObservaciones: diagnostico.trim() },
        {
          usuarioId: usuario.id,
          descripcion: "Diagnóstico técnico actualizado",
        },
      );
      actualizar(actualizada, "Diagnóstico guardado.");
      setDiagnostico(actualizada.diagnosticoObservaciones);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar el diagnóstico.");
    } finally {
      setGuardandoDiagnostico(false);
    }
  }

  async function eliminarRegistro(): Promise<void> {
    await ordenRepository.eliminar(orden.id);
    router.replace("/");
  }

  return (
    <div className="space-y-4">
      {/* Cabecera fija de la orden: contexto, estado, tiempo y acciones rápidas. */}
      <header className="sticky top-14 z-30 -mx-3 -mt-5 border-b border-zinc-800 bg-zinc-950/95 px-3 py-3 backdrop-blur sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] text-zinc-500 transition-colors hover:text-zinc-300"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Volver al tablero
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-zinc-50 sm:text-xl">
                Orden N° {orden.numeroServicio}
              </h1>
              <EstadoBadge estado={estado} />
              {editadaReciente ? (
                <Badge
                  variant="violet"
                  title={ultimaEdicion ?? "Editada en las últimas 24 horas"}
                >
                  <Pencil className="size-3" aria-hidden />
                  Editado recientemente
                </Badge>
              ) : null}
              {orden.requiereRevision ? (
                <Badge variant="warning" title={orden.motivosRevision.join("\n")}>
                  <AlertTriangle className="size-3" aria-hidden />
                  Requiere revisión
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-500">
              {orden.clienteNombre} · {orden.clienteCelular || "sin celular"} ·{" "}
              {orden.equipoTipoEtiqueta} · Ingreso {formatearFechaHora(orden.fechaRecepcion)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge className={alerta.badge} title={alerta.etiqueta}>
              <CalendarClock className="size-3" aria-hidden />
              {tiempo.texto}
            </Badge>
            {ultimaEdicion && !editadaReciente ? (
              <span className="text-[10px] text-zinc-500">{ultimaEdicion}</span>
            ) : null}
            {enlaceEstado ? (
              <Button asChild variant="whatsapp" size="sm">
                <a href={enlaceEstado} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden />
                  WhatsApp
                </a>
              </Button>
            ) : (
              <Button variant="whatsapp" size="sm" disabled>
                <MessageCircle aria-hidden />
                WhatsApp
              </Button>
            )}
            <Button
              size="sm"
              variant={editando ? "secondary" : "default"}
              onClick={() => {
                setEditando((actual) => !actual);
                setPestana("RESUMEN");
                setAviso(null);
              }}
            >
              <Pencil aria-hidden />
              {editando ? "Cerrar edición" : "Editar"}
            </Button>
          </div>
        </div>
      </header>

      <Tabs
        tabs={tabs}
        value={pestana}
        onChange={(id) => setPestana(id)}
        ariaLabel="Secciones de la orden"
      />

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

      {pestana === "RESUMEN" ? (
        <div
          role="tabpanel"
          id="panel-RESUMEN"
          aria-labelledby="tab-RESUMEN"
          className="space-y-4"
        >
          {editando ? (
            <EditarOrdenForm
              orden={orden}
              onGuardada={(actualizada) => {
                const hayCambios = actualizada.eventos.length > orden.eventos.length;
                actualizar(
                  actualizada,
                  hayCambios
                    ? "Orden actualizada y registrada en el historial."
                    : "No había cambios que guardar.",
                );
                setEditando(false);
              }}
              onCancelar={() => setEditando(false)}
            />
          ) : (
            <>
              <ResumenOrden orden={orden} onEditar={() => setEditando(true)} />

              <Card className="border-red-500/30 bg-red-500/[0.03]">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-xs font-semibold text-red-300">
                      <Trash2 className="size-4" aria-hidden />
                      Zona de peligro
                    </p>
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Elimina permanentemente esta orden y su historial local. Se pedirá escribir{" "}
                      <span className="font-semibold text-red-300">ELIMINAR</span> para confirmar.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEliminando(true)}
                    className="shrink-0 border-red-500/40 text-red-300 hover:border-red-500/60 hover:bg-red-500/10 hover:text-red-200"
                  >
                    <Trash2 aria-hidden />
                    Eliminar registro
                  </Button>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      ) : null}

      {pestana === "DIAGNOSTICO" ? (
        <div
          role="tabpanel"
          id="panel-DIAGNOSTICO"
          aria-labelledby="tab-DIAGNOSTICO"
          className="space-y-4"
        >
          <div className={cn("grid gap-4", accesoInterno && "xl:grid-cols-2")}>
              <Card>
                <CardHeader>
                  <CardTitle>
                    <UserRound className="size-4 text-emerald-400" aria-hidden />
                    Evaluación técnica
                  </CardTitle>
                  <CardDescription>
                    Asigne el técnico y registre el diagnóstico. Queda en el historial de la orden.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Field
                    label="Técnicos asignados"
                    htmlFor="tecnico"
                    hint="Separe varios nombres con coma."
                  >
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
                        disabled={
                          guardandoTecnico || tecnico.trim() === orden.tecnicos.join(", ")
                        }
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
                        guardandoDiagnostico ||
                        diagnostico.trim() === orden.diagnosticoObservaciones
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

              {accesoInterno ? (
                <section className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.03] p-3">
                  <div className="flex items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                    <Lock className="size-3.5" aria-hidden />
                    Uso interno · oculto para el cliente
                  </div>
                  <SolucionProblema
                    key={`solucion-${orden.id}`}
                    orden={orden}
                    onActualizada={(actualizada) => actualizar(actualizada)}
                  />
                  <SugerenciasObservaciones
                    key={`sugerencias-${orden.id}`}
                    orden={orden}
                    onActualizada={(actualizada) => actualizar(actualizada)}
                  />
                </section>
              ) : null}
          </div>

          <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-200">Siguiente paso: cotizar</p>
              <p className="text-[11px] text-zinc-500">
                Con el diagnóstico listo, arme la cotización con precio total, mano de obra e
                insumos en su propia pestaña.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => setPestana("COTIZACION")}
              className="shrink-0"
            >
              <Calculator aria-hidden />
              Abrir Cotización
            </Button>
          </Card>
        </div>
      ) : null}

      {pestana === "COTIZACION" ? (
        <div
          role="tabpanel"
          id="panel-COTIZACION"
          aria-labelledby="tab-COTIZACION"
          className="space-y-4"
        >
          <CotizadorServicios
            key={`cotizador-${orden.id}-${orden.items.length}`}
            orden={orden}
            onActualizada={(actualizada) => actualizar(actualizada)}
          />
        </div>
      ) : null}

      {pestana === "FLUJO" ? (
        <div role="tabpanel" id="panel-FLUJO" aria-labelledby="tab-FLUJO">
          <FlujoOrden orden={orden} onActualizada={(actualizada) => actualizar(actualizada)} />
        </div>
      ) : null}

      {pestana === "QA" ? (
        <div
          role="tabpanel"
          id="panel-QA"
          aria-labelledby="tab-QA"
          className="mx-auto max-w-3xl space-y-4"
        >
          <Card className="border-zinc-800 bg-zinc-900/40 p-4">
            <p className="flex items-center gap-2 text-xs text-zinc-400">
              <Wrench className="size-4 text-emerald-400" aria-hidden />
              Complete los 5 controles antes de marcar el equipo como listo. El aviso de WhatsApp se
              habilita al 5/5.
            </p>
          </Card>
          <ChecklistQa
            key={`qa-${orden.id}`}
            orden={orden}
            onActualizada={(actualizada) => actualizar(actualizada)}
          />
        </div>
      ) : null}

      {eliminando ? (
        <ConfirmarEliminacion
          titulo={`Eliminar orden N° ${orden.numeroServicio}`}
          descripcion="Se borrará el registro completo de la orden y su historial local. Esta acción no se puede deshacer."
          detalle={
            <dl className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Cliente</dt>
                <dd className="truncate text-zinc-200">{orden.clienteNombre}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Equipo</dt>
                <dd className="truncate text-zinc-200">{orden.equipoTipoEtiqueta}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Estado</dt>
                <dd className="text-zinc-200">
                  <EstadoBadge estado={estado} />
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.12em] text-zinc-500">Total</dt>
                <dd className="tabular-nums text-zinc-200">{orden.totalBs.toFixed(2)} Bs.</dd>
              </div>
            </dl>
          }
          onCancelar={() => setEliminando(false)}
          onConfirmar={eliminarRegistro}
        />
      ) : null}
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
