# Informe de integración — COMPMASTER

> **Nota de evolución (29/11/2026):** este informe documenta la integración
> histórica de los Excel y el estado anterior. La refactorización posterior
> incorporó maestro de clientes, tipos de equipo dinámicos, mano de obra por
> ítem, edición trazable, sidebar y pestañas; ver
> [`REFACTOR-2026-11.md`](./REFACTOR-2026-11.md) y
> [`ESQUEMA-SUPABASE.sql`](./ESQUEMA-SUPABASE.sql).

Fecha: 28/11/2026
Proyecto: `frontend-recepcion` (Next.js 16, TypeScript, localStorage).

## 1. Resumen ejecutivo

Se conservó la aplicación existente y se la evolucionó a un sistema integral de taller. Se
agregaron los módulos de clientes, técnicos, tarifario, pedidos de componentes e importación de
Excel, se amplió el modelo de órdenes, el dashboard, los roles y la exportación.

Los dos archivos entregados fueron analizados y se implementó un importador con simulación previa,
trazabilidad e idempotencia. En pruebas automatizadas (Node + repositorios reales sobre un
`localStorage` simulado) se importaron:

- **1.366 órdenes** del archivo histórico.
- **8 órdenes** del reporte del sistema.
- **1.374 órdenes totales**, **1.132 clientes derivados**, **32 técnicos**, **187 ítems de
  tarifario** y **55 pedidos de componentes**.

Nada se importa automáticamente en el navegador del usuario: la carga se ejecuta desde
**Importar** y requiere confirmación.

## 2. Auditoría del proyecto previo

### Funcionalidades que ya existían y se conservaron

- Recepción rápida y boleta digital.
- Flujo de estados y corrección manual.
- Diagnóstico, cotizador y aprobación por ítem.
- QA de 5 puntos y aviso por WhatsApp.
- Bitácora, notas y módulo interno de solución/sugerencias.
- Roles de demostración y área técnica.
- Exportación Excel y respaldo local.

### Funcionalidades incompletas o ampliadas

- El modelo de orden no contemplaba marca/modelo/serie, accesorios, ubicación, técnicos múltiples,
  costos, anticipos, garantía ni procedencia de importación.
- No existían módulos de clientes, técnicos, tarifario ni pedidos.
- El dashboard solo tenía 4 KPIs y no filtraba.
- La exportación solo generaba órdenes y resumen.
- El cotizador no consultaba el tarifario.

## 3. Estructura de los Excel

### 3.1 `RECEPCION CAMACHO COMPMASTER11-09.xlsx`

| Hoja | Filas con datos | Uso |
|---|---:|---|
| Dashboard | 49 | Resumen; **no** son órdenes |
| 🛒 Pedidos Componentes | 58 útiles | Pedidos |
| registro mayo a septiembre | 1.026 | Órdenes históricas |
| registro desde octubre adelante | 502 | Órdenes históricas |
| 💰 Tarifario | 207 filas | Catálogo en dos tablas laterales |
| Técnicos | 9 con nombre | Maestro de técnicos |
| Rendimiento Técnicos | 10 | Indicadores calculados |
| Reg. Clientes | 498 | Vista generada por ticket (duplicada) |

Encabezados reales (mayo-septiembre): `N° Ticket`, `Fecha Ingreso`, `Sucursal`, `Estado`, `nombre`,
`Teléfono`, `Tipo Equipo`, `Marca / Modelo`, `Descripción Problema`, `Nivel Dificultad`,
`Fecha Entrega`, `Hora Est. Entrega`, `Técnico 1/2/3`, `Costo servicio`, `costo producto`,
`fecha de adelanto`, `Adelanto`, `Costo Final`, `GARANTIA REALIZADA`, `DIACNOSTICO TECNICO`,
`Diagnóstico / Observaciones`, `OFICIO DE CLIENTE`, `Acción con el Cliente`, `Fecha Llamada`,
`Respuesta del Cliente`, `Fecha Entrega Real`, `Hora Recepción`, `Hora Real de entrega`,
`Garantía (meses)`.

La hoja de octubre añade `Accesorios` (cable/cargador/otros), `ESTANTE`, `FILA` y cambia el orden
del ticket (columna 1 en lugar de 2). El importador detecta encabezados por nombre, no por posición.

### 3.2 `Reporte_COMPMASTER_2026-11-27.xlsx`

