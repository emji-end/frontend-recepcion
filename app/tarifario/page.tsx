"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, Tags } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CATEGORIAS_TARIFA, precioSugerido, type TarifaItem } from "@/core/domain/tarifario";
import { formatearBs } from "@/core/domain/orden";
import { puedeAdministrarCatalogo } from "@/core/domain/usuario";
import { tarifaRepository } from "@/core/repositories/local-tarifa.repository";
import { useRol } from "@/modules/taller/hooks/use-rol";

export default function TarifarioPage() {
  const rol = useRol();
  const administra = puedeAdministrarCatalogo(rol);
  const [items, setItems] = useState<TarifaItem[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("TODAS");
  const [nuevo, setNuevo] = useState({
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-zinc-50">
            <Tags className="size-5 text-emerald-400" aria-hidden />
            Tarifario
          </h1>
          <p className="text-xs text-zinc-500">
            Servicios, reparaciones, repuestos y productos. El cotizador puede tomar estos precios.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" aria-hidden />
            <Input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Buscar en el tarifario…"
              className="pl-9 sm:w-64"
              aria-label="Buscar tarifa"
            />
          </div>
          <Select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            aria-label="Filtrar por categoría"
            className="sm:w-52"
          >
            <option value="TODAS">Todas las categorías</option>
            {CATEGORIAS_TARIFA.map((valor) => (
              <option key={valor} value={valor}>
                {valor}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Ítems activos</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">
            {items.filter((item) => item.activo).length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Categorías</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{categorias.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-zinc-500">Resultados</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-zinc-50">{filtrados.length}</p>
        </Card>
      </div>

      {administra ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
              Agregar ítem
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 lg:grid-cols-[1fr_11rem_10rem_7rem_auto]">
            <Input
              placeholder="Servicio o repuesto"
              value={nuevo.nombre}
              onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))}
              aria-label="Nombre del ítem"
            />
            <Select
              value={nuevo.categoria}
              onChange={(e) => setNuevo((n) => ({ ...n, categoria: e.target.value }))}
              aria-label="Categoría"
            >
              {CATEGORIAS_TARIFA.map((valor) => (
                <option key={valor} value={valor}>
                  {valor}
                </option>
              ))}
            </Select>
            <Input
              placeholder="Subcategoría"
              value={nuevo.subcategoria}
              onChange={(e) => setNuevo((n) => ({ ...n, subcategoria: e.target.value }))}
              aria-label="Subcategoría"
            />
            <Input
              placeholder="Bs."
              inputMode="decimal"
              value={nuevo.precio}
              onChange={(e) => setNuevo((n) => ({ ...n, precio: e.target.value }))}
              aria-label="Precio"
            />
            <Button onClick={() => void agregar()}>
              <Plus aria-hidden /> Agregar
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {error ? <p className="text-xs text-red-400">{error}</p> : null}

      <Card className="overflow-hidden">
        {cargando ? (
          <div className="flex items-center justify-center gap-2 py-16 text-xs text-zinc-500">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Cargando tarifario…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/70 text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <th className="px-3 py-2.5 font-semibold">Categoría</th>
                  <th className="px-3 py-2.5 font-semibold">Ítem</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Mín.</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Máx.</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Referencial</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Cobrado</th>
                  <th className="px-3 py-2.5 font-semibold">Notas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {filtrados.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-800/40">
                    <td className="px-3 py-2.5">
                      <Badge variant="neutral">{item.categoria}</Badge>
                      {item.subcategoria ? (
                        <p className="mt-0.5 text-[10px] text-zinc-500">{item.subcategoria}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-zinc-200">{item.nombre}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                      {item.precioMin === null ? "—" : formatearBs(item.precioMin)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-400">
                      {item.precioMax === null ? "—" : formatearBs(item.precioMax)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-300">
                      {item.precioReferencial === null ? "—" : formatearBs(item.precioReferencial)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-emerald-300">
                      {formatearBs(precioSugerido(item))}
                    </td>
                    <td className="max-w-[18rem] truncate px-3 py-2.5 text-xs text-zinc-500">
                      {item.notas || "—"}
                    </td>
                  </tr>
                ))}
                {filtrados.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-zinc-500">
                      No hay ítems en el tarifario. Importe la hoja “Tarifario”.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
