"use client";

import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";

import { precioSugerido, type TarifaItem } from "@/core/domain/tarifario";
import {
  calcularTotalesCotizacion,
  crearItemServicio,
  desglosarItem,
  recalcularItem,
  type ItemServicio,
  type ModoManoObra,
  type OrdenServicio,
  type TipoItemServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { generarEnlaceWhatsapp, mensajeCotizacion } from "@/core/utils/whatsapp";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import {
  aNumero,
  validarManoObra,
  type EdicionItem,
} from "@/modules/diagnostico/utils/cotizador";

export interface UseCotizadorProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export interface UseCotizadorResultado {
  items: ItemServicio[];
  tipo: TipoItemServicio;
  setTipo: Dispatch<SetStateAction<TipoItemServicio>>;
  descripcion: string;
  precio: string;
  valor: string;
  modo: ModoManoObra;
  edicion: EdicionItem | null;
  setEdicion: Dispatch<SetStateAction<EdicionItem | null>>;
  error: string | null;
  guardando: boolean;
  mensaje: string | null;
  catalogo: TarifaItem[];
  catalogoId: string;
  mostrarBoleta: boolean;
  totales: ReturnType<typeof calcularTotalesCotizacion>;
  aprobadosCount: number;
  borradorItem: { item: ItemServicio; desglose: ReturnType<typeof desglosarItem> } | null;
  preview: ReturnType<typeof desglosarItem>;
  previewEdicion: ReturnType<typeof desglosarItem> | null;
  enlaceWhatsapp?: string;
  cambiarDescripcion: (valor: string) => void;
  cambiarPrecio: (valor: string) => void;
  cambiarValor: (valor: string) => void;
  cargarDelCatalogo: (id: string) => void;
  elegirModo: (siguiente: ModoManoObra) => void;
  agregarItem: () => void;
  alternarAprobado: (id: string) => void;
  eliminarItem: (id: string) => void;
  abrirEdicion: (item: ItemServicio) => void;
  aplicarEdicion: () => void;
  alternarBoleta: () => void;
  guardar: () => Promise<void>;
}

export function useCotizador({
  orden,
  onActualizada,
}: UseCotizadorProps): UseCotizadorResultado {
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
  const [mostrarBoleta, setMostrarBoleta] = useState(true);

  useEffect(() => {
    void tarifaRepository.getAll().then((lista) => {
      setCatalogo(lista.filter((i) => i.activo));
    });
  }, []);

  const totales = useMemo(() => calcularTotalesCotizacion(items), [items]);
  const aprobadosCount = useMemo(() => items.filter((i) => i.aprobado).length, [items]);

  const borradorItem = useMemo(() => {
    const desc = descripcion.trim();
    const precioNum = aNumero(precio);
    const valorNum = aNumero(valor);
    if (!desc && precioNum <= 0 && valorNum <= 0) return null;

    const item = crearItemServicio({
      tipo,
      descripcion: desc || "Concepto en redacción...",
      precioBs: precioNum,
      manoObraModo: modo,
      manoObraValor: valorNum,
    });
    return { item, desglose: desglosarItem(item) };
  }, [descripcion, modo, precio, tipo, valor]);

  const preview = useMemo(() => {
    if (borradorItem) return borradorItem.desglose;
    return desglosarItem(
      crearItemServicio({
        tipo,
        descripcion: "Ítem",
        precioBs: 0,
        manoObraModo: modo,
        manoObraValor: 0,
      }),
    );
  }, [borradorItem, modo, tipo]);

  const previewEdicion = useMemo(() => {
    if (!edicion) return null;
    const base = items.find((i) => i.id === edicion.id);
    if (!base) return null;
    return desglosarItem(
      recalcularItem(base, {
        precioBs: aNumero(edicion.precio),
        manoObraModo: edicion.modo,
        manoObraValor: aNumero(edicion.valor),
      }),
    );
  }, [edicion, items]);

  function cambiarDescripcion(valorNuevo: string): void {
    setDescripcion(valorNuevo);
    setError(null);
  }

  function cambiarPrecio(valorNuevo: string): void {
    setPrecio(valorNuevo);
    setError(null);
  }

  function cambiarValor(valorNuevo: string): void {
    setValor(valorNuevo);
    setError(null);
  }

  function cargarDelCatalogo(id: string) {
    setCatalogoId(id);
    const item = catalogo.find((i) => i.id === id);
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

  function elegirModo(siguiente: ModoManoObra) {
    setModo(siguiente);
    setValor("");
    setError(null);
  }

  function agregarItem() {
    const desc = descripcion.trim();
    const precioNum = aNumero(precio);

    if (!desc) {
      setError("Escribe la descripción del servicio o repuesto.");
      return;
    }
    if (precioNum < 0) {
      setError("Ingresa un precio válido en Bs.");
      return;
    }
    const problema = validarManoObra(precioNum, modo, valor);
    if (problema) {
      setError(problema);
      return;
    }

    setItems((prev) => [
      ...prev,
      crearItemServicio({
        tipo,
        descripcion: desc,
        precioBs: precioNum,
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

  function alternarAprobado(id: string) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, aprobado: !item.aprobado } : item)),
    );
    setMensaje(null);
  }

  function eliminarItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
    if (edicion?.id === id) setEdicion(null);
    setMensaje(null);
  }

  function abrirEdicion(item: ItemServicio) {
    setEdicion({
      id: item.id,
      precio: String(item.precioBs),
      modo: item.manoObraModo,
      valor: item.manoObraValor ? String(item.manoObraValor) : "",
    });
    setError(null);
  }

  function aplicarEdicion() {
    if (!edicion) return;
    const precioNum = aNumero(edicion.precio);
    if (precioNum < 0) {
      setError("El precio no puede ser negativo.");
      return;
    }
    const problema = validarManoObra(precioNum, edicion.modo, edicion.valor);
    if (problema) {
      setError(problema);
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === edicion.id
          ? recalcularItem(item, {
              precioBs: precioNum,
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

  function alternarBoleta(): void {
    setMostrarBoleta((v) => !v);
  }

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.actualizarItems(orden.id, items, {
        usuarioId: usuario.id,
        descripcion: "Cotización actualizada",
      });
      onActualizada(actualizada);
      setMensaje("Cotización guardada.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar la cotización.");
    } finally {
      setGuardando(false);
    }
  }

  const puedeAvisar = items.length > 0 && Boolean(orden.clienteCelular);
  const enlaceWhatsapp = puedeAvisar
    ? generarEnlaceWhatsapp(orden.clienteCelular, mensajeCotizacion({ ...orden, items }))
    : undefined;

  return {
    items,
    tipo,
    setTipo,
    descripcion,
    precio,
    valor,
    modo,
    edicion,
    setEdicion,
    error,
    guardando,
    mensaje,
    catalogo,
    catalogoId,
    mostrarBoleta,
    totales,
    aprobadosCount,
    borradorItem,
    preview,
    previewEdicion,
    enlaceWhatsapp,
    cambiarDescripcion,
    cambiarPrecio,
    cambiarValor,
    cargarDelCatalogo,
    elegirModo,
    agregarItem,
    alternarAprobado,
    eliminarItem,
    abrirEdicion,
    aplicarEdicion,
    alternarBoleta,
    guardar,
  };
}
