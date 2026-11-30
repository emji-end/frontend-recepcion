"use client";

import { useEffect, useState, type ReactNode } from "react";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    if (!menuAbierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [menuAbierto]);

  return (
    <div className="min-h-dvh">
      <Sidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />

      {menuAbierto ? (
        <button
          type="button"
          aria-label="Cerrar menú lateral"
          onClick={() => setMenuAbierto(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <Topbar onAbrirMenu={() => setMenuAbierto(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-5 pb-16 sm:px-4 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
