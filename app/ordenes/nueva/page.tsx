import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { RecepcionForm } from "@/modules/recepcion/components/recepcion-form";

export default function NuevaRecepcionPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Volver al tablero
        </Link>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-50">
          Nueva recepción
        </h1>
        <p className="text-xs text-zinc-500">
          Registre el ingreso del equipo con los mismos datos de la boleta física.
        </p>
      </div>

      <RecepcionForm />
    </div>
  );
}
