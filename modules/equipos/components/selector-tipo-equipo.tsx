"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  CATEGORIAS_EQUIPO,
  META_CATEGORIA_EQUIPO,
  combinarTiposEquipo,
  type CategoriaEquipo,
  type TipoEquipo,
} from "@/core/domain/equipo";
import {
  EVENTO_EQUIPOS,
  equipoRepository,
} from "@/core/repositories/local-equipo.repository";

interface SelectorTipoEquipoProps {
  id?: string;
  value: string;
  /** Etiqueta registrada en la orden, por si el catálogo aún no la tiene. */
  etiquetaActual?: string;
  onChange: (tipo: TipoEquipo) => void;
  /** Permite abrir el alta rápida de un tipo nuevo. */
  permitirCrear?: boolean;
  className?: string;
}

/**
 * Selector de tipo de equipo con alta en línea.
 * Los tipos nuevos se guardan en `equipoRepository` y quedan disponibles
 * para próximas recepciones; la orden conserva la etiqueta elegida.
 */
export function SelectorTipoEquipo({
  id = "equipoTipo",
  value,
  etiquetaActual,
  onChange,
  permitirCrear = true,
  className,
}: SelectorTipoEquipoProps) {
  const [catalogo, setCatalogo] = useState<TipoEquipo[]>(() => combinarTiposEquipo([]));
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState<CategoriaEquipo>("GENERAL");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = () =>
      void equipoRepository.getAll().then((tipos) => {
        if (activo) setCatalogo(tipos);
      });
    const temporizador = setTimeout(cargar, 0);
    window.addEventListener(EVENTO_EQUIPOS, cargar);
    return () => {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_EQUIPOS, cargar);
    };
  }, []);

  const valorVisible =
    catalogo.some((tipo) => tipo.id === value) || !etiquetaActual
      ? catalogo
      : [
          ...catalogo,
          {
            id: value,
            etiqueta: etiquetaActual,
            categoria: "GENERAL" as CategoriaEquipo,
            esBase: false,
          },
        ];

  async function guardarTipo(): Promise<void> {
    setGuardando(true);
    setError(null);
    try {
      const tipo = await equipoRepository.crear({ etiqueta: nombre, categoria });
      const actualizado = await equipoRepository.getAll();
      setCatalogo(actualizado);
      onChange(tipo);
      setNombre("");
      setCategoria("GENERAL");
      setCreando(false);
    } catch (problema) {
      setError(
        problema instanceof Error ? problema.message : "No se pudo agregar el tipo de equipo.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className={className}>
      <div className="flex items-stretch gap-2">
        <Select
          id={id}
          value={value}
          onChange={(evento) => {
            const tipo = valorVisible.find((actual) => actual.id === evento.target.value);
            if (tipo) onChange(tipo);
          }}
          aria-label="Tipo de equipo"
        >
          {valorVisible.map((tipo) => (
            <option key={tipo.id} value={tipo.id}>
              {tipo.etiqueta}
              {tipo.esBase ? "" : " (personalizado)"}
            </option>
          ))}
        </Select>
        {permitirCrear ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCreando((actual) => !actual);
              setError(null);
            }}
            title="Agregar un tipo de equipo nuevo"
            className="shrink-0"
          >
            {creando ? <X aria-hidden /> : <Plus aria-hidden />}
            <span className="hidden sm:inline">{creando ? "Cerrar" : "Agregar tipo"}</span>
          </Button>
        ) : null}
      </div>

      {creando ? (
        <div className="mt-2 space-y-2 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.04] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
            Nuevo tipo de equipo
          </p>
          <div className="grid gap-2 sm:grid-cols-[1fr_11rem_auto]">
            <Field label="Nombre" htmlFor={`${id}-nuevo`}>
              <Input
                id={`${id}-nuevo`}
                value={nombre}
                onChange={(evento) => {
                  setNombre(evento.target.value);
                  setError(null);
                }}
                placeholder="Ej: Consola de videojuegos"
                autoFocus
                onKeyDown={(evento) => {
                  if (evento.key === "Enter") {
                    evento.preventDefault();
                    void guardarTipo();
                  }
                }}
              />
            </Field>
            <Field label="Categoría" htmlFor={`${id}-categoria`}>
              <Select
                id={`${id}-categoria`}
                value={categoria}
                onChange={(evento) => setCategoria(evento.target.value as CategoriaEquipo)}
              >
                {CATEGORIAS_EQUIPO.map((valor) => (
                  <option key={valor} value={valor}>
                    {META_CATEGORIA_EQUIPO[valor].etiqueta}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-end">
              <Button
                size="sm"
                onClick={() => void guardarTipo()}
                disabled={guardando || nombre.trim().length < 2}
                className="w-full sm:w-auto"
              >
                {guardando ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Check aria-hidden />
                )}
                Guardar tipo
              </Button>
            </div>
          </div>
          <p className="text-[10px] text-zinc-500">
            {META_CATEGORIA_EQUIPO[categoria].descripcion}
          </p>
          {error ? <p className="text-[11px] text-red-400">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
