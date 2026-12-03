# COMPMASTER — Gestión integral del taller

Sistema de recepción, diagnóstico, cotización con mano de obra, venta de
servicios e insumos, seguimiento, control de calidad y entrega para el taller
**COMPMASTER (Venta y Soporte Técnico)**.

Stack: **Next.js 16 (App Router) + TypeScript estricto + Tailwind CSS 4 +
componentes estilo shadcn/ui + patrón Repository**. Hoy persiste en
`localStorage`; el esquema y la guía para pasar a **Supabase/PostgreSQL** están
incluidos.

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
app/                     Rutas: tablero, recepción, orden, clientes, técnicos, tarifario, pedidos, importar
components/layout/       AppShell, Sidebar, Topbar, búsqueda global y botón de exportación
components/ui/           UI compartida (botones, tarjetas, tabs, campos, checkbox…)
core/domain/             Modelos puros: orden, cliente, equipo, estados, usuario, técnico, tarifa, pedido, importación
core/repositories/       Contratos + implementaciones localStorage (orden, cliente, equipo, técnico…)
core/utils/              Tiempos/SLA, ediciones recientes, WhatsApp, sesión de usuario/rol
modules/                 Módulos por funcionalidad; cada uno con components/ (formularios y registros),
                         utils/ (cálculos puros) y hooks/ (estado compartido)
