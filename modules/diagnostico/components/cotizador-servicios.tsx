"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calculator,
  Check,
  Loader2,
  MessageCircle,
  Pencil,
  Percent,
  Plus,
  Save,
  Tags,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/components/ui/utils";
import { precioSugerido, type TarifaItem } from "@/core/domain/tarifario";
import {
  calcularPorcentajeManoObra,
  calcularTotalesCotizacion,
  crearItemServicio,
  desglosarItem,
  ETIQUETA_ITEM,
  ETIQUETA_MANO_OBRA,
  formatearBs,
  MODOS_MANO_OBRA,
  recalcularItem,
  TIPOS_ITEM,
  type ItemServicio,
  type ModoManoObra,
  type OrdenServicio,
  type TipoItemServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { generarEnlaceWhatsapp, mensajeCotizacion } from "@/core/utils/whatsapp";
import { useUsuario } from "@/modules/taller/hooks/use-rol";

interface CotizadorServiciosProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

const ESTILO_TIPO: Record<TipoItemServicio, string> = {
  PREVENTIVO: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  REPARACION: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  VENTA: "border-amber-500/40 bg-amber-500/10 text-amber-300",
};

const ETIQUETA_MODO_CORTA: Record<ModoManoObra, string> = {
  SIN_DESGLOSE: "Sin desglose",
  MONTO: "Monto en Bs.",
  PORCENTAJE: "Porcentaje %",
};

interface EdicionItem {
  id: string;
  precio: string;
  modo: ModoManoObra;
  valor: string;
}

function aNumero(texto: string): number {
  const numero = Number.parseFloat(texto.replace(",", "."));
  return Number.isFinite(numero) ? numero : 0;
}

/**
 * Cotizador con desglose de mano de obra por ítem.
 * El modo por defecto es "Monto en Bs." para que el campo de mano de obra
 * esté habilitado desde el inicio; "Sin desglose" queda como opción explícita
 * para repuestos o ventas que no llevan mano de obra.
 */
export function CotizadorServicios({ orden, onActualizada }: CotizadorServiciosProps) {
  const usuario = useUsuario();
  const [items, setItems] = useState<ItemServicio[]>(orden.items);
  const [tipo, setTipo] = useState<TipoItemServicio>("REPARACION");
  const [descripcion, setDescripcion] = useState("");
  const [precio, setPrecio] = useState("");
  const [modo, setModo] = useState<ModoManoObra>("MONTO");
  const [valor, setValor] = useState("");
  const [edicion, setEdicion] = useState<EdicionItem | null>(null);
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

  const totales = useMemo(() => calcularTotalesCotizacion(items), [items]);
  const preview = useMemo(() => {
    const precioNumero = aNumero(precio);
    const item = crearItemServicio({
      tipo,
      descripcion: descripcion || "Ítem",
      precioBs: precioNumero,
      manoObraModo: modo,
      manoObraValor: aNumero(valor),
    });
    return desglosarItem(item);
  }, [descripcion, modo, precio, tipo, valor]);

  const previewEdicion = useMemo(() => {
    if (!edicion) return null;
    const base = items.find((item) => item.id === edicion.id);
    if (!base) return null;
    return desglosarItem(
      recalcularItem(base, {
        precioBs: aNumero(edicion.precio),
        manoObraModo: edicion.modo,
        manoObraValor: aNumero(edicion.valor),
      }),
    );
  }, [edicion, items]);

  function cargarDelCatalogo(id: string): void {
    setCatalogoId(id);
    const item = catalogo.find((actual) => actual.id === id);
    if (!item) return;

    setDescripcion(item.nombre);
    setPrecio(String(precioSugerido(item)));
    if (/preventivo|mantenimiento|limpieza|reseteo/i.test(item.nombre)) {
      setTipo("PREVENTIVO");
      setModo("PORCENTAJE");
      setValor("30");
    } else if (
      item.categoria === "Repuestos" ||
      /repuesto|bater|pantalla|teclado|ssd|ram/i.test(item.nombre)
    ) {
      setTipo("VENTA");
      setModo("SIN_DESGLOSE");
      setValor("");
    } else {
      setTipo("REPARACION");
      setModo("PORCENTAJE");
      setValor("30");
    }
    setError(null);
  }

  function elegirModo(siguiente: ModoManoObra): void {
    setModo(siguiente);
    setValor("");
    setError(null);
  }

  function validarManoObra(precioBs: number, modoActual: ModoManoObra, valorActual: string): string | null {
    if (modoActual === "PORCENTAJE" && aNumero(valorActual) > 100) {
      return "El porcentaje de mano de obra no puede superar 100 %.";
    }
    if (modoActual === "MONTO" && aNumero(valorActual) > precioBs) {
      return "La mano de obra en Bs. no puede superar el precio total.";
    }
    return null;
  }

  function agregarItem(): void {
    const descripcionLimpia = descripcion.trim();
    const precioNumero = aNumero(precio);

    if (!descripcionLimpia) {
      setError("Escriba la descripción del servicio o repuesto.");
      return;
    }
    if (precioNumero < 0) {
      setError("Ingrese un precio válido en Bs.");
      return;
    }
    const problemaManoObra = validarManoObra(precioNumero, modo, valor);
    if (problemaManoObra) {
      setError(problemaManoObra);
      return;
    }

    setItems((previos) => [
      ...previos,
      crearItemServicio({
        tipo,
        descripcion: descripcionLimpia,
        precioBs: precioNumero,
        manoObraModo: modo,
        manoObraValor: aNumero(valor),
      }),
    ]);
    setDescripcion("");
    setPrecio("");
    setValor("");
    setModo("MONTO");
    setCatalogoId("");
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
    if (edicion?.id === id) setEdicion(null);
    setMensaje(null);
  }

  function abrirEdicion(item: ItemServicio): void {
    setEdicion({
      id: item.id,
      precio: String(item.precioBs),
      modo: item.manoObraModo,
      valor: item.manoObraValor ? String(item.manoObraValor) : "",
    });
    setError(null);
  }

  function aplicarEdicion(): void {
    if (!edicion) return;
    const precioNumero = aNumero(edicion.precio);
    if (precioNumero < 0) {
      setError("El precio no puede ser negativo.");
      return;
    }
    const problemaManoObra = validarManoObra(precioNumero, edicion.modo, edicion.valor);
    if (problemaManoObra) {
      setError(problemaManoObra);
      return;
    }

    setItems((previos) =>
      previos.map((item) =>
        item.id === edicion.id
          ? recalcularItem(item, {
              precioBs: precioNumero,
              manoObraModo: edicion.modo,
              manoObraValor: aNumero(edicion.valor),
            })
          : item,
      ),
    );
    setEdicion(null);
    setError(null);
    setMensaje(null);
  }

  async function guardar(): Promise<void> {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.actualizarItems(orden.id, items, {
        usuarioId: usuario.id,
        descripcion: "Cotización actualizada",
      });
      onActualizada(actualizada);
      setMensaje("Cotización guardada en la orden.");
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
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-1">
          <CardTitle>
            <Calculator className="size-4 text-emerald-400" aria-hidden />
            Cotización de servicios e insumos
          </CardTitle>
          <CardDescription>
            Precio total al cliente con desglose de mano de obra e insumos. Solo los ítems
            aprobados suman al total de la orden.
          </CardDescription>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Resumen
            etiqueta="Total aprobado"
            valor={formatearBs(totales.totalAprobado)}
            detalle={`${items.filter((item) => item.aprobado).length} ítem(s) aprobado(s)`}
            tono="emerald"
          />
          <Resumen
            etiqueta="Mano de obra"
            valor={formatearBs(totales.manoObraAprobada)}
            detalle="Parte de servicio"
          />
          <Resumen
            etiqueta="Insumos / repuestos"
            valor={formatearBs(totales.insumosAprobados)}
            detalle="Parte de materiales"
          />
          <Resumen
            etiqueta="Por aprobar"
            valor={formatearBs(totales.totalPendiente)}
            detalle={`Ventas adic.: ${formatearBs(totales.ventasAdicionales)}`}
            tono="amber"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="flex flex-col gap-2 rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 sm:w-52 sm:shrink-0">
            <Tags className="size-4 text-zinc-500" aria-hidden />
            <span className="text-[11px] font-medium text-zinc-400">Cargar del tarifario</span>
          </div>
          <Select
            aria-label="Cargar ítem del tarifario"
            value={catalogoId}
            onChange={(evento) => cargarDelCatalogo(evento.target.value)}
            className="h-10"
          >
            <option value="">Seleccione un servicio o repuesto…</option>
            {catalogo.map((item) => (
              <option key={item.id} value={item.id}>
                {item.categoria} · {item.nombre} — {formatearBs(precioSugerido(item))}
              </option>
            ))}
          </Select>
        </div>

        {/* Alta de ítem: campos amplios, etiquetados y con vista previa del desglose. */}
        <section className="space-y-4 rounded-xl border border-zinc-700/80 bg-zinc-950/50 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-300">
              <Plus className="size-3.5 text-emerald-400" aria-hidden />
              Nuevo ítem
            </p>
            <p className="text-[10px] text-zinc-500">
              El precio total incluye la mano de obra; el insumo es la diferencia.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo de ítem" htmlFor="cot-tipo">
              <Select
                id="cot-tipo"
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value as TipoItemServicio)}
                className="h-10"
              >
                {TIPOS_ITEM.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {ETIQUETA_ITEM[opcion]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Precio total al cliente (Bs.)"
              htmlFor="cot-precio"
              hint="Lo que paga el cliente por este ítem, con o sin mano de obra."
            >
              <Input
                id="cot-precio"
                inputMode="decimal"
                placeholder="Ej: 180"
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
                className="h-10 text-base"
              />
            </Field>

            <Field
              label="Descripción"
              htmlFor="cot-descripcion"
              className="sm:col-span-2"
              hint="Ej: Mantenimiento preventivo de hardware, cambio de RAM, formateo…"
            >
              <Input
                id="cot-descripcion"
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
                className="h-10"
              />
            </Field>
          </div>

          <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3 sm:p-4">
            <div className="flex items-start gap-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                <Percent className="size-3.5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100">Mano de obra</p>
                <p className="text-[11px] text-zinc-500">
                  Indique cuánto del precio total corresponde al trabajo técnico. El resto se
                  registra como insumo o repuesto.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-700 bg-zinc-950 p-1">
              {MODOS_MANO_OBRA.map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  onClick={() => elegirModo(opcion)}
                  className={cn(
                    "h-9 rounded-md px-1.5 text-[11px] font-medium transition-colors",
                    modo === opcion
                      ? "bg-emerald-500 text-zinc-950 shadow-sm"
                      : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100",
                  )}
                  title={ETIQUETA_MANO_OBRA[opcion]}
                >
                  {ETIQUETA_MODO_CORTA[opcion]}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label={
                  modo === "PORCENTAJE"
                    ? "Porcentaje de mano de obra (%)"
                    : modo === "MONTO"
                      ? "Mano de obra en Bs."
                      : "Valor de mano de obra"
                }
                htmlFor="cot-mano-obra"
                hint={
                  modo === "SIN_DESGLOSE"
                    ? "Sin desglose: todo el precio se registra como insumo."
                    : "Ejemplo: 80 Bs. o 30 % del precio total."
                }
              >
                <div className="relative">
                  <Input
                    id="cot-mano-obra"
                    inputMode="decimal"
                    placeholder={modo === "PORCENTAJE" ? "Ej: 30" : "Ej: 80"}
                    value={valor}
                    disabled={modo === "SIN_DESGLOSE"}
                    onChange={(evento) => {
                      setValor(evento.target.value);
                      setError(null);
                    }}
                    onKeyDown={(evento) => {
                      if (evento.key === "Enter") {
                        evento.preventDefault();
                        agregarItem();
                      }
                    }}
                    className="h-11 pr-12 text-base font-semibold"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500">
                    {modo === "PORCENTAJE" ? "%" : "Bs."}
                  </span>
                </div>
                {modo === "PORCENTAJE" ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[20, 30, 40, 50].map((porcentaje) => (
                      <button
                        key={porcentaje}
                        type="button"
                        onClick={() => setValor(String(porcentaje))}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[10px] transition-colors",
                          valor === String(porcentaje)
                            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                            : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200",
                        )}
                      >
                        {porcentaje} %
                      </button>
                    ))}
                  </div>
                ) : null}
              </Field>

              <div className="grid grid-cols-2 gap-2 self-start rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 sm:grid-cols-3">
                <PreviewDesglose etiqueta="Mano de obra" valor={formatearBs(preview.manoObraBs)} />
                <PreviewDesglose etiqueta="Insumo" valor={formatearBs(preview.insumoBs)} />
                <PreviewDesglose
                  etiqueta="% de MO"
                  valor={`${preview.porcentaje.toFixed(1)} %`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-emerald-500/20 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[10px] text-zinc-500">
                {modo === "SIN_DESGLOSE"
                  ? "Sin desglose: no se descuenta mano de obra del precio."
                  : modo === "PORCENTAJE"
                    ? `Equivale a ${formatearBs(preview.manoObraBs)} del total.`
                    : `La mano de obra representa ${calcularPorcentajeManoObra(
                        preview.precioBs,
                        preview.manoObraBs,
                      ).toFixed(1)} % del total.`}
              </p>
              <Button
                variant="secondary"
                onClick={agregarItem}
                className="w-full gap-2 sm:w-auto"
              >
                <Plus aria-hidden />
                Agregar ítem a la cotización
              </Button>
            </div>
          </div>

          {error ? (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          ) : null}
        </section>

        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Ítems de la cotización ({items.length})
            </h3>
            <p className="text-[10px] text-zinc-500">
              Marque la casilla cuando el cliente apruebe el ítem.
            </p>
          </div>

          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/40 px-3 py-8 text-center text-xs text-zinc-500">
              Sin ítems todavía. Agregue el preventivo, la reparación, la mano de obra o los
              repuestos.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-800/70 overflow-hidden rounded-xl border border-zinc-800">
              {items.map((item) => {
                const desglose = desglosarItem(item);
                const enEdicion = edicion?.id === item.id;
                return (
                  <li key={item.id} className="bg-zinc-950/20 px-3 py-3 sm:px-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <Checkbox
                        checked={item.aprobado}
                        onCheckedChange={() => alternarAprobado(item.id)}
                        aria-label={`Aprobar ${item.descripcion}`}
                        className="mt-0.5"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                              ESTILO_TIPO[item.tipo],
                            )}
                          >
                            {ETIQUETA_ITEM[item.tipo]}
                          </span>
                          {item.ventaAdicional ? (
                            <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                              Venta adicional
                            </Badge>
                          ) : null}
                          <span
                            className={cn(
                              "text-[10px] font-medium",
                              item.aprobado ? "text-emerald-400" : "text-amber-400/80",
                            )}
                          >
                            {item.aprobado ? "Aprobado por el cliente" : "Pendiente de aprobación"}
                          </span>
                        </div>

                        <p
                          className={cn(
                            "mt-1 text-sm font-medium",
                            item.aprobado ? "text-zinc-100" : "text-zinc-300",
                          )}
                        >
                          {item.descripcion}
                        </p>

                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <DatoItem etiqueta="Precio total" valor={formatearBs(item.precioBs)} />
                          <DatoItem
                            etiqueta="Mano de obra"
                            valor={`${formatearBs(desglose.manoObraBs)}${
                              desglose.porcentaje > 0 ? ` · ${desglose.porcentaje.toFixed(1)} %` : ""
                            }`}
                          />
                          <DatoItem etiqueta="Insumo" valor={formatearBs(desglose.insumoBs)} />
                          <DatoItem
                            etiqueta="Modo"
                            valor={ETIQUETA_MODO_CORTA[item.manoObraModo]}
                          />
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => (enEdicion ? setEdicion(null) : abrirEdicion(item))}
                          aria-label={`Editar desglose de ${item.descripcion}`}
                          title="Editar precio y mano de obra"
                          className="text-zinc-400 hover:bg-zinc-800 hover:text-emerald-300"
                        >
                          {enEdicion ? (
                            <X className="size-4" aria-hidden />
                          ) : (
                            <Pencil className="size-4" aria-hidden />
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => eliminarItem(item.id)}
                          aria-label={`Quitar ${item.descripcion} de la cotización`}
                          title="Quitar de la cotización"
                          className="text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </div>

                    {enEdicion && edicion ? (
                      <div className="mt-3 space-y-3 rounded-lg border border-zinc-700 bg-zinc-950/70 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                            Editar precio y desglose
                          </p>
                          {previewEdicion ? (
                            <p className="text-[10px] text-zinc-500">
                              Mano de obra {formatearBs(previewEdicion.manoObraBs)} · Insumo{" "}
                              {formatearBs(previewEdicion.insumoBs)}
                            </p>
                          ) : null}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <Field label="Precio total (Bs.)" htmlFor={`editar-precio-${item.id}`}>
                            <Input
                              id={`editar-precio-${item.id}`}
                              inputMode="decimal"
                              value={edicion.precio}
                              onChange={(evento) =>
                                setEdicion((actual) =>
                                  actual ? { ...actual, precio: evento.target.value } : actual,
                                )
                              }
                              className="h-10"
                            />
                          </Field>

                          <Field
                            label="Mano de obra"
                            htmlFor={`editar-modo-${item.id}`}
                          >
                            <Select
                              id={`editar-modo-${item.id}`}
                              value={edicion.modo}
                              onChange={(evento) =>
                                setEdicion((actual) =>
                                  actual
                                    ? {
                                        ...actual,
                                        modo: evento.target.value as ModoManoObra,
                                        valor: "",
                                      }
                                    : actual,
                                )
                              }
                              className="h-10"
                            >
                              {MODOS_MANO_OBRA.map((opcion) => (
                                <option key={opcion} value={opcion}>
                                  {ETIQUETA_MANO_OBRA[opcion]}
                                </option>
                              ))}
                            </Select>
                          </Field>

                          <Field
                            label={
                              edicion.modo === "PORCENTAJE" ? "Valor (%)" : "Valor (Bs.)"
                            }
                            htmlFor={`editar-valor-${item.id}`}
                          >
                            <Input
                              id={`editar-valor-${item.id}`}
                              inputMode="decimal"
                              value={edicion.valor}
                              disabled={edicion.modo === "SIN_DESGLOSE"}
                              onChange={(evento) =>
                                setEdicion((actual) =>
                                  actual ? { ...actual, valor: evento.target.value } : actual,
                                )
                              }
                              placeholder={edicion.modo === "PORCENTAJE" ? "30" : "80"}
                              className="h-10"
                            />
                          </Field>

                          <div className="flex items-end gap-2">
                            <Button size="sm" onClick={aplicarEdicion} className="h-10 flex-1">
                              <Check aria-hidden />
                              Aplicar
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => setEdicion(null)}
                              aria-label="Cancelar edición"
                              className="h-10 w-10"
                            >
                              <X aria-hidden />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="grid gap-2 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3 text-[11px] text-zinc-400 sm:grid-cols-4">
          <p>
            Aprobado
            <span className="block text-base font-semibold text-emerald-400">
              {formatearBs(totales.totalAprobado)}
            </span>
          </p>
          <p>
            Mano de obra
            <span className="block text-base font-semibold text-zinc-200">
              {formatearBs(totales.manoObraAprobada)}
            </span>
          </p>
          <p>
            Insumos / repuestos
            <span className="block text-base font-semibold text-zinc-200">
              {formatearBs(totales.insumosAprobados)}
            </span>
          </p>
          <p>
            Ventas adicionales
            <span className="block text-base font-semibold text-amber-300">
              {formatearBs(totales.ventasAdicionales)}
            </span>
          </p>
        </section>

        <div className="flex flex-col gap-3 border-t border-zinc-800 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[11px] text-zinc-500">
            Solo los ítems aprobados suman al total de la orden.
            {mensaje ? <span className="ml-2 text-emerald-400">{mensaje}</span> : null}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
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

function Resumen({
  etiqueta,
  valor,
  detalle,
  tono = "zinc",
}: {
  etiqueta: string;
  valor: string;
  detalle: string;
  tono?: "zinc" | "emerald" | "amber";
}) {
  const estilos: Record<"zinc" | "emerald" | "amber", string> = {
    zinc: "border-zinc-700 bg-zinc-800/50 text-zinc-100",
    emerald: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  };

  return (
    <div className={cn("rounded-lg border px-2.5 py-2", estilos[tono])}>
      <p className="text-[9px] uppercase tracking-[0.12em] text-zinc-400">{etiqueta}</p>
      <p className="mt-0.5 truncate text-sm font-bold tabular-nums">{valor}</p>
      <p className="truncate text-[9px] text-zinc-500">{detalle}</p>
    </div>
  );
}

function PreviewDesglose({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[9px] uppercase tracking-[0.1em] text-zinc-500">{etiqueta}</p>
      <p className="truncate text-xs font-semibold tabular-nums text-zinc-200">{valor}</p>
    </div>
  );
}

function DatoItem({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="min-w-0 rounded-md border border-zinc-800/80 bg-zinc-950/40 px-2 py-1.5">
      <p className="text-[9px] uppercase tracking-[0.1em] text-zinc-500">{etiqueta}</p>
      <p className="truncate text-[11px] font-medium tabular-nums text-zinc-200">{valor}</p>
    </div>
  );
}
