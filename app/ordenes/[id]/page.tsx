"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { OrdenServicio } from "@/core/domain/orden";
import { ordenRepository } from "@/core/repositories/local-orden.repository";
import { CargandoOrden } from "@/modules/ordenes/components/cargando-orden";
import { OrdenDetalle } from "@/modules/ordenes/components/orden-detalle";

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

  return <OrdenDetalle key={orden.id} orden={orden} onActualizada={setOrden} />;
}
