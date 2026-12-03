"use client";

import type { Dispatch, SetStateAction } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export interface NuevoTecnico {
  nombre: string;
  nivel: string;
  especialidad: string;
  sucursal: string;
}

interface NuevoTecnicoFormProps {
  nuevo: NuevoTecnico;
  setNuevo: Dispatch<SetStateAction<NuevoTecnico>>;
  onAgregar: () => void;
}

/** Alta de técnico en el maestro del taller. */
export function NuevoTecnicoForm({ nuevo, setNuevo, onAgregar }: NuevoTecnicoFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xs uppercase tracking-[0.14em] text-zinc-400">
          Nuevo técnico
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-[1fr_9rem_1fr_8rem_auto]">
        <Input
          placeholder="Nombre"
          value={nuevo.nombre}
          onChange={(e) => setNuevo((n) => ({ ...n, nombre: e.target.value }))}
          aria-label="Nombre del técnico"
        />
        <Select
          value={nuevo.nivel}
          onChange={(e) => setNuevo((n) => ({ ...n, nivel: e.target.value }))}
          aria-label="Nivel"
        >
          <option value="Básico">Básico</option>
          <option value="Intermedio">Intermedio</option>
          <option value="Avanzado">Avanzado</option>
        </Select>
        <Input
          placeholder="Especialidad"
          value={nuevo.especialidad}
          onChange={(e) => setNuevo((n) => ({ ...n, especialidad: e.target.value }))}
          aria-label="Especialidad"
        />
        <Select
          value={nuevo.sucursal}
          onChange={(e) => setNuevo((n) => ({ ...n, sucursal: e.target.value }))}
          aria-label="Sucursal"
        >
          <option value="La Paz">La Paz</option>
          <option value="El Alto">El Alto</option>
        </Select>
        <Button onClick={onAgregar}>
          <Plus aria-hidden /> Agregar
        </Button>
      </CardContent>
    </Card>
  );
}
