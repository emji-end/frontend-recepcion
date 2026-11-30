"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Loader2,
  MessageCircle,
  Pencil,
  Phone,
  Save,
  StickyNote,
  User,
  Wrench,
  X,
} from "lucide-react";

import { Badge, EstadoBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Cliente } from "@/core/domain/cliente";
import {
  calcularSaldo,
  etiquetaEquipoDe,
  formatearBs,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  esEditadaRecientemente,
  estadoActualDe,
  formatearFecha,
  formatearFechaHora,
} from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp } from "@/core/utils/whatsapp";
import { construirClientes, type ClienteResumen } from "@/modules/clientes/utils/construir-clientes";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";

export default function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    const cargar = () =>
      void Promise.all([clienteRepository.getAll(), ordenRepository.getAll()]).then(
        ([listaClientes, listaOrdenes]) => {
          if (!activo) return;
          setClientes(listaClientes);
          setOrdenes(listaOrdenes);
          setCargando(false);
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

  if (cargando) return <Cargando />;

  const resumen = construirClientes(clientes, ordenes).find((item) => item.id === id) ?? null;

  if (!resumen) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
        <User className="mx-auto size-8 text-zinc-500" aria-hidden />
        <h1 className="text-lg font-semibold text-zinc-100">Cliente no encontrado</h1>
        <p className="text-sm text-zinc-400">
          No hay ficha ni órdenes asociadas a este identificador de cliente.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/clientes">
            <ArrowLeft aria-hidden /> Volver a clientes
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <DetalleCliente
      key={resumen.id}
      cliente={resumen}
      onActualizado={(actualizado) => {
        setClientes((previos) => {
          const existe = previos.some((item) => item.id === actualizado.id);
          return existe
            ? previos.map((item) => (item.id === actualizado.id ? actualizado : item))
            : [...previos, actualizado];
        });
      }}
    />
  );
}

