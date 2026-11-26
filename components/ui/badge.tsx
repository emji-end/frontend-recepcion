import type * as React from "react";

import { META_ESTADO, type EstadoOrden } from "@/core/domain/estados";

import { cn } from "./utils";

export type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "info" | "violet";

const VARIANTES: Record<BadgeVariant, string> = {
  neutral: "border-zinc-700 bg-zinc-800/80 text-zinc-200",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  warning: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  danger: "border-red-500/40 bg-red-500/10 text-red-300",
  info: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  violet: "border-violet-500/40 bg-violet-500/10 text-violet-300",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        VARIANTES[variant],
        className,
      )}
      {...props}
    />
  );
}

/** Badge que traduce un estado del flujo a su color y etiqueta. */
export function EstadoBadge({ estado, className }: { estado: EstadoOrden; className?: string }) {
  const meta = META_ESTADO[estado];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none",
        meta.badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.punto)} aria-hidden />
      {meta.etiqueta}
    </span>
  );
}
