# Arquitectura por módulos y componentes

Fecha: 03/12/2026
Proyecto: `frontend-recepcion` (Next.js 16, TypeScript estricto, Tailwind 4).

Este documento describe la separación de **formularios y registros** en
componentes pequeños dentro de `modules/`. El objetivo es que ninguna página
concentre cientos de líneas de JSX: cada pantalla compone piezas y cada pieza
vive en el módulo de su dominio, de modo que un cambio de diseño se localiza
abriendo uno o dos archivos.

> No se cambió ningún comportamiento, texto, clase Tailwind ni flujo de datos.
> Solo se movió el código de sitio.

## 1. Reglas de la arquitectura

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| Ruta | `app/**/page.tsx` | Carga de datos, estado de la pantalla y composición. Sin bloques largos de JSX. |
| Componente | `modules/<dominio>/components/*.tsx` | Presentación + interacción local de una sección (formulario, tabla, cabecera, panel). |
| Lógica pura | `modules/<dominio>/utils/*.ts` | Filtros, ordenamientos, cálculos y resúmenes sin React. |
| Hook | `modules/<dominio>/hooks/*.ts` | Estado y acciones compartidas de un módulo (p. ej. importación). |
| Dominio | `core/domain/*` | Modelos y reglas del negocio (sin React). |
| Persistencia | `core/repositories/*` | Contratos + implementaciones locales (localStorage). |

Convenciones de los componentes nuevos:

- Primera línea `"use client";` porque todos consumen estado, eventos o APIs del
  navegador.
- Export nombrado en PascalCase (`export function ClientesTabla(...)`).
- Props tipadas con `interface` y nombres de archivo en kebab-case.
- Imports con alias `@/...`; sin `any`.
- Un componente por archivo y, cuando aplica, tipos exportados junto a él
  (`NuevoTecnico`, `NuevaTarifaItem`, `Fase`, `SeccionesImportacion`).

## 2. Mapa de páginas a componentes

### Tablero (`/`) — `app/page.tsx` (169 líneas)

```text
modules/tablero/
  components/tablero-filtros.tsx   Tarjeta de filtros y criterio de orden
  components/tablero-kpi.tsx       Tarjeta KPI con icono y tono
  components/tablero-kpis.tsx      Las dos filas de indicadores
  components/tablero-resumen.tsx   Barras por estado, sucursal, equipo y técnico
  utils/tablero.ts                 Filtros, ordenamientos, rangos y etiquetas
  utils/resumen.ts                 calcularResumen() y hayFiltrosActivos()
```

### Orden (`/ordenes/[id]`) — `app/ordenes/[id]/page.tsx` (72 líneas)

```text
modules/ordenes/components/
  orden-detalle.tsx             Estado de pestañas, edición y eliminación
  orden-cabecera.tsx            Cabecera fija: estado, tiempos, WhatsApp, Editar
  panel-resumen.tsx             Resumen + edición + zona de peligro
  panel-diagnostico.tsx         Evaluación técnica y uso interno
  evaluacion-tecnica-card.tsx   Formulario de técnico y diagnóstico
  orden-uso-interno.tsx         Solución del problema y sugerencias
  panel-cotizacion.tsx          Pestaña de cotización
  panel-flujo.tsx               Pestaña de flujo y tiempos
  panel-qa.tsx                  Pestaña de control de calidad
  orden-zona-peligro.tsx        Tarjeta de eliminación
  eliminar-orden-dialogo.tsx    Confirmación de borrado con detalle
  cargando-orden.tsx            Estado de carga
```

### Clientes (`/clientes` y `/clientes/[id]`)

`app/clientes/page.tsx` (72 líneas) y `app/clientes/[id]/page.tsx` (90 líneas).

