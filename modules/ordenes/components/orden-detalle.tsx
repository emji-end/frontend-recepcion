"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, ClipboardList, ShieldCheck, Timer, UserRound } from "lucide-react";

import { Tabs, type TabDef } from "@/components/ui/tabs";
import { contarChecklist, type OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import {
  calcularTiempoEstado,
  esEditadaRecientemente,
  estadoActualDe,
  META_ALERTA,
  textoUltimaEdicion,
} from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp, mensajeEstadoOrden } from "@/core/utils/whatsapp";
import { useAhora } from "@/modules/seguimiento/hooks/use-reloj";
import { useAccesoInterno, useUsuario } from "@/modules/taller/hooks/use-rol";
import { EliminarOrdenDialogo } from "@/modules/ordenes/components/eliminar-orden-dialogo";
import { BoletaPreview } from "@/modules/ordenes/components/boleta-preview";
import { OrdenCabecera } from "@/modules/ordenes/components/orden-cabecera";
import { PanelCotizacion } from "@/modules/ordenes/components/panel-cotizacion";
import { PanelDiagnostico } from "@/modules/ordenes/components/panel-diagnostico";
import { PanelFlujo } from "@/modules/ordenes/components/panel-flujo";
import { PanelQa } from "@/modules/ordenes/components/panel-qa";
import { PanelResumen } from "@/modules/ordenes/components/panel-resumen";

type Pestana = "RESUMEN" | "DIAGNOSTICO" | "COTIZACION" | "FLUJO" | "QA";

interface OrdenDetalleProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

export function OrdenDetalle({ orden, onActualizada }: OrdenDetalleProps) {
  const router = useRouter();
  const accesoInterno = useAccesoInterno();
  const usuario = useUsuario();
  const ahora = useAhora();
  const [pestana, setPestana] = useState<Pestana>("RESUMEN");
  const [editando, setEditando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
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

  async function eliminarRegistro(): Promise<void> {
    await ordenRepository.eliminar(orden.id);
    router.replace("/");
  }

  return (
    <div className="space-y-4">
      {/* Cabecera fija de la orden: contexto, estado, tiempo y acciones rápidas. */}
      <OrdenCabecera
        orden={orden}
        estado={estado}
        alerta={alerta}
        tiempoTexto={tiempo.texto}
        ultimaEdicion={ultimaEdicion}
        editadaReciente={editadaReciente}
        enlaceEstado={enlaceEstado}
        editando={editando}
        onAlternarEdicion={() => {
          setEditando((actual) => !actual);
          setPestana("RESUMEN");
          setAviso(null);
        }}
      />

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
        <PanelResumen
          orden={orden}
          editando={editando}
          onGuardada={(actualizada, mensaje) => actualizar(actualizada, mensaje)}
          onCerrarEdicion={() => setEditando(false)}
          onEditar={() => setEditando(true)}
          onEliminar={() => setEliminando(true)}
        />
      ) : null}

      {pestana === "DIAGNOSTICO" ? (
        <PanelDiagnostico
          orden={orden}
          usuario={usuario}
          accesoInterno={accesoInterno}
          onGuardada={(actualizada, mensaje) => actualizar(actualizada, mensaje)}
          onError={setError}
          onActualizada={(actualizada) => actualizar(actualizada)}
          onIrACotizacion={() => setPestana("COTIZACION")}
        />
      ) : null}

      {pestana === "COTIZACION" ? (
        <PanelCotizacion
          orden={orden}
          onActualizada={(actualizada) => actualizar(actualizada)}
        />
      ) : null}

      {pestana === "FLUJO" ? (
        <PanelFlujo
          orden={orden}
          onActualizada={(actualizada) => actualizar(actualizada)}
        />
      ) : null}

      {pestana === "QA" ? (
        <PanelQa
          orden={orden}
          onActualizada={(actualizada) => actualizar(actualizada)}
        />
      ) : null}

      {/* La boleta en vivo acompaña todas las pestañas; en Cotización la
          muestra el propio cotizador junto a la edición de ítems. */}
      {pestana !== "COTIZACION" ? (
        <BoletaPreview orden={orden} className="mx-auto w-full max-w-lg" />
      ) : null}

      {eliminando ? (
        <EliminarOrdenDialogo
          orden={orden}
          estado={estado}
          onCancelar={() => setEliminando(false)}
          onConfirmar={eliminarRegistro}
        />
      ) : null}
    </div>
  );
}
