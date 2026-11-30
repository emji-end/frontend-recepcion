"use client";

import { useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Volume2,
  Wifi,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/components/ui/utils";
import {
  checklistCompleto,
  contarChecklist,
  type ChecklistQa,
  type OrdenServicio,
} from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { estadoActualDe } from "@/core/utils/tiempos";
import { generarEnlaceWhatsapp, mensajeListoParaEntrega } from "@/core/utils/whatsapp";
import { useUsuario } from "@/modules/taller/hooks/use-rol";

interface ChecklistQaProps {
  orden: OrdenServicio;
  onActualizada: (orden: OrdenServicio) => void;
}

type ClaveChecklist = Exclude<keyof ChecklistQa, "observacionesQa">;

const PUNTOS: { clave: ClaveChecklist; titulo: string; detalle: string }[] = [
  {
    clave: "problemaOriginalResuelto",
    titulo: "Problema original resuelto",
    detalle: "Se reprodujo la falla reportada y ya no ocurre.",
  },
  {
    clave: "driversOk",
    titulo: "Drivers OK",
    detalle: "Controladores de chipset, video, audio y red instalados.",
  },
  {
    clave: "windowsOfficeActivado",
    titulo: "Windows y Office activados",
    detalle: "Sistema operativo y ofimática activados y actualizados.",
  },
  {
    clave: "sonidoOk",
    titulo: "Sonido OK",
    detalle: "Parlantes, micrófono y jack de auriculares verificados.",
  },
  {
    clave: "wifiRedOk",
    titulo: "Red / Wi-Fi OK",
    detalle: "Conexión Wi-Fi y red cableada probadas.",
  },
];

export function ChecklistQa({ orden, onActualizada }: ChecklistQaProps) {
  const usuario = useUsuario();
  const [checklist, setChecklist] = useState<ChecklistQa>(orden.checklistQa);
  const [observaciones, setObservaciones] = useState(orden.checklistQa.observacionesQa);
  const [guardando, setGuardando] = useState(false);
  const [marcando, setMarcando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const completo = checklistCompleto(checklist);
  const aprobados = contarChecklist(checklist);
  const estado = estadoActualDe(orden);
  const yaListo = estado === "LISTO_PARA_ENTREGAR" || estado === "ENTREGADO";
  const puedeMarcarListo = completo && !yaListo;

  async function persistir(siguiente: ChecklistQa): Promise<void> {
    setGuardando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.actualizarChecklist(orden.id, siguiente, {
        usuarioId: usuario.id,
        descripcion: "Checklist de calidad actualizado",
      });
      onActualizada(actualizada);
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo guardar el checklist.");
    } finally {
      setGuardando(false);
    }
  }

  function alternar(clave: ClaveChecklist): void {
    const siguiente: ChecklistQa = { ...checklist, [clave]: !checklist[clave] };
    setChecklist(siguiente);
    setMensaje(null);
    void persistir(siguiente);
  }

  async function guardarObservaciones(): Promise<void> {
    const siguiente: ChecklistQa = { ...checklist, observacionesQa: observaciones };
    setChecklist(siguiente);
    await persistir(siguiente);
    setMensaje("Observaciones guardadas.");
  }

  async function marcarListo(): Promise<void> {
    setMarcando(true);
    setError(null);
    try {
      const actualizada = await ordenRepository.cambiarEstado(
        orden.id,
        "LISTO_PARA_ENTREGAR",
        usuario.id,
        "Checklist QA completo (5/5).",
      );
      onActualizada(actualizada);
      setMensaje("Orden marcada como lista para entregar.");
    } catch (problema) {
      setError(problema instanceof Error ? problema.message : "No se pudo cambiar el estado.");
    } finally {
      setMarcando(false);
    }
  }

  const enlaceWhatsapp = completo
    ? generarEnlaceWhatsapp(orden.clienteCelular, mensajeListoParaEntrega(orden))
    : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <ShieldCheck className="size-4 text-emerald-400" aria-hidden />
          Control de calidad (QA)
        </CardTitle>
        <CardDescription>
          Los 5 puntos son obligatorios antes de avisar al cliente.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-400">Progreso de verificación</span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              completo ? "text-emerald-400" : "text-amber-400",
            )}
          >
            {aprobados}/5
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              completo ? "bg-emerald-500" : "bg-amber-500",
            )}
            style={{ width: `${(aprobados / 5) * 100}%` }}
          />
        </div>

        <ul className="space-y-1">
          {PUNTOS.map((punto) => {
            const Icono = ICONOS[punto.clave];
            return (
              <li key={punto.clave}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-transparent px-2 py-2 transition-colors hover:border-zinc-800 hover:bg-zinc-950/40">
                  <Checkbox
                    checked={checklist[punto.clave]}
                    onCheckedChange={() => alternar(punto.clave)}
                    aria-label={punto.titulo}
                    className="mt-0.5"
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-center gap-1.5 text-sm text-zinc-200">
                      <Icono className="size-3.5 text-zinc-500" aria-hidden />
                      {punto.titulo}
                    </span>
                    <span className="text-[11px] text-zinc-500">{punto.detalle}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="space-y-1.5">
          <label
            htmlFor="observacionesQa"
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400"
          >
            Observaciones de QA
          </label>
          <Textarea
            id="observacionesQa"
            rows={2}
            value={observaciones}
            onChange={(evento) => {
              setObservaciones(evento.target.value);
              setMensaje(null);
            }}
            placeholder="Ej: Se limpió el ventilador, se probó 30 min en carga…"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void guardarObservaciones()}
              disabled={guardando || observaciones === checklist.observacionesQa}
            >
              Guardar observaciones
            </Button>
          </div>
        </div>

        {error ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        ) : null}

        {mensaje ? (
          <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {mensaje}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 border-t border-zinc-800 pt-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="flex-1"
              onClick={() => void marcarListo()}
              disabled={!puedeMarcarListo || marcando || guardando}
              title={
                completo
                  ? "Marcar la orden como lista para entregar"
                  : "Complete los 5 puntos de verificación"
              }
            >
              {marcando ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <CheckCircle2 aria-hidden />
              )}
              {yaListo ? "Equipo ya listo" : "Marcar Listo para Entregar"}
            </Button>

            {enlaceWhatsapp ? (
              <Button asChild variant="whatsapp" className="flex-1">
                <a href={enlaceWhatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden />
                  Avisar por WhatsApp
                </a>
              </Button>
            ) : (
              <Button variant="whatsapp" className="flex-1" disabled>
                <MessageCircle aria-hidden />
                Avisar por WhatsApp
              </Button>
            )}
          </div>
          <p className="text-[10px] text-zinc-500">
            {completo
              ? "Checklist completo: ya puede avisar al cliente."
              : "Los botones se habilitan al completar los 5 checks."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

const ICONOS: Record<ClaveChecklist, typeof Wrench> = {
  problemaOriginalResuelto: Wrench,
  driversOk: ShieldCheck,
  windowsOfficeActivado: KeyRound,
  sonidoOk: Volume2,
  wifiRedOk: Wifi,
};