```text
modules/clientes/components/
  clientes-cabecera.tsx    Título, buscador y nueva recepción
  clientes-kpis.tsx        Cuatro mini KPI del listado
  clientes-tabla.tsx       Tabla de clientes
  cliente-cabecera.tsx     Ficha: nombre, badges y acciones
  cliente-ficha-form.tsx   Formulario de edición de la ficha
  cliente-notas-card.tsx   Notas + tarjeta de dato reutilizable
  cliente-equipos-card.tsx Equipos registrados
  cliente-historial.tsx    Historial de servicios
  cliente-detalle.tsx      Composición de la ficha
  cargando-cliente.tsx     Estado de carga
```

### Recepción (`/ordenes/nueva` y edición de una orden)

`modules/recepcion/` concentra el alta y la edición de los datos de recepción y
equipo. La página solo monta el formulario.

```text
modules/recepcion/
  components/recepcion-form.tsx          Composición del formulario de alta
  components/recepcion-fechas-card.tsx   Fechas, atajos y entrega prometida
  components/recepcion-cliente-card.tsx  Cliente y sugerencias de recurrentes
  components/recepcion-equipo-card.tsx   Tipo de equipo y especificaciones
  components/recepcion-problema-card.tsx N° de servicio, técnico y problema
  components/recepcion-ventas-card.tsx   Ventas adicionales / upgrades
  components/recepcion-acciones.tsx      Error general y botones de guardado
  hooks/use-recepcion-form.ts            Estado, efectos, validación y guardado
  utils/recepcion-formulario.ts          Tipos, valores iniciales, fechas y validar()
  components/editar-orden-form.tsx       Composición de la edición
  components/editar-orden-fechas-card.tsx
  components/editar-orden-cliente-card.tsx
  components/editar-orden-equipo-card.tsx
  components/editar-orden-acciones.tsx   Error y barra de guardado
  hooks/use-editar-orden-form.ts         Estado, validación y guardado de la edición
  utils/editar-orden-formulario.ts       estadoInicial() y construirCambios()
```

### Diagnóstico y cotización

```text
modules/diagnostico/
  components/cotizador-servicios.tsx       Composición del cotizador
  components/cotizador-cabecera.tsx        Código, aprobados y toggle de boleta
  components/cotizador-nuevo-concepto.tsx  Tarifario, tipo, precio y mano de obra
  components/cotizador-lista-items.tsx     Lista de conceptos
  components/cotizador-item-row.tsx        Fila de concepto con acciones
  components/cotizador-edicion-item.tsx    Edición inline del ítem
  components/cotizador-resumen.tsx         Totales aprobados/pendientes
  components/cotizador-acciones.tsx        WhatsApp y guardado
  hooks/use-cotizador.ts                   Estado, cálculo y guardado
  utils/cotizador.ts                       Estilos, etiquetas y validaciones

modules/ordenes/components/boleta-preview.tsx  Boleta en vivo (componente compartido)
```

La **boleta en vivo** es un único componente reutilizado por el cotizador y por
las pestañas Resumen, Diagnóstico, Flujo y QA del detalle de la orden. En
Cotización se muestra junto a la edición de ítems (con el borrador que se está
escribiendo); en el resto refleja los datos guardados y se completa a medida que
avanza el flujo, hasta quedar como boleta final en Control QA.

### Técnicos (`/tecnicos`) — `app/tecnicos/page.tsx` (115 líneas)

```text
modules/tecnicos/
  components/tecnicos-cabecera.tsx    Rol, acceso al área técnica y sincronizar
  components/tecnicos-kpis.tsx        Cuatro indicadores de carga y tiempos
  components/nuevo-tecnico-form.tsx   Alta de técnico
  components/tecnicos-tabla.tsx       Tabla de rendimiento
  utils/calcular-rendimiento.ts      Cálculo de rendimiento y resumen de tiempos
```

### Tarifario (`/tarifario`) — `app/tarifario/page.tsx` (108 líneas)

