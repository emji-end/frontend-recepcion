"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, MessageCircle, Plus, Save, Tags, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/components/ui/utils";
import {
  calcularPendienteBs,
  calcularTotalBs,
  crearItemServicio,
  ETIQUETA_ITEM,
  formatearBs,
  TIPOS_ITEM,
  type ItemServicio,
  type OrdenServicio,
  type TipoItemServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { precioSugerido, type TarifaItem } from "@/core/domain/tarifario";
import { generarEnlaceWhatsapp, mensajeCotizacion } from "@/core/utils/whatsapp";

interface CotizadorServiciosProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

const ESTILO_TIPO: Record<TipoItemServicio, string> = {
  PREVENTIVO: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  REPARACION: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  VENTA: "border-amber-500/40 bg-amber-500/10 text-amber-300",
};

export function CotizadorServicios({ orden, onActualizada }: CotizadorServiciosProps) {
  const [items, setItems] = useState<ItemServicio[]>(orden.items);
  const [tipo, setTipo] = useState<TipoItemServicio>("REPARACION");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [catalogo, setCatalogo] = useState<TarifaItem[]>([]);
  const [catalogoId, setCatalogoId] = useState("");

  useEffect(() => {
    void tarifaRepository.getAll().then((items) => {
      setCatalogo(items.filter((item) => item.activo));
    });
  }, []);

  function cargarDelCatalogo(id: string): void {
    setCatalogoId(id);
    const item = catalogo.find((actual) => actual.id === id);
    if (!item) return;

    setDescripcion(item.nombre);
    setPrecio(String(precioSugerido(item)));
    if (/preventivo|mantenimiento|limpieza|reseteo/i.test(item.nombre)) {
      setTipo("PREVENTIVO");
    } else if (item.categoria === "Repuestos" || /repuesto|bater|pantalla|teclado|ssd|ram/i.test(item.nombre)) {
      setTipo("VENTA");
    } else {
      setTipo("REPARACION");
    }
    setError(null);
  }

  const total = useMemo(() => calcularTotalBs(items), [items]);
  const pendiente = useMemo(() => calcularPendienteBs(items), [items]);

  function agregarItem(): void {
    const descripcionLimpia = descripcion.trim();
    const precioNumero = Number.parseFloat(precio.replace(",", "."));

    if (!descripcionLimpia) {
      setError("Escriba la descripción del servicio o repuesto.");
      return;
    }
    if (!Number.isFinite(precioNumero) || precioNumero < 0) {
      setError("Ingrese un precio válido en Bs.");
      return;
    }

    setItems((previos) => [
      ...previos,
      crearItemServicio({ tipo, descripcion: descripcionLimpia, precioBs: precioNumero }),
    ]);
    setDescripcion("");
    setPrecio("");
    setError(null);
    setMensaje(null);
  }

  function alternarAprobado(id: string): void {
    setItems((previos) =>
      previos.map((item) => (item.id === id ? { ...item, aprobado: !item.aprobado } : item)),
    );
    setMensaje(null);
  }

  function eliminarItem(id: string): void {
    setItems((previos) => previos.filter((item) => item.id !== id));
    setMensaje(null);
  }

  async function guardar(): Promise<void> {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.actualizarItems(orden.id, items);
      onActualizada(actualizada);
      setMensaje("Cotización guardada.");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar la cotización.");
    } finally {
      setGuardando(false);
    }
  }

  const puedeAvisar = items.length > 0 && Boolean(orden.clienteCelular);
  const enlaceWhatsapp = puedeAvisar
    ? generarEnlaceWhatsapp(orden.clienteCelular, mensajeCotizacion({ ...orden, items }))
    : undefined;

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <CardTitle>Cotización</CardTitle>
          <CardDescription>Preventivo, reparación y venta de repuestos en Bs.</CardDescription>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Total aprobado</p>
          <p className="text-xl font-bold tabular-nums text-emerald-400">{formatearBs(total)}</p>
          {pendiente > 0 ? (
            <p className="text-[11px] text-amber-400">Pendiente: {formatearBs(pendiente)}</p>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Tags className="size-4 shrink-0 text-zinc-500" aria-hidden />
          <Select
            aria-label="Cargar ítem del tarifario"
            value={catalogoId}
            onChange={(evento) => cargarDelCatalogo(evento.target.value)}
          >
            <option value="">Cargar desde el tarifario…</option>
            {catalogo.map((item) => (
              <option key={item.id} value={item.id}>
                {item.categoria} · {item.nombre} — {formatearBs(precioSugerido(item))}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-2 sm:grid-cols-[7rem_1fr_6.5rem_auto]">
          <Select
            aria-label="Tipo de ítem"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value as TipoItemServicio)}
          >
            {TIPOS_ITEM.map((valor) => (
              <option key={valor} value={valor}>
                {ETIQUETA_ITEM[valor]}
              </option>
            ))}
          </Select>
          <Input
            aria-label="Descripción del ítem"
            placeholder="Descripción del servicio o repuesto"
            value={descripcion}
            onChange={(evento) => {
              setDescripcion(evento.target.value);
              setError(null);
            }}
            onKeyDown={(evento) => {
              if (evento.key === "Enter") {
                evento.preventDefault();
                agregarItem();
              }
            }}
          />
          <Input
            aria-label="Precio en bolivianos"
            inputMode="decimal"
            placeholder="Bs."
            value={precio}
            onChange={(evento) => {
              setPrecio(evento.target.value);
              setError(null);
            }}
            onKeyDown={(evento) => {
              if (evento.key === "Enter") {
                evento.preventDefault();
                agregarItem();
              }
            }}
          />
          <Button
            variant="secondary"
            onClick={agregarItem}
            aria-label="Agregar ítem a la cotización"
            className="shrink-0"
          >
            <Plus aria-hidden />
            Agregar
          </Button>
        </div>

        {error ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        ) : null}

        {items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-6 text-center text-xs text-zinc-500">
            Sin ítems todavía. Agregue el preventivo, la reparación o los repuestos.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-800/70 rounded-lg border border-zinc-800">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-2.5">
                <Checkbox
                  checked={item.aprobado}
                  onCheckedChange={() => alternarAprobado(item.id)}
                  aria-label={`Aprobar ${item.descripcion}`}
                />
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    ESTILO_TIPO[item.tipo],
                  )}
                >
                  {ETIQUETA_ITEM[item.tipo]}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-sm",
                      item.aprobado ? "text-zinc-100" : "text-zinc-400",
                    )}
                  >
                    {item.descripcion}
                  </p>
                  {item.aprobado ? (
                    <p className="flex items-center gap-1 text-[10px] text-emerald-400">
                      <Check className="size-3" aria-hidden /> Aprobado por el cliente
                    </p>
                  ) : (
                    <p className="text-[10px] text-amber-400/80">Pendiente de aprobación</p>
                  )}
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-zinc-200">
                  {formatearBs(item.precioBs)}
                </span>
                <button
                  type="button"
                  onClick={() => eliminarItem(item.id)}
                  className="rounded p-1.5 text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                  aria-label={`Eliminar ${item.descripcion}`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-zinc-500">
            Solo los ítems aprobados suman al total de la orden.
            {mensaje ? <span className="ml-2 text-emerald-400">{mensaje}</span> : null}
          </p>
          <div className="flex items-center gap-2">
            {enlaceWhatsapp ? (
              <Button asChild variant="whatsapp" size="sm">
                <a href={enlaceWhatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden />
                  Enviar cotización
                </a>
              </Button>
            ) : (
              <Button variant="whatsapp" size="sm" disabled>
                <MessageCircle aria-hidden />
                Enviar cotización
              </Button>
            )}
            <Button size="sm" onClick={() => void guardar()} disabled={guardando}>
              {guardando ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <Save aria-hidden />
              )}
              {guardando ? "Guardando…" : "Guardar cotización"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
