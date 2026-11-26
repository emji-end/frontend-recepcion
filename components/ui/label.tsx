import type { ComponentProps, ReactNode } from "react";

import { cn } from "./utils";

export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      className={cn(
        "block text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400",
        className,
      )}
      {...props}
    />
  );
}

export interface FieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/** Campo de formulario con label, ayuda y error (patrón shadcn Form simplificado). */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-emerald-400">*</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-[11px] font-medium text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}