Hojas `Órdenes` (8 registros) y `Resumen` (totales por estado). Columnas: N° Servicio, Sucursal,
Cliente, Celular, Equipo, Detalle, Problema, Diagnóstico, Técnico, Estado, Fechas, Ítems, Total, QA,
Notas. Se importa como órdenes con ítems y checklist cuando el reporte lo indica.

## 4. Calidad de datos encontrada

- **Numeración repetida**: el archivo tiene 1.374 órdenes pero solo **878 números de servicio
  distintos**. Las hojas reinician la numeración (`TKT-001` existe en mayo y en octubre, con
  clientes distintos). También hay 40 números repetidos dentro de la hoja mayo-septiembre.
  **Decisión:** conservar todos, no fusionar, marcar para revisión.
- **Filas sin ticket**: 167 filas en mayo-septiembre; solo 5 contienen datos de una orden real. Las
  demás son filas vacías con formato/fórmulas. Se importaron las 5 con número provisional
  `S/T-<fila>` y revisión.
- **Filas vacías de estado**: 161 en mayo-septiembre y 51 en octubre. Se importan como `RECIBIDO`
  con el estado original vacío y marca de revisión; no se inventa un estado.
- **Estados no estándar**: `URGENTE`, `OJO`, `COMPRADO`, `REVISION`, `LISTO`, `DIAGNOSTICO`,
  `buscar`, `di`, `Pendiente`. Se normalizan a equivalentes razonables y se marcan para revisión.
- **Fechas**: hay celdas seriales de Excel, textos `dd/mm/yyyy` y errores como `26/25/2026`. Las
  fechas válidas se convierten a ISO con zona de Bolivia (`-04:00`). Se detectan y marcan fechas
  futuras respecto a la importación. Una celda vacía no se interpreta como cero.
- **Fórmulas rotas**: columnas calculadas muestran `#REF!` (días en taller, alertas). Se ignoran;
  los totales se calculan desde los campos de costo.
- **Teléfonos**: 111 órdenes con celular inválido o vacío. Se conserva el valor original y se marca.
- **Clientes**: `Reg. Clientes` es una vista por ticket, no un maestro; se descartó como fuente y los
  clientes se derivan de las órdenes por celular normalizado + nombre. No se fusionan teléfonos
  distintos aunque el nombre sea parecido.
- **Técnicos**: la hoja tiene 9 nombres; en las órdenes aparecen 32 variantes/nombres. Se normalizan
  sin mayúsculas/acentos y los desconocidos se crean marcados para revisión.
- **Tarifario**: tabla con dos bloques laterales, filas de sección (`EPSON — Servicios`,
  `REPUESTOS LAPTOP…`) y precios con rango (`150-450`). Se separaron 187 ítems con categoría,
  subcategoría y precios mínimo/máximo/referencial/cobrado.
- **Pedidos**: 58 filas útiles y 55 con componente; el resto son filas vacías o de formato.

## 5. Modelo de datos ampliado

`OrdenServicio` ahora incluye:

- Identidad: `clienteId`, `origen` (archivo/hoja/fila/id original/lote), `requiereRevision`,
  `motivosRevision`.
- Equipo: `marca`, `modelo`, `numeroSerie`, `accesorios`, `ubicacion`, `nivelDificultad`.
- Personal: `tecnicos: string[]` (compatible con `tecnicoAsignado`).
- Estado: `estadoActual` + `estadoOriginal` (además del historial).
- Dinero: `totalBs`, `costoServicio`, `costoProducto`, `anticipo`, `totalCobrado`; saldo calculado
  como `totalBs - anticipo - totalCobrado`.
- Garantía: `garantiaMeses`, `garantiaRealizada`.
- Módulos internos: `solucionProblema`, `sugerencias`.

Nuevos dominios: `Cliente` (derivado), `Tecnico`, `TarifaItem`, `PedidoComponente`, `ImportMetadata`,
`ImportBatch`.

Nuevos estados: `ESPERANDO_REPUESTO`, `SIN_SOLUCION`, `CANCELADO`, `DADO_DE_BAJA`.

## 6. Reglas de importación aplicadas

1. Detección de hojas y encabezados por nombre; no por posición fija.
2. Conversión de fechas de Excel y de textos, con zona `-04:00`.
3. Idempotencia por `archivo|hoja|fila|id original`; reimportar el mismo archivo omite todo.
4. **No** se fusiona por N° de servicio; los repetidos se conservan y marcan.
5. **No** se inventan transiciones ni fechas de cambio: el historial solo registra recepción y, si
   existe, entrega real.
