# Refactor de evolución — COMPMASTER

Fecha: 29/11/2026
Proyecto: `frontend-recepcion` (Next.js 16, TypeScript, Tailwind 4, localStorage).

Este documento resume la refactorización correctiva aplicada sobre la app
existente: navegación, flujo de recepción, clientes recurrentes, equipos
dinámicos, venta de servicios/insumos, mano de obra y edición trazable.

## 1. Objetivos cubiertos

| Requerimiento | Implementación |
|---|---|
| Sidebar fijo + barra superior limpia | `components/layout/app-shell.tsx`, `sidebar.tsx`, `topbar.tsx` |
| Grupos de navegación | Operación, Taller y Ventas, Reportes (exportar/importar) |
| Detalle por pestañas | `app/ordenes/[id]/page.tsx` + `ResumenOrden`, `FlujoOrden`, cotizador y QA (Diagnóstico y Cotización separadas) |
| Tablero por actividad | Editados en 24 h y registros nuevos primero; sin nombre/N° al final |
| Cabecera fija con contexto | Estado, tiempo transcurrido, `Editado recientemente`, WhatsApp y Editar |
| Fechas primero en recepción | Tarjeta inicial con recepción editable y atajos de entrega |
| Tablero por registro reciente | Orden por defecto `RECIENTES` + selector de 5 criterios |
| Cliente persistido | `core/domain/cliente.ts` + `ClienteRepository` local |
| Búsqueda y vinculación de clientes | `ClienteSugerencias` en recepción; actualiza la ficha al guardar |
| Tipos de equipo dinámicos | `core/domain/equipo.ts` + `EquipoRepository` + `SelectorTipoEquipo` |
| Especificaciones por tipo | `EspecificacionesEquipo` (RAM/procesador/disco o impresora) |
| Ventas adicionales | Sección en recepción; ítems `ventaAdicional` aprobados |
| Mano de obra por ítem | Monto o porcentaje con cálculo de Bs. e insumo |
| Edición con historial | `actualizadoEn`, evento `EDICION`, badge 24 h |
| Eliminación con confirmación escrita | Zona de peligro + `ConfirmarEliminacion` (escribir `ELIMINAR`) |
| Arquitectura escalable | Repositorios por entidad, dominio puro, esquema Supabase |
| Sin `any` | `tsc --noEmit` estricto sin errores |

## 2. Decisiones de diseño

### 2.1 Clientes: maestro + históricos derivados

- `Cliente` tiene ficha propia (nombre, celular, notas, timestamps).
- Las órdenes guardan `clienteId` y un snapshot de nombre/celular.
- `construirClientes(clientes, ordenes)` combina el maestro con los clientes
  históricos que aún no tienen ficha (`registrado: false`).
- La recepción busca por celular normalizado y nombre, muestra el historial y
  permite vincular. Si se vincula, se actualiza la ficha con los datos escritos.
- Se evita la fusión automática por nombre: solo se agrupa por `clienteId`.

### 2.2 Equipos dinámicos

- El catálogo base es `LAPTOP`, `PC`, `IMPRESORA`, `OTRO`; los tipos nuevos se
  guardan con id derivado del nombre y una categoría (`COMPUTO`, `IMPRESORA`,
  `GENERAL`).
- La orden persiste `equipoTipo`, `equipoTipoEtiqueta` y `equipoCategoria`, de
  modo que el histórico no cambia si el catálogo se renombra.
- La categoría decide los campos: RAM/procesador/almacenamiento o tipo de
  impresora/estado del consumible; las observaciones están siempre disponibles.

### 2.3 Mano de obra

- `precioBs` es el precio total al cliente.
- `manoObraModo` (`SIN_DESGLOSE`, `MONTO`, `PORCENTAJE`) y `manoObraValor` son
  la entrada.
- `manoObraBs` e `insumoBs` se recalculan al crear o editar el ítem; el
  porcentaje se muestra como dato derivado.
- Los ítems de venta se marcan como `ventaAdicional` y se aprueban al aceptarse
  en recepción.

### 2.4 Edición trazable

