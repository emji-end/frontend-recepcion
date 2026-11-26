import type { ComponentProps } from "react";

import { cn } from "./utils";

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "h-9 w-full rounded-md border border-zinc-700 bg-zinc-950/70 px-3 text-sm text-zinc-100 shadow-inner shadow-black/20 transition-colors placeholder:text-zinc-500 focus-visible:border-emerald-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