6. **No** se inventan cobros: `totalCobrado = 0`; el anticipo se conserva.
7. Los montos finales salen de `Costo Final`; si falta, de `Costo servicio + costo producto`.
8. El checklist QA de las órdenes históricas queda vacío; en el reporte se marca completo si el
   archivo dice “Sí”.
9. Los clientes se derivan; los técnicos se aseguran en el maestro.
10. Cada registro conserva su procedencia y lote para auditoría.

## 7. Módulos nuevos

- `/clientes` y `/clientes/[id]`: historial, equipos, montos y saldo.
- `/tecnicos`: maestro, especialidades y rendimiento.
- `/tarifario`: catálogo consultable y administrable; integrado al cotizador.
- `/pedidos`: seguimiento de componentes con estados.
- `/importar`: simulación, secciones seleccionables, advertencias, historial y respaldo/restauración.
- Dashboard con filtros por sucursal, técnico y fechas; KPIs de estados, retrasos, ingresos, cobrado
  y saldo; gráficos de barras por estado, sucursal, tipo de equipo y carga por técnico.
- Exportación completa: Órdenes, Resumen, Clientes, Técnicos, Pedidos y Tarifario.

## 8. Resultado de la importación de prueba

| Concepto | Cantidad |
|---|---:|
| Órdenes históricas (archivo 1) | 1.366 |
| Órdenes del reporte (archivo 2) | 8 |
| **Total de órdenes** | **1.374** |
| Clientes derivados | 1.132 |
| Técnicos en el maestro | 32 |
| Ítems de tarifario | 187 |
| Pedidos de componentes | 55 |
| Órdenes marcadas para revisión | ~986 |
| Números de servicio distintos | 878 |
| Órdenes sin celular válido | 111 |
| Rango de fechas | 10/08/2025 – 12/12/2026 (incluye fechas futuras marcadas) |
| Total aprobado acumulado | Bs. 489.818,50 |

La diferencia entre 1.374 órdenes y 878 números distintos se explica por la numeración repetida
entre hojas y archivos; no se eliminó ningún registro.

## 9. Pruebas ejecutadas

- `tsc --noEmit`: sin errores.
- `eslint app components core modules`: sin errores.
- `next build`: compila y prerenderiza 13 rutas (incluye `/clientes/[id]` y `/ordenes/[id]` como PPR).
- Prueba Node con repositorios reales y `localStorage` simulado:
  - Importación del archivo histórico: 1.366 órdenes.
  - Reimportación del mismo archivo: 0 nuevas, 1.366 omitidas (idempotencia).
  - Importación del reporte: 8 nuevas, sin colisión por numeración distinta.
  - Normalización de una orden antigua sin campos nuevos: valores por defecto correctos.
  - `totalCobrado` no se infiere: 0 en todas las órdenes importadas.
  - Tamaño aproximado de datos: ~2,4 MB en `localStorage`.

No se ejecutó la importación desde un navegador real: la validación fue sobre parser y repositorios
reales en Node. El flujo visual requiere abrir `/importar`, elegir el archivo y confirmar.

## 10. Procedimiento de uso

1. `npm run dev`.
2. Modo **Encargado** en la barra superior.
3. **Importar** → descargar respaldo JSON → seleccionar Excel → revisar simulación → confirmar.
4. Verificar en **Clientes**, **Técnicos**, **Tarifario**, **Pedidos** y **Tablero**.
5. Para reimportar un archivo, hacerlo sin miedo: las filas ya importadas se omiten.
6. Antes de una importación nueva, descargar respaldo; para restaurar, usar “Restaurar” en
   `/importar`.

## 11. Limitaciones y pendientes

- `localStorage` es por navegador; no hay sincronización multiusuario. La arquitectura ya está
  preparada para Supabase/PostgreSQL.
- El rol es de demostración (selector local), no autenticación real.
- Las fechas de transición de estados históricos no existen en el Excel; solo recepción/entrega.
- `totalCobrado` histórico queda en 0 porque no hay dato de pagos; el saldo es estimado.
- Los números de servicio repetidos se conservan y marcan; se recomienda una revisión manual para
  renumerar o asociar correctamente.
- `Reg. Clientes` no se usó como maestro por ser una vista duplicada por ticket.
- Los registros marcados “requiere revisión” (~986) deben depurarse manualmente; no se corrigieron
  automáticamente para no inventar información.
