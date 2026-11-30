# Migración de COMPMASTER a Supabase / PostgreSQL

La refactorización dejó la UI desacoplada de `localStorage`: todas las pantallas
consumen interfaces de `core/repositories`. Migrar consiste en implementar esas
interfaces con Supabase y cambiar los singletons exportados. No se reescriben
páginas ni componentes.

## 1. Contrato actual

| Interfaz | Implementación local | Tablas destino |
|---|---|---|
| `OrdenRepository` | `local-orden.repository.ts` | `ordenes_servicio`, `orden_items`, `orden_eventos`, `orden_historial_estados`, `orden_seguimientos`, `orden_soluciones`, `orden_sugerencias` |
| `ClienteRepository` | `local-cliente.repository.ts` | `clientes` |
| `EquipoRepository` | `local-equipo.repository.ts` | `tipos_equipo` |
| `TecnicoRepository` (clase local) | `local-tecnico.repository.ts` | `tecnicos` |
| `TarifaRepository` (clase local) | `local-tarifa.repository.ts` | `tarifario` |
| `PedidoRepository` (clase local) | `local-pedido.repository.ts` | `pedidos_componentes` |
| `ImportacionRepository` (clase local) | `local-importacion.repository.ts` | `importaciones` (agregar tabla si se desea) |

El esquema completo con enums, índices, triggers y políticas RLS está en
[`ESQUEMA-SUPABASE.sql`](./ESQUEMA-SUPABASE.sql).

## 2. Reglas de negocio que la base debe respetar

1. **Clientes sin duplicados**: la búsqueda prioriza `celular_normalizado`
   (`591XXXXXXXX`). `id` es texto (`cli-...`) para conservar historial; se puede
   migrar a `uuid` con una tabla de equivalencias si se prefiere.
2. **Snapshot de la boleta**: `ordenes_servicio` conserva nombre y celular del
   cliente además de `cliente_id`. Si la ficha cambia, la boleta histórica no.
3. **Mano de obra por ítem**: `precio_bs` es el total que paga el cliente;
   `mano_obra_modo` (`MONTO` o `PORCENTAJE`) y `mano_obra_valor` son la entrada;
   `mano_obra_bs` e `insumo_bs` son el desglose calculado. El total de la orden
   es la suma de ítems aprobados.
4. **Ventas adicionales**: `orden_items.venta_adicional = true`. Se registran
   aprobadas cuando el cliente acepta el upgrade en recepción, y también pueden
   agregarse después desde el cotizador.
5. **Edición trazable**: `ordenes_servicio.actualizado_en` solo cambia cuando se
   editan datos (recepción, equipo, diagnóstico, cotización, QA). Cada edición
   inserta una fila en `orden_eventos` con `tipo = 'EDICION'`. Los cambios de
   estado insertan en `orden_historial_estados` y en `orden_eventos`
   (`tipo = 'ESTADO'`), pero no marcan la orden como "editada".
6. **Estados**: usar la máquina de `core/domain/estados.ts`. La UI permite
   corregir un estado manualmente; ambas operaciones dejan rastro.
7. **N° de servicio repetidos**: son válidos históricamente. No crear una
   restricción única; la importación ya detecta duplicados por archivo/hoja/fila.

## 3. Pasos sugeridos

### 3.1 Entorno y cliente

```bash
npm install @supabase/supabase-js
```

```ts
// core/repositories/supabase/client.ts
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
```

Variables en `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### 3.2 Repositorios

Crear, por ejemplo, `SupabaseOrdenRepository implements OrdenRepository`:

- `getAll` → `select` de `ordenes_servicio` con `orden_items` y `orden_eventos`,
  ordenado por `fecha_recepcion desc`.
- `create` → `insert` de la orden + ítems + evento `CREACION` en una transacción
  (RPC o `supabase.rpc("crear_orden")`).
- `update` → `update` de columnas permitidas + `insert` de `orden_eventos`.
- `actualizarItems` → reemplazo transaccional de `orden_items` y recálculo de
  `total_bs`.
- `cambiarEstado` → `insert` en historial + evento y `update` de `estado_actual`.

Para los catálogos, implementar `ClienteRepository` y `EquipoRepository` con
`select/insert/update`. Mantener los mismos nombres de métodos evita tocar la UI.

Finalmente, cambiar los singletons:

```ts
// core/repositories/local-orden.repository.ts
export const ordenRepository: OrdenRepository = new SupabaseOrdenRepository();
```

Mejor aún: crear `core/repositories/index.ts` que elija la implementación según
`NEXT_PUBLIC_DATA_SOURCE` (`local` | `supabase`) y actualizar los imports de la UI
de forma gradual.

### 3.3 Autenticación y roles

- `usuarios.id` referencia `auth.users(id)`; el rol vive en `usuarios.rol`.
- `useUsuario()` y `useRol()` de `modules/taller/hooks/use-rol.ts` se reemplazan
  por la sesión de Supabase, manteniendo la misma firma.
- Las acciones ya envían `usuarioId` a los repositorios: mapear ese valor a
  `auth.uid()` en la implementación Supabase.
- RLS del esquema: recepción, técnico y encargado pueden operar órdenes y
  clientes; solución y sugerencias internas quedan restringidas a técnico y
  encargado; el encargado administra catálogos y borrados.

### 3.4 Migración de datos locales

La app ya genera un respaldo JSON completo desde **Reportes → Importar Excel →
Respaldo JSON** (`crearRespaldoCompleto`). Un script de migración puede:

1. Leer `compmaster_clientes_v1` e insertar en `clientes`.
2. Leer `compmaster_equipos_v1` e insertar en `tipos_equipo` (los base ya existen).
3. Leer `compmaster_ordenes_v1`; insertar la orden, sus ítems, eventos,
   historial, notas, solución y sugerencias. Convertir ids de usuario demo a
   usuarios reales o dejar `usuario_id = null`.
4. Importar técnicos, tarifario y pedidos.
5. Verificar conteos y totales contra el reporte Excel.

Los timestamps ya son ISO; `timestamptz` los acepta directamente.

## 4. Consideraciones de concurrencia

- Para evitar pisar ediciones de dos usuarios, usar `updated_at` como control
  optimista: `update ... where id = ? and actualizado_en = ?`.
- En recepción, la creación del cliente y de la orden debe ser una transacción
  (RPC) para no dejar clientes huérfanos.
- El tablero puede suscribirse a Realtime a `ordenes_servicio` y
  `orden_eventos`; el evento local `compmaster:ordenes` se reemplaza por el
  canal de Supabase.

## 5. Checklist de paridad

- [ ] Alta de recepción con cliente nuevo o vinculado.
- [ ] Edición de datos con evento `EDICION` y `actualizado_en`.
- [ ] Cotización con mano de obra en monto y porcentaje.
- [ ] Venta adicional reflejada en el total.
- [ ] Cambio y corrección de estados con historial.
- [ ] QA 5/5 y paso a `LISTO_PARA_ENTREGAR`.
- [ ] Filtros/orden del tablero y búsqueda global.
- [ ] Exportación Excel con desglose de mano de obra e historial.
- [ ] Importación Excel e idempotencia.
- [ ] RLS: recepción no ve solución/sugerencias.
