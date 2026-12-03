"use client";

import { Wrench } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function ClienteEquiposCard({ equipos }: { equipos: readonly string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Wrench className="size-4 text-emerald-400" aria-hidden />
          Equipos registrados ({equipos.length})
        </CardTitle>
        <CardDescription>Equipos que este cliente trajo al taller.</CardDescription>
      </CardHeader>
      <CardContent>
        {equipos.length === 0 ? (
          <p className="text-xs text-zinc-500">Sin equipos registrados.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {equipos.map((equipo) => (
              <li
                key={equipo}
                className="rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs text-zinc-300"
              >
                {equipo}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