- Cada orden tiene `creadoEn`, `actualizadoEn` y `actualizadoPor`.
- `eventos[]` es el historial auditable: `CREACION`, `ESTADO`, `EDICION`,
  `COTIZACION`, `QA`, `NOTA`, `SOLUCION`, `SUGERENCIA`.
- Solo las ediciones de datos actualizan `actualizadoEn`; las notas y los
  cambios de estado no cuentan como "editado".
- `esEditadaRecientemente()` usa una ventana de 24 h y el reloj compartido
  (`useAhora`) para evitar leer la hora durante el prerender.

## 3. Archivos principales

Nuevos:

```text
core/domain/cliente.ts
core/domain/equipo.ts
core/repositories/cliente.repository.ts
core/repositories/local-cliente.repository.ts
core/repositories/equipo.repository.ts
core/repositories/local-equipo.repository.ts
components/layout/app-shell.tsx
components/layout/sidebar.tsx
components/layout/topbar.tsx
components/layout/busqueda-global.tsx
components/layout/boton-exportar.tsx
components/ui/tabs.tsx
components/ui/confirmar-eliminacion.tsx
modules/clientes/components/cliente-sugerencias.tsx
modules/equipos/components/especificaciones-equipo.tsx
modules/equipos/components/selector-tipo-equipo.tsx
modules/ordenes/components/resumen-orden.tsx
modules/ordenes/components/flujo-orden.tsx
modules/recepcion/components/editar-orden-form.tsx
modules/seguimiento/hooks/use-reloj.ts
docs/ESQUEMA-SUPABASE.sql
docs/MIGRACION-SUPABASE.md
```

Modificados (selección): `core/domain/orden.ts`, `local-orden.repository.ts`,
`recepcion-form.tsx`, `cotizador-servicios.tsx`, `bitacora-notas.tsx`,
`app/ordenes/[id]/page.tsx`, `app/page.tsx`, clientes, técnicos, exportación,
importación, `almacen.ts`, `sesion.ts` y `usuario.ts`.

## 4. Validación ejecutada

- `tsc --noEmit`: sin errores.
- `eslint .`: sin errores ni warnings.
- `next build`: compila y prerenderiza las 13 rutas; las rutas dinámicas
  `ordenes/[id]` y `clientes/[id]` quedan como Partial Prerender.
- Prueba de humo con los repositorios reales compilados sobre un
  `localStorage` simulado:
  - catálogo base + tipo personalizado (`CONSOLA_DE_VIDEOJUEGOS`);
  - cliente repetido por celular (`71234567` vs `+591 712-34567`) sin duplicar;
  - ítem `180 Bs.` con 30 % de mano de obra = `54 Bs.` + `126 Bs.` de insumo;
  - orden con venta adicional, total `300 Bs.`;
  - edición con `actualizadoEn` y evento `EDICION`;
  - cotización final `400 Bs.` con `134 Bs.` de mano de obra y `266 Bs.` de
    insumos;
  - normalización de una orden antigua sin campos nuevos y reconstrucción de su
    historial.
- Se corrigió el prerender de `usePathname` aislándolo en Suspense por enlace y
  por título, de modo que el armazón (sidebar + topbar) también aparece en las
  rutas dinámicas (Cache Components).
- Sin `any` en el código de la app.

No se dispone de navegador automatizado en este entorno, por lo que la
verificación visual final debe hacerse abriendo `npm run dev` y recorriendo:

1. Recepción con cliente nuevo y con cliente existente.
2. Alta de un tipo de equipo personalizado y sus campos.
3. Venta adicional + cotización con mano de obra en % y en Bs.
4. Edición de una orden y badge `Editado recientemente`.
5. Flujo de estados, QA y exportación Excel.

## 5. Pendientes recomendados

- Implementar los repositorios Supabase y la autenticación real.
- Añadir control optimista de concurrencia (`actualizadoEn` como versión).
- Pruebas E2E (Playwright) de recepción, cotización y edición.
- Decidir si los clientes históricos se migran a fichas reales en bloque.
- Definir SLAs por tipo de servicio y sucursal.
