import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { Navbar } from "@/components/layout/navbar";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "COMPMASTER | Control de Taller",
  description:
    "Recepción, diagnóstico, seguimiento técnico y control de calidad para el taller COMPMASTER.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`dark ${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full bg-zinc-950 text-zinc-100 antialiased">
        <Navbar />
        <main className="mx-auto w-full max-w-[1500px] px-4 pb-14 pt-24 lg:px-6">{children}</main>
      </body>
    </html>
  );
}
