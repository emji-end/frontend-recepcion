"use client";

import Link from "next/link";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatearBs } from "@/core/domain/orden";

interface RecepcionAccionesProps {
  errorGeneral: string | null;
  enviando: boolean;
  totalVentas: number;
}

export function RecepcionAcciones({
  errorGeneral,
  enviando,
  totalVentas,
}: RecepcionAccionesProps) {
  return (
    <>
      {errorGeneral ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {errorGeneral}
        </p>
      ) : null}

      <Card>
        <CardContent className="flex flex-col-reverse gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[11px] text-zinc-500">
            <p>
              Se registra en estado <span className="text-zinc-300">RECIBIDO</span> y comienza el
              control de tiempos.
            </p>
            <p className="mt-0.5">
              Total inicial:{" "}
              <span className="font-semibold text-zinc-300">{formatearBs(totalVentas)}</span> en
              ventas adicionales.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">Cancelar</Link>
            </Button>
            <Button type="submit" disabled={enviando}>
              {enviando ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
              {enviando ? "Guardando…" : "Registrar recepción"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