docs/                    Arquitectura por módulos, informe de integración, esquema Supabase y migración
```

La UI solo conoce las interfaces (`OrdenRepository`, `ClienteRepository`,
`EquipoRepository`, …). Cambiar el singleton exportado por una implementación
Supabase no obliga a tocar páginas ni componentes.

Cada página de `app/` actúa como composición delgada: los formularios, tablas y
registros viven en `modules/<dominio>/components/`, los cálculos en `utils/` y el
estado compartido en `hooks/`. El mapa completo de páginas a componentes está en
`docs/ARQUITECTURA-MODULOS.md`.

## Navegación

- **Sidebar fijo en escritorio** y deslizable en móvil.
- **Operación**: Tablero, Nueva Recepción, Clientes.
- **Taller y Ventas**: Técnicos y Tiempos, Tarifario, Pedidos / Repuestos.
- **Reportes**: Exportar Excel e Importar Excel (solo encargado).
- **Barra superior delgada**: sucursal `CENTRAL`, sección actual, búsqueda
  global (órdenes y clientes), selector rápido de **usuario/rol** y botón
  `+ Nueva Recepción`.

## Flujo de recepción

1. **Fechas primero**: fecha/hora de recepción (por defecto ahora, editable) y
   entrega estimada con atajos **Hoy mismo**, **Mañana**, **+2 días** o
   **Sin fecha**.
2. **Cliente recurrente**: al escribir nombre o celular se buscan coincidencias
   en el maestro y en el historial. La tarjeta indica cuántas órdenes y equipos
   tiene y permite **vincular** la nueva orden; si no existe, se crea al guardar.
3. **Equipo dinámico**:
   - Tipos base `Laptop`, `PC`, `Impresora`, `Otro` + **Agregar tipo de equipo**
     (se guarda en el catálogo).
   - **Laptop/PC**: RAM, procesador, almacenamiento, marca, modelo, serie,
     accesorios y observaciones no estándar.
   - **Impresora**: tipo de impresora, estado de cabezal/tóner, accesorios y
     observaciones.
   - **Otras categorías**: datos generales + especificaciones/observaciones.
4. **Ventas adicionales / upgrades**: memoria, accesorios o insumos aceptados
   en recepción; se registran como ítem de venta **aprobado** y suman al total.
5. **N° de servicio** sugerido automáticamente y técnico opcional.

## Cotización y mano de obra

Cada ítem (Preventivo, Reparación o Venta) guarda:

- **Precio total al cliente (Bs.)**.
- **Mano de obra** como **monto en Bs.** o **porcentaje (%)**, o sin desglose.
- Cálculo automático de **mano de obra en Bs.**, **insumo/repuesto** y
  porcentaje equivalente.
- Aprobación por ítem: solo los aprobados suman al total de la orden.
- Edición del desglose de cada ítem y carga desde el tarifario.

La cotización muestra los totales de **mano de obra**, **insumos**,
**pendientes** y **ventas adicionales**, y el mensaje de WhatsApp incluye el
desglose.

## Edición trazable

- Se pueden editar datos de recepción, equipo, diagnóstico, ítems y fechas en
  cualquier momento.
- Cada edición guarda `actualizadoEn`, `actualizadoPor` y un evento **EDICIÓN**
  en el historial con el detalle de los campos modificados.
- Las órdenes editadas en las últimas **24 h** muestran el badge
  **`Editado recientemente`** en el tablero, la ficha del cliente y la cabecera
  de la orden.
- Los cambios de estado no cuentan como edición: se registran en
  `historialEstados` y en el historial de eventos.

## Eliminación protegida

En la pestaña **Resumen y Edición** de una orden existe una **Zona de peligro**
con la acción `Eliminar registro`. Para confirmar no basta con un clic: el
diálogo exige escribir **ELIMINAR** (sin distinguir mayúsculas) y muestra un
resumen del cliente, equipo, estado y total. `Esc`, el fondo o `Cancelar` solo
cierran el diálogo; la eliminación es permanente y no se puede deshacer.

> En la demo local cualquier usuario del selector puede solicitar la eliminación.
> En la migración a Supabase, la política RLS de `ordenes_servicio` restringe el
> `delete` al rol **Encargado**.

## Detalle de la orden

Cabecera fija con N° de servicio, cliente, estado, tiempo transcurrido, badge de
edición, WhatsApp y Editar. El contenido se organiza en pestañas:

1. **Resumen y Edición**: boleta, cliente, equipo, especificaciones y estado
   financiero.
2. **Diagnóstico**: técnicos, diagnóstico y módulos internos (solo
   técnicos/encargados).
3. **Cotización**: cotizador completo con precio total, mano de obra, insumos,
   ventas adicionales y aprobación por ítem.
4. **Flujo y Tiempos**: avance/corrección de estado, métricas de permanencia,
   entrega estimada e historial completo.
5. **Control QA**: checklist de 5 puntos, bloqueo de “listo” y aviso WhatsApp.

## Tablero

- Orden por defecto: **actividad reciente**. Primero aparecen las órdenes
  editadas en las últimas 24 h y luego las de registro/recepción más reciente.
- Los registros **sin nombre de cliente o sin N° de servicio** quedan siempre al
  final, incluso si son recientes.
- Selector para ordenar por más antiguo, última edición, entrega estimada o
  mayor total.
- Filtros por sucursal, técnico, tipo de equipo (incluye personalizados) y
  rango de fechas.
- KPIs de estados, retrasos, ingresos, cobrado, saldo y ediciones recientes.

## Clientes y equipos

- Entidad `Cliente` propia: `id`, `nombre`, `celular`, notas, `creadoEn` y
  `actualizadoEn`.
- Los clientes históricos sin ficha se muestran como **derivados** y se pueden
  registrar desde su ficha o al vincularlos en una recepción.
- La ficha permite editar nombre, celular y notas, y muestra equipos, historial,
  montos, saldo y órdenes editadas recientemente.
- Los tipos de equipo personalizados se guardan en `compmaster_equipos_v1` y la
  orden conserva además la etiqueta y categoría usadas al registrarse.

## Roles y usuarios

Selector rápido de usuario/rol en la barra superior (demo persistida en
`localStorage`):

| Módulo | Recepción | Técnico | Encargado |
|---|---|---|---|
| Órdenes, clientes, tarifario (consulta) | Sí | Sí | Sí |
| Solución / sugerencias / `/taller` | No | Sí | Sí |
| Importar Excel, altas de tarifario/técnicos | No | No | Sí |

En producción el usuario y rol vendrán de Supabase Auth. Las acciones ya envían
`usuarioId` a los repositorios para firmar el historial.

## Persistencia local

```text
compmaster_ordenes_v1
compmaster_clientes_v1
compmaster_equipos_v1
compmaster_tecnicos_v1
compmaster_tarifario_v1
compmaster_pedidos_v1
compmaster_importaciones_v1
compmaster_rol_v1
compmaster_usuario_v1
compmaster_meta_v1
```

`core/repositories/almacen.ts` centraliza las claves, el versionado del esquema
(v3) y el respaldo/restauración.

## Importación Excel

1. Cambiar el modo a **Encargado**.
2. **Reportes → Importar Excel** (`/importar`).
3. Descargar el **Respaldo JSON** (recomendado antes de una importación grande).
4. Seleccionar el archivo `.xlsx`.
5. Revisar la simulación: órdenes nuevas, duplicadas, revisiones, clientes,
   técnicos, tarifas y pedidos.
6. Confirmar.

Reglas:

- Idempotencia por `archivo + hoja + fila + id original`.
- No se fusionan órdenes por N° de servicio: los repetidos se conservan y marcan.
- No se inventan fechas, cobros ni historial.
- Los clientes se registran en el maestro al confirmar.
- Los tipos de equipo del Excel se normalizan a los base (`LAPTOP`, `PC`,
  `IMPRESORA`, `OTRO`).
- Cada registro conserva `origen` (archivo, hoja, fila, lote).

## Exportación Excel

Genera `Reporte_COMPMASTER_<fecha>.xlsx` con las hojas:

- **Órdenes**: incluye tipo/categoría de equipo, especificaciones, desglose de
  mano de obra e insumos, ventas adicionales, edición reciente, actualizado
  por y eventos.
- **Resumen**: por estado con totales y mano de obra.
- **Clientes**: fichas registradas y derivadas, notas y visitas.
- **Técnicos**, **Pedidos**, **Tarifario**.
- **Tipos de equipo**.
- **Historial**: todos los eventos auditables.

## Supabase / PostgreSQL

- Esquema completo: [`docs/ESQUEMA-SUPABASE.sql`](docs/ESQUEMA-SUPABASE.sql).
- Guía de migración y checklist de paridad:
  [`docs/MIGRACION-SUPABASE.md`](docs/MIGRACION-SUPABASE.md).
- Incluye tablas `usuarios`, `clientes`, `ordenes_servicio`, `orden_items`,
  `orden_historial_estados`, `orden_eventos`, `orden_seguimientos`,
  `orden_soluciones`, `orden_sugerencias`, `tipos_equipo`, `tecnicos`,
  `tarifario` y `pedidos_componentes`, con RLS y vista de totales.

## Datos históricos integrados

El informe con el detalle de los Excel entregados está en
[`docs/INFORME-INTEGRACION.md`](docs/INFORME-INTEGRACION.md). La refactorización
de navegación, clientes, equipos dinámicos, mano de obra y edición trazable se
resume en [`docs/REFACTOR-2026-11.md`](docs/REFACTOR-2026-11.md).

## Limitaciones conocidas

- Persistencia por navegador (`localStorage`), sin multiusuario real todavía.
- La sesión de usuario/rol es de demostración.
- El Excel histórico no registra pagos: `totalCobrado` queda en 0 y el saldo se
  calcula como `total - anticipo - cobrado`.
- Las fechas de cambio de estado no existen en la fuente histórica.
- Los N° de servicio repetidos se conservan y marcan; no se fusionan.
