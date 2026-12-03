"use client";

import { Loader2, MessageCircle, Save } from "lucide-react";

import { Button } from "@/components/ui/button";

interface CotizadorAccionesProps {
  mensaje: string | null;
  enlaceWhatsapp?: string;
  guardando: boolean;
  onGuardar: () => void;
}

export function CotizadorAcciones({
  mensaje,
  enlaceWhatsapp,
  guardando,
  onGuardar,
}: CotizadorAccionesProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-emerald-400">{mensaje}</span>
      <div className="flex gap-2.5">
        {enlaceWhatsapp ? (
          <Button asChild variant="whatsapp" size="sm" className="h-10">
            <a href={enlaceWhatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" />
              WhatsApp
            </a>
          </Button>
        ) : (
          <Button variant="whatsapp" size="sm" disabled className="h-10">
            <MessageCircle className="size-4" />
            WhatsApp
          </Button>
        )}
        <Button size="sm" onClick={onGuardar} disabled={guardando} className="h-10">
          {guardando ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Guardar cotización
        </Button>
      </div>
    </div>
  );
}
