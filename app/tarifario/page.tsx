"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import type { TarifaItem } from "@/core/domain/tarifario";
import { puedeAdministrarCatalogo } from "@/core/domain/usuario";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import {
  NuevaTarifaForm,
  type NuevaTarifaItem,
} from "@/modules/tarifario/components/nueva-tarifa-form";
import { TarifarioCabecera } from "@/modules/tarifario/components/tarifario-cabecera";
import { TarifarioKpis } from "@/modules/tarifario/components/tarifario-kpis";
import { TarifarioTabla } from "@/modules/tarifario/components/tarifario-tabla";
import { useRol } from "@/modules/taller/hooks/use-rol";

export default function TarifarioPage() {
  const rol = useRol();
  const administra = puedeAdministrarCatalogo(rol);
  const [items, setItems] = useState<TarifaItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("TODAS");
  const [nuevo, setNuevo] = useState<NuevaTarifaItem>({
    nombre: "",
    categoria: "Servicios adicionales",
    subcategoria: "",
    precio: "",
    notas: "",
  });
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (): Promise<void> => {
    setItems(await tarifaRepository.getAll());
    setCargando(false);
  }, []);

  useEffect(() => {
    const temporizador = setTimeout(() => void cargar(), 0);
    return () => clearTimeout(temporizador);
  }, [cargar]);

  const filtrados = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    return items.filter((item) => {
      if (categoria !== "TODAS" && item.categoria !== categoria) return false;
      if (!busqueda) return true;
      return (
        item.nombre.toLowerCase().includes(busqueda) ||
        item.subcategoria.toLowerCase().includes(busqueda) ||
        item.notas.toLowerCase().includes(busqueda)
      );
    });
  }, [items, texto, categoria]);

  const categorias = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const item of items) mapa.set(item.categoria, (mapa.get(item.categoria) ?? 0) + 1);
    return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
  }, [items]);

  async function agregar(): Promise<void> {
    const precio = Number.parseFloat(nuevo.precio.replace(",", "."));
    if (!nuevo.nombre.trim()) {
      setError("Escriba el nombre del servicio o repuesto.");
      return;
    }
    if (!Number.isFinite(precio) || precio < 0) {
      setError("Ingrese un precio válido.");
      return;
    }
    setError(null);
    await tarifaRepository.crear({
      categoria: nuevo.categoria,
      subcategoria: nuevo.subcategoria.trim(),
      nombre: nuevo.nombre.trim(),
      precioMin: precio,
      precioMax: precio,
      precioReferencial: precio,
      precioCobrado: precio,
      notas: nuevo.notas.trim(),
      activo: true,
    });
    setNuevo({ nombre: "", categoria: nuevo.categoria, subcategoria: "", precio: "", notas: "" });
    await cargar();
  }

  return (
    <div className="space-y-5">
      <TarifarioCabecera
        texto={texto}
        setTexto={setTexto}
        categoria={categoria}
        setCategoria={setCategoria}
      />

      <TarifarioKpis items={items} categorias={categorias} filtrados={filtrados} />

      {administra ? (
        <NuevaTarifaForm nuevo={nuevo} setNuevo={setNuevo} agregar={agregar} />
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <TarifarioTabla cargando={cargando} filtrados={filtrados} />
    </div>
  );
}