function DetalleCliente({
  cliente,
  onActualizado,
}: {
  cliente: ClienteResumen;
  onActualizado: (cliente: Cliente) => void;
}) {
  const ahora = useAhora();
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(cliente.nombre);
  const [celular, setCelular] = useState(cliente.celular);
  const [notas, setNotas] = useState(cliente.notas);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const whatsapp = cliente.celular
    ? generarEnlaceWhatsapp(
        cliente.celular,
        `Hola ${cliente.nombre}, le escribimos de *COMPMASTER · Servicio Técnico*.`,
      )
    : undefined;

  async function guardar(): Promise<void> {
    if (nombre.trim().length < 3) {
      setError("Ingrese el nombre completo del cliente.");
      return;
    }
    if (celular.replace(/\D/g, "").length < 7) {
      setError("Ingrese un celular válido (mínimo 7 dígitos).");
      return;
    }

    setGuardando(true);
    setError(null);
    setAviso(null);
    try {
      const actualizado = cliente.registrado
        ? await clienteRepository.actualizar(cliente.id, { nombre, celular, notas })
        : await clienteRepository.guardar({
            id: cliente.id,
            nombre,
            celular,
            celularNormalizado: cliente.celularNormalizado,
            notas,
            creadoEn: cliente.creadoEn,
            actualizadoEn: new Date().toISOString(),
          });
      onActualizado(actualizado);
      setEditando(false);
      setAviso("Ficha del cliente actualizada.");
    } catch (problema) {
      setError(
        problema instanceof Error ? problema.message : "No se pudo guardar la ficha del cliente.",
      );
    } finally {
      setGuardando(false);
    }
  }

  function cancelar(): void {
    setNombre(cliente.nombre);
    setCelular(cliente.celular);
    setNotas(cliente.notas);
    setEditando(false);
    setError(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/clientes"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-300"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> Volver a clientes
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
              {cliente.nombre}
            </h1>
            {cliente.registrado ? (
              <Badge variant="success">
                <BadgeCheck className="size-3" aria-hidden />
                Ficha registrada
              </Badge>
            ) : (
              <Badge variant="warning">Cliente derivado de órdenes</Badge>
            )}
            {cliente.notas ? (
              <Badge variant="neutral" title={cliente.notas}>
                <StickyNote className="size-3" aria-hidden />
                Con notas
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
            {cliente.celular ? (
              <a href={`tel:${cliente.celular}`} className="inline-flex items-center gap-1">
                <Phone className="size-3" aria-hidden /> {cliente.celular}
              </a>
            ) : (
              <span>Sin celular</span>
            )}
            <span>Cliente desde {formatearFecha(cliente.creadoEn)}</span>
            {cliente.ultimaEdicion ? (
              <span>Última edición de orden: {formatearFechaHora(cliente.ultimaEdicion)}</span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {whatsapp ? (
            <Button asChild variant="whatsapp" size="sm">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden /> WhatsApp
              </a>
            </Button>
          ) : null}
          <Button
            variant={editando ? "secondary" : "outline"}
            size="sm"
            onClick={() => {
              if (editando) cancelar();
              else setEditando(true);
            }}
          >
            <Pencil aria-hidden />
            {editando ? "Cancelar edición" : "Editar datos"}
          </Button>
          <Button asChild size="sm">
            <Link href="/ordenes/nueva">
              <Wrench aria-hidden /> Nueva recepción
            </Link>
          </Button>
        </div>
      </div>

      {!cliente.registrado ? (
        <div className="rounded-lg border border-amber-500/35 bg-amber-500/[0.05] px-3 py-2 text-[11px] text-amber-200">
          Este cliente todavía no tiene ficha propia: se calculó a partir de sus órdenes. Use
          “Editar datos” para registrarlo y poder guardar notas y contacto actualizado.
        </div>
      ) : null}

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

      {editando ? (
        <Card>
          <CardHeader>
            <CardTitle>Datos de la ficha</CardTitle>
            <CardDescription>
              Estos datos se usan en recepciones, avisos de WhatsApp y reportes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" htmlFor="cliente-nombre" required>
                <Input
                  id="cliente-nombre"
                  value={nombre}
                  onChange={(evento) => setNombre(evento.target.value)}
                />
              </Field>
              <Field label="Celular" htmlFor="cliente-celular" required>
                <Input
                  id="cliente-celular"
                  inputMode="tel"
                  value={celular}
                  onChange={(evento) => setCelular(evento.target.value)}
                />
              </Field>
            </div>
            <Field
              label="Notas internas"
              htmlFor="cliente-notas"
              hint="Preferencias, acuerdos, historial de contacto."
            >
              <Textarea
                id="cliente-notas"
                rows={3}
                value={notas}
                onChange={(evento) => setNotas(evento.target.value)}
                placeholder="Ej: prefiere que le avisen por WhatsApp después de las 18:00…"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={cancelar} disabled={guardando}>
                <X aria-hidden />
                Cancelar
              </Button>
              <Button size="sm" onClick={() => void guardar()} disabled={guardando}>
                {guardando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                {guardando ? "Guardando…" : "Guardar ficha"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : cliente.notas ? (
        <Card className="border-amber-500/25 bg-amber-500/[0.03] p-4">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-300">
            <StickyNote className="size-3" aria-hidden />
            Notas del cliente
          </p>
          <p className="mt-1 whitespace-pre-line text-xs text-zinc-300">{cliente.notas}</p>
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Dato
          etiqueta="Órdenes"
          valor={String(cliente.totalOrdenes)}
          detalle={`${cliente.activas} activas · ${cliente.entregadas} entregadas`}
        />
        <Dato etiqueta="Total aprobado" valor={formatearBs(cliente.totalAprobado)} />
        <Dato etiqueta="Total cobrado" valor={formatearBs(cliente.totalCobrado)} />
        <Dato etiqueta="Saldo" valor={formatearBs(cliente.saldo)} detalle="Pendiente de pago" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <Wrench className="size-4 text-emerald-400" aria-hidden />
            Equipos registrados ({cliente.equipos.length})
          </CardTitle>
          <CardDescription>Equipos que este cliente trajo al taller.</CardDescription>
        </CardHeader>
        <CardContent>
          {cliente.equipos.length === 0 ? (
            <p className="text-xs text-zinc-500">Sin equipos registrados.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {cliente.equipos.map((equipo) => (
                <li
                  key={equipo}
                  className="rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-300"
                >
                  {equipo}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Historial de servicios</CardTitle>
          <CardDescription>
            {cliente.ordenes.length} orden(es) · ordenadas de la más reciente a la más antigua.
          </CardDescription>
        </CardHeader>
        {cliente.ordenes.length === 0 ? (
          <CardContent>
            <p className="rounded-lg border border-dashed border-zinc-800 px-3 py-6 text-center text-xs text-zinc-500">
              Este cliente todavía no tiene órdenes registradas.
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-3 py-2.5 font-semibold">N° Servicio</th>
                  <th className="px-3 py-2.5 font-semibold">Ingreso</th>
                  <th className="px-3 py-2.5 font-semibold">Equipo</th>
                  <th className="px-3 py-2.5 font-semibold">Estado</th>
                  <th className="px-3 py-2.5 font-semibold">Técnico</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {cliente.ordenes.map((orden) => (
                  <tr key={orden.id} className="hover:bg-zinc-800/40">
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/ordenes/${orden.id}`}
                        className="font-medium text-zinc-100 hover:text-emerald-300"
                      >
                        {orden.numeroServicio || "S/T"}
                      </Link>
                      {esEditadaRecientemente(orden, ahora) ? (
                        <Badge variant="violet" className="ml-1.5 px-1.5 py-0 text-[9px]">
                          Editado
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-400">
                      {formatearFechaHora(orden.fechaRecepcion)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-300">
                      {etiquetaEquipoDe(orden)}
                      {orden.equipoDetalle ? ` · ${orden.equipoDetalle}` : ""}
                    </td>
                    <td className="px-3 py-2.5">
                      <EstadoBadge estado={estadoActualDe(orden)} />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-zinc-400">
                      {orden.tecnicos.join(", ") || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {formatearBs(orden.totalBs)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-amber-300">
                      {calcularSaldo(orden) > 0 ? formatearBs(calcularSaldo(orden)) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Dato({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">{etiqueta}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-zinc-50">{valor}</p>
      {detalle ? <p className="text-[11px] text-zinc-500">{detalle}</p> : null}
    </Card>
  );
}

function Cargando() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center gap-2 text-zinc-500">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-xs uppercase tracking-[0.2em]">Cargando cliente…</p>
    </div>
  );
}
