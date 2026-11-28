# COMPMASTER — Gestión integral del taller

Sistema de recepción, diagnóstico, cotización, reparación, seguimiento, control de calidad y
entrega para el taller de soporte técnico **COMPMASTER**.

La base es el proyecto Next.js ya existente (`frontend-recepcion`), evolucionado sin reemplazar su
arquitectura: **App Router + TypeScript + Tailwind + patrón Repository + localStorage**.

## Requisitos

- Node.js 20.9 o superior.
- npm.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm run start
npm run lint
npx tsc --noEmit
```

## Arquitectura

```text
app/                     Rutas (dashboard, órdenes, clientes, técnicos, tarifario, pedidos, importar, taller)
components/              UI compartida (estilo shadcn/ui) y navbar
core/domain/             Modelos puros: orden, estados, usuario, técnico, tarifa, pedido, importación
core/repositories/       Contrato + implementación localStorage (orders, techs, tarifa, pedidos, lotes)
core/utils/              Tiempos/SLA, WhatsApp, sesión de rol
modules/                 Módulos por funcionalidad (recepción, diagnóstico, seguimiento, QA, solución,
                         sugerencias, clientes, importación, reportes, taller)
docs/                    Informe de integración de los Excel
```

La UI solo conoce las interfaces de repositorio. Para migrar a Supabase/PostgreSQL se reemplaza el
singleton `ordenRepository` y las implementaciones locales, sin tocar páginas ni componentes.

## Funcionalidades

- **Recepción** con N° de servicio, cliente, celular, equipo (marca/modelo/serie), accesorios,
  ubicación, problema y técnico inicial.
- **Diagnóstico y cotización** por ítems (preventivo, reparación, venta), aprobación por ítem,
  total en Bs., y carga directa del **tarifario**.
- **Seguimiento** con 11 estados (incluye esperando repuesto, sin solución, cancelado y baja),
  corrección manual de estado y bitácora automática con fecha/hora.
- **QA** con los 5 checks obligatorios y bloqueo de “listo para entregar”.
- **Solución del problema** y **sugerencias/observaciones**: módulos internos, visibles solo para
  técnicos y encargados.
- **Clientes**: módulo derivado de las órdenes (una sola fuente de verdad), con historial, equipos,
  montos y saldo.
- **Técnicos**: maestro del taller, especialidades y rendimiento calculado desde las órdenes.
- **Tarifario**: catálogo administrable de servicios, repuestos y productos.
- **Pedidos de componentes**: seguimiento de estados, proveedor, costos y ticket asociado.
- **Importación Excel** con simulación previa, detección de duplicados, trazabilidad e idempotencia.
- **Exportación Excel** completa: Órdenes, Resumen, Clientes, Técnicos, Pedidos y Tarifario.
- **Roles** (Recepción / Técnico / Encargado) con restricciones de acceso.

## Roles

El rol se elige en la barra superior (demo, persistido en `localStorage`).

| Módulo | Recepción | Técnico | Encargado |
|---|---|---|---|
| Órdenes, clientes, tarifario (consulta) | Sí | Sí | Sí |
| Solución / sugerencias / `/taller` | No | Sí | Sí |
| Importar Excel, altas de tarifario/técnicos | No | No | Sí |

> Es una sesión de demostración. En producción el rol debe venir de la autenticación
> (Supabase/PostgreSQL); el chequeo central está en `core/domain/usuario.ts`.

## Importación de los Excel

1. Cambiar el modo a **Encargado**.
2. Abrir **Importar** (`/importar`).
3. Descargar el **Respaldo JSON** (recomendado antes de una importación grande).
4. Seleccionar el archivo `.xlsx`.
5. Revisar la simulación: órdenes nuevas, duplicadas omitidas, registros a revisar, clientes
   estimados, técnicos/tarifas/pedidos nuevos y advertencias.
6. Confirmar la importación.

Reglas aplicadas:

- La importación es **idempotente**: se identifica cada registro por `archivo + hoja + fila + id
  original`; volver a importar el mismo archivo omite todo.
- **No se fusionan órdenes por N° de servicio**. Los números repetidos (las hojas reinician
  numeración) se conservan como registros separados y se marcan para revisión.
- **No se inventan fechas, cobros ni historial**. Si falta una fecha se usa la fecha de importación
  y se marca la orden; `totalCobrado` queda en 0 porque el Excel no registra pagos.
- Cada registro conserva `origen: { sourceFile, sourceSheet, sourceRow, originalId, importedAt,
  importBatchId }`.
- Los **clientes** se derivan de las órdenes por celular normalizado + nombre; no se fusionan
  clientes con teléfonos distintos.
- Los **técnicos** se normalizan sin distinguir mayúsculas/acentos; los nombres desconocidos se
  crean marcados para revisión.

### Hojas reconocidas

| Hoja | Uso |
|---|---|
| `registro mayo a septiembre` | Órdenes históricas |
| `registro desde octubre adelante` | Órdenes históricas |
| `Órdenes` (reporte) | Órdenes del reporte exportado |
| `Técnicos` | Maestro de técnicos |
| `💰 Tarifario` | Catálogo de precios |
| `🛒 Pedidos Componentes` | Pedidos de componentes |
| `Dashboard`, `Resumen`, `Rendimiento Técnicos`, `Reg. Clientes` | Solo lectura/auditoría; no se
  convierten en órdenes |

## Respaldo y restauración

- **Descargar respaldo** en `/importar`: genera un JSON con todas las colecciones (`ordenes`,
  `tecnicos`, `tarifario`, `pedidos`, `importaciones`, `meta`, `rol`).
- **Restaurar**: reemplaza las colecciones desde el JSON y recarga la página.
- Antes de la primera migración de esquema se guarda una copia interna automática si el tamaño es
  menor a ~1,2 MB (por la cuota de `localStorage`); si no, use el respaldo descargable.

Claves de almacenamiento:

```text
compmaster_ordenes_v1
compmaster_tecnicos_v1
compmaster_tarifario_v1
compmaster_pedidos_v1
compmaster_importaciones_v1
compmaster_meta_v1
compmaster_rol_v1
```

## Datos históricos integrados

Resultado de la importación de los archivos entregados:

- `RECEPCION CAMACHO COMPMASTER11-09.xlsx`: **1.366 órdenes** (859 filas con ticket —819 números
  únicos en esa hoja—, 5 registros sin ticket y 502 de octubre), **9 técnicos de la hoja** (32 en el
  maestro al sumar nombres de órdenes), **187 ítems de tarifario**, **55 pedidos de componentes**.
- `Reporte_COMPMASTER_2026-11-27.xlsx`: **8 órdenes** del reporte del sistema.
- Total: **1.374 órdenes**.

Detalle de calidad de datos, decisiones y pendientes en
[`docs/INFORME-INTEGRACION.md`](docs/INFORME-INTEGRACION.md).

## Limitaciones conocidas

- Persistencia por navegador (`localStorage`), sin multiusuario real todavía.
- La sesión de rol es de demostración.
- El Excel histórico no registra pagos: `totalCobrado` se deja en 0; el saldo se calcula como
  `total - anticipo`.
- Las fechas de cambio de estado no existen en la fuente: solo se registran recepción y entrega
  cuando el Excel las trae.
- Los N° de servicio se repiten entre hojas y archivos; se conservan y marcan, no se fusionan.
