"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/components/ui/utils";
import type { OrdenServicio } from "@/core/domain/orden";
import { BoletaPreview } from "@/modules/ordenes/components/boleta-preview";
import { CotizadorAcciones } from "@/modules/diagnostico/components/cotizador-acciones";
import { CotizadorCabecera } from "@/modules/diagnostico/components/cotizador-cabecera";
import { CotizadorListaItems } from "@/modules/diagnostico/components/cotizador-lista-items";
import { CotizadorNuevoConcepto } from "@/modules/diagnostico/components/cotizador-nuevo-concepto";
import { useCotizador } from "@/modules/diagnostico/hooks/use-cotizador";

interface CotizadorServiciosProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function CotizadorServicios({ orden, onActualizada }: CotizadorServiciosProps) {
  const {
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
  } = useCotizador({ orden, onActualizada });

  return (
    <div className={cn("grid gap-5 items-start", mostrarBoleta ? "lg:grid-cols-12" : "grid-cols-1")}>
      {/* ===================== COTIZADOR ===================== */}
      <Card
        className={cn(
          "overflow-hidden border-zinc-800 bg-zinc-900/60",
          mostrarBoleta ? "lg:col-span-7" : "w-full",
        )}
      >
        <CotizadorCabecera
          orden={orden}
          aprobadosCount={aprobadosCount}
          totalItems={items.length}
          totalPendiente={totales.totalPendiente}
          totalAprobado={totales.totalAprobado}
          mostrarBoleta={mostrarBoleta}
          onAlternarBoleta={alternarBoleta}
        />

        <div className="space-y-5 p-5">
          {/* Nuevo concepto */}
          <CotizadorNuevoConcepto
            tipo={tipo}
            catalogo={catalogo}
            catalogoId={catalogoId}
            descripcion={descripcion}
            precio={precio}
            valor={valor}
            modo={modo}
            preview={preview}
            error={error}
            onCambiarTipo={setTipo}
            onCargarCatalogo={cargarDelCatalogo}
            onCambiarDescripcion={cambiarDescripcion}
            onCambiarPrecio={cambiarPrecio}
            onCambiarValor={cambiarValor}
            onElegirModo={elegirModo}
            onAgregar={agregarItem}
          />

          {/* Lista de conceptos */}
          <CotizadorListaItems
            items={items}
            edicion={edicion}
            previewEdicion={previewEdicion}
            totales={totales}
            onCambiarEdicion={setEdicion}
            onAbrirEdicion={abrirEdicion}
            onCerrarEdicion={() => setEdicion(null)}
            onAplicarEdicion={aplicarEdicion}
            onAlternarAprobado={alternarAprobado}
            onEliminar={eliminarItem}
          />

          {/* Acciones */}
          <CotizadorAcciones
            mensaje={mensaje}
            enlaceWhatsapp={enlaceWhatsapp}
            guardando={guardando}
            onGuardar={() => void guardar()}
          />
        </div>
      </Card>

      {/* ===================== BOLETA EN VIVO ===================== */}
      {mostrarBoleta && (
        <BoletaPreview
          orden={orden}
          items={items}
          borrador={borradorItem}
          className="lg:sticky lg:top-4 lg:col-span-5"
        />
      )}
    </div>
  );
}
