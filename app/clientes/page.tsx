"use client";

import { useEffect, useMemo, useState } from "react";

import type { Cliente } from "@/core/domain/cliente";
import type { OrdenServicio } from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import { EVENTO_ORDENES, ordenRepository } from "@/core/repositories/local-orden.repository";
import { ClientesCabecera } from "@/modules/clientes/components/clientes-cabecera";
import { ClientesKpis } from "@/modules/clientes/components/clientes-kpis";
import { ClientesTabla } from "@/modules/clientes/components/clientes-tabla";
import { construirClientes, filtrarClientes } from "@/modules/clientes/utils/construir-clientes";

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");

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

  const resumen = useMemo(() => construirClientes(clientes, ordenes), [clientes, ordenes]);
  const filtrados = useMemo(() => filtrarClientes(resumen, texto), [resumen, texto]);

  const registrados = resumen.filter((cliente) => cliente.registrado).length;
  const activos = resumen.filter((cliente) => cliente.activas > 0).length;
  const conSaldo = resumen.filter((cliente) => cliente.saldo > 0).length;

  return (
    <div className="space-y-5">
      <ClientesCabecera texto={texto} onTextoChange={setTexto} />

      <ClientesKpis
        total={resumen.length}
        registrados={registrados}
        activos={activos}
        conSaldo={conSaldo}
      />

      <ClientesTabla clientes={filtrados} cargando={cargando} />

      <p className="text-[10px] text-zinc-600">
        Las fichas se crean al registrar una recepción o al vincular un cliente existente. Los
        clientes con celular se agrupan por número normalizado; los que no tienen celular reciben
        una ficha única y pueden vincularse manualmente para conservar su historial.
      </p>
    </div>
  );
}
