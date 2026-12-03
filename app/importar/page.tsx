"use client";

import { AlertTriangle } from "lucide-react";

import { puedeImportar } from "@/core/domain/usuario";
import { ImportarAccesoRestringido } from "@/modules/importacion/components/importar-acceso-restringido";
import { ImportarCabecera } from "@/modules/importacion/components/importar-cabecera";
import { ImportarCompletado } from "@/modules/importacion/components/importar-completado";
import { ImportarHistorial } from "@/modules/importacion/components/importar-historial";
import { ImportarSelectorArchivo } from "@/modules/importacion/components/importar-selector-archivo";
import { ImportarSimulacion } from "@/modules/importacion/components/importar-simulacion";
import { useImportar } from "@/modules/importacion/hooks/use-importar";
import { useRol } from "@/modules/taller/hooks/use-rol";

export default function ImportarPage() {
  const rol = useRol();
  const permitido = puedeImportar(rol);
  const {
    fase,
    plan,
    lote,
    error,
    lotes,
    secciones,
    cambiarSeccion,
    analizarArchivo,
    confirmar,
    cancelar,
    descargarRespaldo,
    restaurarArchivo,
  } = useImportar();

  if (!permitido) {
    return <ImportarAccesoRestringido rol={rol} />;
  }

  return (
    <div className="space-y-5">
      <ImportarCabecera
        rol={rol}
        onDescargarRespaldo={descargarRespaldo}
        onRestaurarArchivo={restaurarArchivo}
      />

      {error ? (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}

      {fase === "inicio" || fase === "analizando" ? (
        <ImportarSelectorArchivo fase={fase} onAnalizarArchivo={analizarArchivo} />
      ) : null}

      {plan && (fase === "listo" || fase === "importando" || fase === "hecho") ? (
        <>
          <ImportarSimulacion
            plan={plan}
            fase={fase}
            secciones={secciones}
            onCambioSeccion={cambiarSeccion}
            onCancelar={cancelar}
            onConfirmar={confirmar}
          />

          {lote ? <ImportarCompletado lote={lote} /> : null}
        </>
      ) : null}

      <ImportarHistorial lotes={lotes} />

      {plan ? (
        <p className="flex items-center gap-1.5 text-[10px] text-zinc-600">
          <AlertTriangle className="size-3" aria-hidden />
          Los registros con revisión se importan marcados; no se descartan ni se corrigen solos.
          Descargue el respaldo JSON antes de una importación grande.
        </p>
      ) : null}
    </div>
  );
}
