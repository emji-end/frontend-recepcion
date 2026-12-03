"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Cliente } from "@/core/domain/cliente";
import type { OrdenServicio } from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { CargandoCliente } from "@/modules/clientes/components/cargando-cliente";
import { ClienteDetalle } from "@/modules/clientes/components/cliente-detalle";
import { construirClientes } from "@/modules/clientes/utils/construir-clientes";

export default function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<CargandoCliente />}>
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

  if (cargando) return <CargandoCliente />;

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
    <ClienteDetalle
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
