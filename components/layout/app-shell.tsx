"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

/**
 * Cierra el menú lateral cuando cambia la ruta (por ejemplo al tocar un enlace
 * del sidebar en celular). Va aislado en Suspense porque usePathname() depende
 * de datos que solo existen en tiempo de ejecución.
 */
function CerrarAlNavegar({ onCerrar }: { onCerrar: () => void }) {
  const pathname = usePathname();
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current !== pathname) {
      anterior.current = pathname;
      onCerrar();
    }
  }, [pathname, onCerrar]);

  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const cerrar = useCallback(() => setMenuAbierto(false), []);

  useEffect(() => {
    if (!menuAbierto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAbierto(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => {
      document.body.style.overflow = anterior;
      window.removeEventListener("keydown", alTeclear);
    };
  }, [menuAbierto]);

  return (
    <div className="min-h-dvh bg-background">
      <Suspense fallback={null}>
        <CerrarAlNavegar onCerrar={cerrar} />
      </Suspense>

      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-black"
      >
        Saltar al contenido
      </a>

      <Sidebar abierto={menuAbierto} onCerrar={cerrar} />

      {menuAbierto ? (
        <button
          type="button"
          aria-label="Cerrar menú lateral"
          onClick={cerrar}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <Topbar onAbrirMenu={() => setMenuAbierto(true)} />
        <main
          id="contenido"
          className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-6 pb-16 sm:px-5 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}