```text
modules/tarifario/components/
  tarifario-cabecera.tsx   Título, búsqueda y filtro por categoría
  tarifario-kpis.tsx       Ítems activos, categorías y resultados
  nueva-tarifa-form.tsx    Alta de ítem
  tarifario-tabla.tsx      Tabla de precios
```

### Pedidos (`/pedidos`) — `app/pedidos/page.tsx` (59 líneas)

```text
modules/pedidos/components/
  pedidos-cabecera.tsx   Título, búsqueda y filtro por estado
  pedidos-kpis.tsx       Totales, en curso y mostrados
  pedidos-tabla.tsx      Tabla con cambio de estado por fila
```

### Taller (`/taller`) — `app/taller/page.tsx` (98 líneas)

```text
modules/taller/components/
  taller-cabecera.tsx            Título, restricción, rol y actualizar
  taller-kpis.tsx                Activas, con solución y sugerencias pendientes
  taller-lista-ordenes.tsx       Listado lateral seleccionable
  taller-detalle-orden.tsx       Solución y sugerencias de la orden elegida
  taller-acceso-restringido.tsx  Aviso para roles sin permiso
```

### Importar (`/importar`) — `app/importar/page.tsx` (81 líneas)

```text
modules/importacion/
  components/importar-cabecera.tsx          Respaldo JSON y restauración
  components/importar-selector-archivo.tsx  Zona de carga y análisis del Excel
  components/importar-simulacion.tsx        Dry run, secciones y confirmación
  components/importar-dato-resumen.tsx      Métrica reutilizable
  components/importar-seccion-toggle.tsx    Checkbox de sección reutilizable
  components/importar-completado.tsx        Resultado del lote
  components/importar-historial.tsx         Últimos lotes
  components/importar-acceso-restringido.tsx Acceso solo para encargado
  hooks/use-importar.ts                     Fases, archivo, respaldo y confirmación
```

## 3. Dónde tocar según el cambio

| Quiero cambiar… | Abrir |
|---|---|
| Los filtros o KPIs del tablero | `modules/tablero/components/tablero-filtros.tsx` / `tablero-kpis.tsx` |
| La tabla de órdenes del tablero | `modules/seguimiento/components/ordenes-table.tsx` |
| La cabecera de una orden | `modules/ordenes/components/orden-cabecera.tsx` |
| El formulario de técnico/diagnóstico | `modules/ordenes/components/evaluacion-tecnica-card.tsx` |
| Los datos de recepción/equipo | `modules/recepcion/components/recepcion-*-card.tsx` y `editar-orden-*-card.tsx` |
| La validación o los atajos de fecha | `modules/recepcion/utils/recepcion-formulario.ts` |
| El guardado de recepción/edición | `modules/recepcion/hooks/use-recepcion-form.ts` / `use-editar-orden-form.ts` |
| La cotización | `modules/diagnostico/components/cotizador-*.tsx` |
| La boleta en vivo | `modules/ordenes/components/boleta-preview.tsx` |
| La ficha de un cliente | `modules/clientes/components/cliente-*.tsx` |
| El alta de técnicos o tarifas | `nuevo-tecnico-form.tsx` / `nueva-tarifa-form.tsx` |
| La simulación de importación | `modules/importacion/components/importar-simulacion.tsx` |

## 4. Validación ejecutada

- `tsc --noEmit --incremental false`: sin errores.
- `eslint .`: sin errores ni advertencias.
- `next build`: compila y prerenderiza las 13 rutas (`/`, `/clientes`,
  `/clientes/[id]`, `/importar`, `/ordenes/[id]`, `/ordenes/nueva`, `/pedidos`,
  `/taller`, `/tarifario`, `/tecnicos` y `/_not-found`), con las dos rutas
  dinámicas en Partial Prerender.
- Revisión de literalidad: los bloques JSX eliminados de cada página aparecen
  verbatim en los componentes nuevos; los únicos cambios son imports,
  interfaces de props y callbacks con la misma semántica.
