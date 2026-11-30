-- ============================================================================
-- COMPMASTER · Esquema Supabase/PostgreSQL (upgrade desde localStorage)
-- ============================================================================
-- Este archivo es la referencia de migración. La app actual sigue usando
-- localStorage a través de los repositorios de `core/repositories`; para
-- conectar Supabase se implementan las mismas interfaces con PostgREST.
--
-- Mapeo rápido localStorage -> tabla:
--   compmaster_clientes_v1       -> clientes
--   compmaster_equipos_v1        -> tipos_equipo
--   compmaster_ordenes_v1        -> ordenes_servicio + orden_items + orden_eventos
--                                  + orden_historial_estados + orden_seguimientos
--                                  + orden_soluciones + orden_sugerencias
--   compmaster_tecnicos_v1       -> tecnicos
--   compmaster_tarifario_v1      -> tarifario
--   compmaster_pedidos_v1        -> pedidos_componentes
--   compmaster_rol_v1/usuario_v1 -> usuarios (auth.uid())
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tipos enumerados
-- ---------------------------------------------------------------------------
do $$ begin
  create type rol_usuario as enum ('RECEPCION', 'TECNICO', 'ENCARGADO');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_orden as enum (
    'RECIBIDO', 'EN_DIAGNOSTICO', 'ESPERANDO_APROBACION', 'EN_REPARACION',
    'ESPERANDO_REPUESTO', 'EN_QA', 'LISTO_PARA_ENTREGAR', 'ENTREGADO',
    'SIN_SOLUCION', 'CANCELADO', 'DADO_DE_BAJA'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_item_servicio as enum ('PREVENTIVO', 'REPARACION', 'VENTA');
exception when duplicate_object then null; end $$;

do $$ begin
  create type categoria_equipo as enum ('COMPUTO', 'IMPRESORA', 'GENERAL');
exception when duplicate_object then null; end $$;

do $$ begin
  create type modo_mano_obra as enum ('SIN_DESGLOSE', 'MONTO', 'PORCENTAJE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_evento_orden as enum (
    'CREACION', 'ESTADO', 'EDICION', 'COTIZACION', 'QA', 'NOTA', 'SOLUCION', 'SUGERENCIA'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_sugerencia as enum ('SUGERENCIA', 'OBSERVACION');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_pedido as enum (
    'PENDIENTE', 'COTIZADO', 'PEDIDO', 'EN_TRANSITO', 'RECIBIDO',
    'ENTREGADO_AL_CLIENTE', 'CANCELADO'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Usuarios del personal (extiende auth.users)
-- ---------------------------------------------------------------------------
create table if not exists usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol rol_usuario not null default 'RECEPCION',
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Maestro de clientes
-- ---------------------------------------------------------------------------
-- `id` se mantiene como texto para conservar los ids históricos `cli-...`
-- generados por la app y poder migrar sin reescribir órdenes.
create table if not exists clientes (
  id text primary key,
  nombre text not null,
  celular text not null default '',
  celular_normalizado text not null default '',
  notas text not null default '',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index if not exists idx_clientes_celular on clientes (celular_normalizado);
create index if not exists idx_clientes_nombre on clientes (nombre);

-- ---------------------------------------------------------------------------
-- Catálogo de tipos de equipo
-- ---------------------------------------------------------------------------
create table if not exists tipos_equipo (
  id text primary key,
  etiqueta text not null,
  categoria categoria_equipo not null default 'GENERAL',
  es_base boolean not null default false,
  creado_en timestamptz not null default now(),
  unique (etiqueta)
);

insert into tipos_equipo (id, etiqueta, categoria, es_base) values
  ('LAPTOP', 'Laptop', 'COMPUTO', true),
  ('PC', 'PC de escritorio', 'COMPUTO', true),
  ('IMPRESORA', 'Impresora', 'IMPRESORA', true),
  ('OTRO', 'Otro equipo', 'GENERAL', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Técnicos del taller
-- ---------------------------------------------------------------------------
create table if not exists tecnicos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  nivel text not null default '',
  especialidad text not null default '',
  sucursal text not null default '',
  telefono text not null default '',
  estado text not null default 'Activo',
  creado_desde_ordenes boolean not null default false,
  requiere_revision boolean not null default false,
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Órdenes de servicio
-- ---------------------------------------------------------------------------
create table if not exists ordenes_servicio (
  id uuid primary key default gen_random_uuid(),
  numero_servicio text not null,
  sucursal text not null default 'CENTRAL',
  fecha_recepcion timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz,
  actualizado_por uuid references usuarios (id),
  fecha_diagnostico timestamptz,
  fecha_entrega_estimada timestamptz,
  fecha_entrega_real timestamptz,

  -- Cliente: se conserva el snapshot de la boleta además de la FK.
  cliente_id text not null references clientes (id) on delete restrict,
  cliente_nombre text not null,
  cliente_celular text not null default '',
  cliente_celular_original text not null default '',
  cliente_celular_normalizado text not null default '',

  -- Equipo y especificaciones dinámicas.
  equipo_tipo text not null default 'OTRO',
  equipo_tipo_etiqueta text not null default 'Otro equipo',
  equipo_categoria categoria_equipo not null default 'GENERAL',
  equipo_detalle text not null default '',
  marca text not null default '',
  modelo text not null default '',
  numero_serie text not null default '',
  accesorios text not null default '',
  ubicacion text not null default '',
  ram text not null default '',
  procesador text not null default '',
  almacenamiento text not null default '',
  tipo_impresora text not null default '',
  estado_consumible text not null default '',
  observaciones_equipo text not null default '',

  reporte_problema text not null default '',
  diagnostico_observaciones text not null default '',
  nivel_dificultad text not null default '',
  tecnico_asignado text not null default '',
  tecnicos text[] not null default '{}',

  estado_actual estado_orden not null default 'RECIBIDO',
  estado_original text not null default 'RECIBIDO',

  -- Totales: se recalculan desde orden_items; se conserva el total para
  -- registros históricos sin ítems detallados.
  total_bs numeric(12, 2) not null default 0 check (total_bs >= 0),
  costo_servicio numeric(12, 2) not null default 0,
  costo_producto numeric(12, 2) not null default 0,
  anticipo numeric(12, 2) not null default 0,
  total_cobrado numeric(12, 2) not null default 0,

  garantia_meses integer,
  garantia_realizada boolean not null default false,

  -- Checklist QA (columnas para poder filtrar y auditar).
  qa_problema_resuelto boolean not null default false,
  qa_drivers_ok boolean not null default false,
  qa_windows_office boolean not null default false,
  qa_sonido_ok boolean not null default false,
  qa_wifi_ok boolean not null default false,
  qa_observaciones text not null default '',

  origen jsonb,
  requiere_revision boolean not null default false,
  motivos_revision text[] not null default '{}'
);

-- Los N° de servicio se repiten entre hojas y archivos históricos: no se
-- impone una restricción única; la deduplicación se decide por lote/origen.

create index if not exists idx_ordenes_cliente on ordenes_servicio (cliente_id);
create index if not exists idx_ordenes_estado on ordenes_servicio (estado_actual);
create index if not exists idx_ordenes_recepcion on ordenes_servicio (fecha_recepcion desc);
create index if not exists idx_ordenes_actualizado on ordenes_servicio (actualizado_en desc nulls last);
create index if not exists idx_ordenes_telefono on ordenes_servicio (cliente_celular_normalizado);

-- ---------------------------------------------------------------------------
-- Ítems de cotización (servicios, reparaciones y ventas adicionales)
-- ---------------------------------------------------------------------------
create table if not exists orden_items (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references ordenes_servicio (id) on delete cascade,
  tipo tipo_item_servicio not null default 'REPARACION',
  descripcion text not null,
  precio_bs numeric(12, 2) not null default 0 check (precio_bs >= 0),
  mano_obra_modo modo_mano_obra not null default 'SIN_DESGLOSE',
  mano_obra_valor numeric(12, 2) not null default 0 check (mano_obra_valor >= 0),
  mano_obra_bs numeric(12, 2) not null default 0 check (mano_obra_bs >= 0),
  insumo_bs numeric(12, 2) generated always as (precio_bs - mano_obra_bs) stored,
  aprobado boolean not null default false,
  venta_adicional boolean not null default false,
  creado_en timestamptz not null default now(),
  constraint mano_obra_no_supera_precio check (mano_obra_bs <= precio_bs),
  constraint porcentaje_maximo check (mano_obra_modo <> 'PORCENTAJE' or mano_obra_valor <= 100)
);

create index if not exists idx_items_orden on orden_items (orden_id);

-- ---------------------------------------------------------------------------
-- Historial de estados (máquina de estados)
-- ---------------------------------------------------------------------------
create table if not exists orden_historial_estados (
  id bigserial primary key,
  orden_id uuid not null references ordenes_servicio (id) on delete cascade,
  estado estado_orden not null,
  fecha timestamptz not null default now(),
  usuario_id uuid references usuarios (id),
  nota text
);

create index if not exists idx_historial_orden_fecha on orden_historial_estados (orden_id, fecha);

-- ---------------------------------------------------------------------------
-- Eventos auditables (creación, ediciones, cotización, QA, notas...)
-- ---------------------------------------------------------------------------
create table if not exists orden_eventos (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references ordenes_servicio (id) on delete cascade,
  tipo tipo_evento_orden not null,
  fecha timestamptz not null default now(),
  usuario_id uuid references usuarios (id),
  descripcion text not null,
  detalle text,
  estado estado_orden,
  creado_en timestamptz not null default now()
);

create index if not exists idx_eventos_orden_fecha on orden_eventos (orden_id, fecha desc);
create index if not exists idx_eventos_tipo on orden_eventos (tipo);

-- ---------------------------------------------------------------------------
-- Seguimiento y notas
-- ---------------------------------------------------------------------------
create table if not exists orden_seguimientos (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references ordenes_servicio (id) on delete cascade,
  fecha timestamptz not null default now(),
  texto text not null,
  usuario_id uuid references usuarios (id)
);

create index if not exists idx_seguimientos_orden on orden_seguimientos (orden_id, fecha);

-- ---------------------------------------------------------------------------
-- Módulos internos del taller
-- ---------------------------------------------------------------------------
create table if not exists orden_soluciones (
  orden_id uuid primary key references ordenes_servicio (id) on delete cascade,
  causa_raiz text not null default '',
  trabajo_realizado text not null default '',
  repuestos_usados text not null default '',
  actualizado_en timestamptz not null default now(),
  actualizado_por uuid references usuarios (id)
);

create table if not exists orden_sugerencias (
  id uuid primary key default gen_random_uuid(),
  orden_id uuid not null references ordenes_servicio (id) on delete cascade,
  tipo tipo_sugerencia not null default 'OBSERVACION',
  texto text not null,
  autor_id uuid references usuarios (id),
  fecha timestamptz not null default now(),
  atendida boolean not null default false
);

create index if not exists idx_sugerencias_orden on orden_sugerencias (orden_id, atendida);

-- ---------------------------------------------------------------------------
-- Catálogos comerciales y repuestos
-- ---------------------------------------------------------------------------
create table if not exists tarifario (
  id uuid primary key default gen_random_uuid(),
  categoria text not null,
  subcategoria text not null default '',
  nombre text not null,
  precio_min numeric(12, 2),
  precio_max numeric(12, 2),
  precio_referencial numeric(12, 2),
  precio_cobrado numeric(12, 2),
  notas text not null default '',
  activo boolean not null default true,
  origen jsonb,
  creado_en timestamptz not null default now()
);

create table if not exists pedidos_componentes (
  id uuid primary key default gen_random_uuid(),
  numero_pedido text not null,
  componente text not null,
  especificacion text not null default '',
  cantidad integer not null default 1 check (cantidad > 0),
  proveedor text not null default '',
  tipo_destino text not null default '',
  cliente_tecnico text not null default '',
  ticket_asociado text not null default '',
  fecha_pedido timestamptz,
  fecha_estimada_llegada timestamptz,
  fecha_llegada timestamptz,
  estado estado_pedido not null default 'PENDIENTE',
  estado_original text not null default 'Pendiente',
  costo_min numeric(12, 2),
  adelanto numeric(12, 2),
  costo_final numeric(12, 2),
  observaciones text not null default '',
  origen jsonb,
  creado_en timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Vistas de apoyo para reportes
-- ---------------------------------------------------------------------------
create or replace view v_ordenes_totales as
select
  o.id,
  o.numero_servicio,
  o.cliente_id,
  o.cliente_nombre,
  o.estado_actual,
  coalesce(sum(i.precio_bs) filter (where i.aprobado), 0) as total_aprobado,
  coalesce(sum(i.mano_obra_bs) filter (where i.aprobado), 0) as mano_obra_aprobada,
  coalesce(sum(i.insumo_bs) filter (where i.aprobado), 0) as insumos_aprobados,
  coalesce(sum(i.precio_bs) filter (where i.venta_adicional), 0) as ventas_adicionales,
  coalesce(sum(i.precio_bs) filter (where not i.aprobado), 0) as total_pendiente
from ordenes_servicio o
left join orden_items i on i.orden_id = o.id
group by o.id;

-- ---------------------------------------------------------------------------
-- Actualización automática de timestamps de catálogos
-- ---------------------------------------------------------------------------
create or replace function public.marcar_actualizado_en()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

drop trigger if exists trg_clientes_actualizado on clientes;
create trigger trg_clientes_actualizado
  before update on clientes
  for each row execute function public.marcar_actualizado_en();

-- Nota: ordenes_servicio.actualizado_en lo controla la aplicación y significa
-- "datos editados", no "cambio de estado". No se usa trigger allí.

-- ---------------------------------------------------------------------------
-- Seguridad por filas (RLS)
-- ---------------------------------------------------------------------------
create or replace function public.rol_actual()
returns rol_usuario
language sql
stable
security definer
set search_path = public
as $$
  select rol from usuarios where id = auth.uid()
$$;

alter table usuarios enable row level security;
alter table clientes enable row level security;
alter table tipos_equipo enable row level security;
alter table tecnicos enable row level security;
alter table ordenes_servicio enable row level security;
alter table orden_items enable row level security;
alter table orden_historial_estados enable row level security;
alter table orden_eventos enable row level security;
alter table orden_seguimientos enable row level security;
alter table orden_soluciones enable row level security;
alter table orden_sugerencias enable row level security;
alter table tarifario enable row level security;
alter table pedidos_componentes enable row level security;

-- Usuarios: cada uno ve su fila; el encargado ve todo.
drop policy if exists usuarios_lectura on usuarios;
create policy usuarios_lectura on usuarios for select to authenticated
  using (id = auth.uid() or public.rol_actual() = 'ENCARGADO');

-- Clientes: todo el personal autenticado puede leer y escribir; borrar, solo encargado.
drop policy if exists clientes_lectura on clientes;
create policy clientes_lectura on clientes for select to authenticated using (true);
drop policy if exists clientes_alta on clientes;
create policy clientes_alta on clientes for insert to authenticated with check (true);
drop policy if exists clientes_edicion on clientes;
create policy clientes_edicion on clientes for update to authenticated using (true) with check (true);
drop policy if exists clientes_baja on clientes;
create policy clientes_baja on clientes for delete to authenticated
  using (public.rol_actual() = 'ENCARGADO');

-- Catálogos: lectura para todos; mantenimiento solo encargado.
drop policy if exists tipos_equipo_lectura on tipos_equipo;
create policy tipos_equipo_lectura on tipos_equipo for select to authenticated using (true);
drop policy if exists tipos_equipo_admin on tipos_equipo;
create policy tipos_equipo_admin on tipos_equipo for all to authenticated
  using (public.rol_actual() = 'ENCARGADO')
  with check (public.rol_actual() = 'ENCARGADO');

drop policy if exists tarifario_lectura on tarifario;
create policy tarifario_lectura on tarifario for select to authenticated using (true);
drop policy if exists tarifario_admin on tarifario;
create policy tarifario_admin on tarifario for all to authenticated
  using (public.rol_actual() = 'ENCARGADO')
  with check (public.rol_actual() = 'ENCARGADO');

-- Órdenes: lectura y edición para todo el personal; borrado solo encargado.
drop policy if exists ordenes_lectura on ordenes_servicio;
create policy ordenes_lectura on ordenes_servicio for select to authenticated using (true);
drop policy if exists ordenes_alta on ordenes_servicio;
create policy ordenes_alta on ordenes_servicio for insert to authenticated with check (true);
drop policy if exists ordenes_edicion on ordenes_servicio;
create policy ordenes_edicion on ordenes_servicio for update to authenticated using (true) with check (true);
drop policy if exists ordenes_baja on ordenes_servicio;
create policy ordenes_baja on ordenes_servicio for delete to authenticated
  using (public.rol_actual() = 'ENCARGADO');

-- Tablas hijas de la orden: mismas reglas de lectura/escritura.
drop policy if exists items_acceso on orden_items;
create policy items_acceso on orden_items for all to authenticated using (true) with check (true);
drop policy if exists historial_acceso on orden_historial_estados;
create policy historial_acceso on orden_historial_estados for all to authenticated using (true) with check (true);
drop policy if exists eventos_acceso on orden_eventos;
create policy eventos_acceso on orden_eventos for all to authenticated using (true) with check (true);
drop policy if exists seguimientos_acceso on orden_seguimientos;
create policy seguimientos_acceso on orden_seguimientos for all to authenticated using (true) with check (true);
drop policy if exists pedidos_acceso on pedidos_componentes;
create policy pedidos_acceso on pedidos_componentes for all to authenticated using (true) with check (true);

-- Módulos internos: solo técnicos y encargados (recepción NO los ve).
drop policy if exists soluciones_internas on orden_soluciones;
create policy soluciones_internas on orden_soluciones for all to authenticated
  using (public.rol_actual() in ('TECNICO', 'ENCARGADO'))
  with check (public.rol_actual() in ('TECNICO', 'ENCARGADO'));
drop policy if exists sugerencias_internas on orden_sugerencias;
create policy sugerencias_internas on orden_sugerencias for all to authenticated
  using (public.rol_actual() in ('TECNICO', 'ENCARGADO'))
  with check (public.rol_actual() in ('TECNICO', 'ENCARGADO'));

-- ---------------------------------------------------------------------------
-- Realtime (opcional): tablero en vivo para el taller.
-- ---------------------------------------------------------------------------
-- alter publication supabase_realtime add table ordenes_servicio;
-- alter publication supabase_realtime add table orden_eventos;
