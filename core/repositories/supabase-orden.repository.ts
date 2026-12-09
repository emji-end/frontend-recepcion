import type { SupabaseClient } from "@supabase/supabase-js";

import { esEstadoOrden, META_ESTADO, type EstadoOrden } from "../domain/estados";
import {
  categoriaTipoEquipo,
  esCategoriaEquipo,
  etiquetaTipoEquipo,
} from "../domain/equipo";
import {
  calcularManoObraBs,
  calcularTotalBs,
  calcularTotalesCotizacion,
  crearChecklistQaVacio,
  crearOrdenServicio,
  crearSugerencia,
  esModoManoObra,
  generarClienteId,
  generarId,
  normalizarCelularBolivia,
  type CambiosOrden,
  type ChecklistQa,
  type EventoOrden,
  type HistorialEstado,
  type ItemServicio,
  type NivelDificultad,
  type NuevaOrdenInput,
  type NuevaSugerencia,
  type OpcionesEdicion,
  type OrdenServicio,
  type SolucionProblema,
  type Sugerencia,
  type TipoItemServicio,
} from "../domain/orden";
import { getSupabaseClient } from "../supabase/client";
import { EVENTO_ORDENES, USUARIO_POR_DEFECTO } from "./local-orden.repository";
import type { OrdenRepository } from "./orden.repository";

function notificarCambio(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENTO_ORDENES));
  }
}

function esUuidValido(valor?: string | null): valor is string {
  if (!valor) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    valor.trim(),
  );
}

function uuidONull(valor?: string | null): string | null {
  return esUuidValido(valor) ? valor.trim() : null;
}

function normalizarSucursalId(valor?: string | null): string {
  const limpio = (valor ?? "").trim().toUpperCase();
  if (!limpio || limpio.includes("CENTRAL")) return "CENTRAL";
  if (limpio.includes("ALTO") || limpio === "EL_ALTO") return "EL_ALTO";
  if (limpio.includes("PAZ")) return "La Paz";
  return limpio;
}

function normalizarNivel(valor: unknown): NivelDificultad {
  return valor === "Básico" || valor === "Intermedio" || valor === "Avanzado"
    ? valor
    : "";
}

function mapearItemDesdeFila(fila: Record<string, unknown>): ItemServicio {
  const tipo: TipoItemServicio =
    fila.tipo === "PREVENTIVO" ||
    fila.tipo === "REPARACION" ||
    fila.tipo === "VENTA"
      ? fila.tipo
      : "REPARACION";
  const precioBs = Number(fila.precio_bs) || 0;
  const manoObraModo = esModoManoObra(fila.mano_obra_modo)
    ? fila.mano_obra_modo
    : "SIN_DESGLOSE";
  const manoObraValor = Number(fila.mano_obra_valor) || 0;
  const manoObraBs =
    Number(fila.mano_obra_bs) ||
    calcularManoObraBs(precioBs, manoObraModo, manoObraValor);

  return {
    id: String(fila.id),
    tipo,
    descripcion: String(fila.descripcion ?? ""),
    precioBs,
    manoObraModo,
    manoObraValor,
    manoObraBs,
    insumoBs:
      fila.insumo_bs !== undefined && fila.insumo_bs !== null
        ? Number(fila.insumo_bs)
        : Math.round((precioBs - manoObraBs) * 100) / 100,
    aprobado: Boolean(fila.aprobado),
    ventaAdicional: Boolean(fila.venta_adicional),
  };
}

function mapearOrdenDesdeFila(fila: Record<string, unknown>): OrdenServicio {
  const fechaRecepcion = String(fila.fecha_recepcion ?? new Date().toISOString());
  const creadoEn = String(fila.creado_en ?? fechaRecepcion);
  const equipoTipo = String(fila.equipo_tipo ?? "OTRO");
  const clienteNombre = String(fila.cliente_nombre ?? "");
  const clienteCelular = String(fila.cliente_celular ?? "");
  const tecnicoAsignado = String(fila.tecnico_asignado ?? "");

  const itemsCrudos = Array.isArray(fila.orden_items) ? fila.orden_items : [];
  const items = itemsCrudos.map((i) =>
    mapearItemDesdeFila(i as Record<string, unknown>),
  );

  const historialCrudo = Array.isArray(fila.orden_historial_estados)
    ? fila.orden_historial_estados
    : [];
  const historialEstados: HistorialEstado[] = historialCrudo
    .map((h) => {
      const reg = h as Record<string, unknown>;
      const estado = esEstadoOrden(reg.estado) ? reg.estado : "RECIBIDO";
      return {
        estado,
        fecha: String(reg.fecha ?? fechaRecepcion),
        usuarioId: String(reg.usuario_id ?? USUARIO_POR_DEFECTO),
        nota: typeof reg.nota === "string" ? reg.nota : undefined,
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  if (historialEstados.length === 0) {
    historialEstados.push({
      estado: "RECIBIDO",
      fecha: fechaRecepcion,
      usuarioId: USUARIO_POR_DEFECTO,
    });
  }

  const estadoActual = esEstadoOrden(fila.estado_actual)
    ? fila.estado_actual
    : historialEstados.at(-1)?.estado ?? "RECIBIDO";

  const eventosCrudos = Array.isArray(fila.orden_eventos)
    ? fila.orden_eventos
    : [];
  const eventos: EventoOrden[] = eventosCrudos
    .map((e) => {
      const reg = e as Record<string, unknown>;
      return {
        id: String(reg.id ?? generarId()),
        tipo: (reg.tipo as EventoOrden["tipo"]) ?? "EDICION",
        fecha: String(reg.fecha ?? creadoEn),
        usuarioId: String(reg.usuario_id ?? USUARIO_POR_DEFECTO),
        descripcion: String(reg.descripcion ?? "Evento"),
        detalle: typeof reg.detalle === "string" ? reg.detalle : undefined,
        estado: esEstadoOrden(reg.estado) ? reg.estado : undefined,
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const seguimientosCrudos = Array.isArray(fila.orden_seguimientos)
    ? fila.orden_seguimientos
    : [];
  const notasSeguimiento = seguimientosCrudos
    .map((s) => {
      const reg = s as Record<string, unknown>;
      return {
        id: String(reg.id ?? generarId()),
        fecha: String(reg.fecha ?? creadoEn),
        texto: String(reg.texto ?? ""),
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const solucionRaw = Array.isArray(fila.orden_soluciones)
    ? (fila.orden_soluciones[0] as Record<string, unknown> | undefined)
    : (fila.orden_soluciones as Record<string, unknown> | undefined);

  const solucionProblema: SolucionProblema = {
    causaRaiz: String(solucionRaw?.causa_raiz ?? ""),
    trabajoRealizado: String(solucionRaw?.trabajo_realizado ?? ""),
    repuestosUsados: String(solucionRaw?.repuestos_usados ?? ""),
    actualizadoEn:
      typeof solucionRaw?.actualizado_en === "string"
        ? solucionRaw.actualizado_en
        : undefined,
    actualizadoPor:
      typeof solucionRaw?.actualizado_por === "string"
        ? solucionRaw.actualizado_por
        : undefined,
  };

  const sugerenciasCrudas = Array.isArray(fila.orden_sugerencias)
    ? fila.orden_sugerencias
    : [];
  const sugerencias: Sugerencia[] = sugerenciasCrudas
    .map((sug): Sugerencia => {
      const reg = sug as Record<string, unknown>;
      const tipo: Sugerencia["tipo"] =
        reg.tipo === "SUGERENCIA" ? "SUGERENCIA" : "OBSERVACION";
      return {
        id: String(reg.id ?? generarId()),
        tipo,
        texto: String(reg.texto ?? ""),
        autor: String(reg.autor ?? reg.autor_id ?? "técnico"),
        fecha: String(reg.fecha ?? creadoEn),
        atendida: Boolean(reg.atendida),
      };
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  const totalDesdeItems = calcularTotalBs(items);
  const totalGuardado = Number(fila.total_bs) || 0;
  const tecnicosArr = Array.isArray(fila.tecnicos)
    ? fila.tecnicos.filter((t): t is string => typeof t === "string")
    : tecnicoAsignado
      ? [tecnicoAsignado]
      : [];

  return {
    id: String(fila.id),
    numeroServicio: String(fila.numero_servicio ?? ""),
    sucursal: String(fila.sucursal_id ?? fila.sucursal ?? "CENTRAL"),
    fechaRecepcion,
    creadoEn,
    actualizadoEn:
      typeof fila.actualizado_en === "string" ? fila.actualizado_en : undefined,
    actualizadoPor:
      typeof fila.actualizado_por === "string" ? fila.actualizado_por : undefined,
    fechaDiagnostico:
      typeof fila.fecha_diagnostico === "string"
        ? fila.fecha_diagnostico
        : undefined,
    fechaEntregaEstimada:
      typeof fila.fecha_entrega_estimada === "string"
        ? fila.fecha_entrega_estimada
        : undefined,
    fechaEntregaReal:
      typeof fila.fecha_entrega_real === "string"
        ? fila.fecha_entrega_real
        : undefined,
    clienteId:
      String(fila.cliente_id ?? "") ||
      generarClienteId(clienteCelular, clienteNombre),
    clienteNombre,
    clienteCelular,
    clienteCelularOriginal: String(
      fila.cliente_celular_original ?? clienteCelular,
    ),
    clienteCelularNormalizado:
      String(fila.cliente_celular_normalizado ?? "") ||
      normalizarCelularBolivia(clienteCelular),
    equipoTipo,
    equipoTipoEtiqueta:
      String(fila.equipo_tipo_etiqueta ?? "") || etiquetaTipoEquipo(equipoTipo),
    equipoCategoria: esCategoriaEquipo(fila.equipo_categoria)
      ? fila.equipo_categoria
      : categoriaTipoEquipo(equipoTipo),
    equipoDetalle: String(fila.equipo_detalle ?? ""),
    marca: String(fila.marca ?? ""),
    modelo: String(fila.modelo ?? ""),
    numeroSerie: String(fila.numero_serie ?? ""),
    accesorios: String(fila.accesorios ?? ""),
    ubicacion: String(fila.ubicacion ?? ""),
    ram: String(fila.ram ?? ""),
    procesador: String(fila.procesador ?? ""),
    almacenamiento: String(fila.almacenamiento ?? ""),
    tipoImpresora: String(fila.tipo_impresora ?? ""),
    estadoConsumible: String(fila.estado_consumible ?? ""),
    observacionesEquipo: String(fila.observaciones_equipo ?? ""),
    reporteProblema: String(fila.reporte_problema ?? ""),
    diagnosticoObservaciones: String(fila.diagnostico_observaciones ?? ""),
    nivelDificultad: normalizarNivel(fila.nivel_dificultad),
    tecnicoAsignado,
    tecnicos: tecnicosArr,
    estadoActual,
    estadoOriginal: String(fila.estado_original ?? estadoActual),
    items,
    totalBs: totalDesdeItems > 0 ? totalDesdeItems : totalGuardado,
    costoServicio: Number(fila.costo_servicio) || 0,
    costoProducto: Number(fila.costo_producto) || 0,
    anticipo: Number(fila.anticipo) || 0,
    totalCobrado: Number(fila.total_cobrado) || 0,
    garantiaMeses:
      typeof fila.garantia_meses === "number" ? fila.garantia_meses : null,
    garantiaRealizada: Boolean(fila.garantia_realizada),
    checklistQa: {
      problemaOriginalResuelto: Boolean(fila.qa_problema_resuelto),
      driversOk: Boolean(fila.qa_drivers_ok),
      windowsOfficeActivado: Boolean(fila.qa_windows_office),
      sonidoOk: Boolean(fila.qa_sonido_ok),
      wifiRedOk: Boolean(fila.qa_wifi_ok),
      observacionesQa: String(fila.qa_observaciones ?? ""),
    },
    historialEstados,
    eventos,
    notasSeguimiento,
    solucionProblema,
    sugerencias,
    origen:
      fila.origen && typeof fila.origen === "object"
        ? (fila.origen as OrdenServicio["origen"])
        : undefined,
    requiereRevision: Boolean(fila.requiere_revision),
    motivosRevision: Array.isArray(fila.motivos_revision)
      ? fila.motivos_revision.filter((m): m is string => typeof m === "string")
      : [],
  };
}

function serializarOrdenParaDb(orden: OrdenServicio): Record<string, unknown> {
  const totales = calcularTotalesCotizacion(orden.items);
  return {
    id: orden.id,
    numero_servicio: orden.numeroServicio,
    sucursal_id: normalizarSucursalId(orden.sucursal),
    fecha_recepcion: orden.fechaRecepcion,
    creado_en: orden.creadoEn,
    actualizado_en: orden.actualizadoEn ?? null,
    actualizado_por: uuidONull(orden.actualizadoPor),
    fecha_diagnostico: orden.fechaDiagnostico ?? null,
    fecha_entrega_estimada: orden.fechaEntregaEstimada ?? null,
    fecha_entrega_real: orden.fechaEntregaReal ?? null,
    cliente_id: orden.clienteId,
    cliente_nombre: orden.clienteNombre,
    cliente_celular: orden.clienteCelular,
    cliente_celular_original: orden.clienteCelularOriginal,
    cliente_celular_normalizado: orden.clienteCelularNormalizado,
    equipo_tipo: orden.equipoTipo,
    equipo_tipo_etiqueta: orden.equipoTipoEtiqueta,
    equipo_categoria: orden.equipoCategoria,
    equipo_detalle: orden.equipoDetalle,
    marca: orden.marca,
    modelo: orden.modelo,
    numero_serie: orden.numeroSerie,
    accesorios: orden.accesorios,
    ubicacion: orden.ubicacion,
    ram: orden.ram,
    procesador: orden.procesador,
    almacenamiento: orden.almacenamiento,
    tipo_impresora: orden.tipoImpresora,
    estado_consumible: orden.estadoConsumible,
    observaciones_equipo: orden.observacionesEquipo,
    reporte_problema: orden.reporteProblema,
    diagnostico_observaciones: orden.diagnosticoObservaciones,
    nivel_dificultad: orden.nivelDificultad,
    tecnico_asignado: orden.tecnicoAsignado,
    tecnicos: orden.tecnicos,
    estado_actual: orden.estadoActual,
    estado_original: orden.estadoOriginal,
    total_bs: orden.totalBs,
    total_mano_obra_bs: totales.manoObraAprobada,
    total_insumos_bs: totales.insumosAprobados,
    anticipo: orden.anticipo,
    total_cobrado: orden.totalCobrado,
    garantia_meses: orden.garantiaMeses,
    garantia_realizada: orden.garantiaRealizada,
    qa_problema_resuelto: orden.checklistQa.problemaOriginalResuelto,
    qa_drivers_ok: orden.checklistQa.driversOk,
    qa_windows_office: orden.checklistQa.windowsOfficeActivado,
    qa_sonido_ok: orden.checklistQa.sonidoOk,
    qa_wifi_ok: orden.checklistQa.wifiRedOk,
    qa_observaciones: orden.checklistQa.observacionesQa,
    origen: orden.origen ?? null,
    requiere_revision: orden.requiereRevision,
    motivos_revision: orden.motivosRevision,
  };
}

const SELECT_ORDEN_COMPLETA = `
  *,
  orden_items (*),
  orden_historial_estados (*),
  orden_eventos (*),
  orden_seguimientos (*),
  orden_soluciones (*),
  orden_sugerencias (*)
`;

export class SupabaseOrdenRepository implements OrdenRepository {
  private client(): SupabaseClient {
    const sb = getSupabaseClient();
    if (!sb) {
      throw new Error(
        "Supabase no está configurado. Verifica NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      );
    }
    return sb;
  }

  private async asegurarCliente(
    sb: SupabaseClient,
    orden: OrdenServicio,
  ): Promise<void> {
    const { error } = await sb.from("clientes").upsert(
      {
        id: orden.clienteId,
        sucursal_origen_id: normalizarSucursalId(orden.sucursal),
        nombre: orden.clienteNombre,
        celular: orden.clienteCelular,
        celular_normalizado: orden.clienteCelularNormalizado,
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw new Error(`Error al asegurar cliente: ${error.message}`);
  }

  async getAll(): Promise<OrdenServicio[]> {
    const sb = this.client();
    const { data, error } = await sb
      .from("ordenes_servicio")
      .select(SELECT_ORDEN_COMPLETA)
      .order("fecha_recepcion", { ascending: false });

    if (error) throw new Error(`Error al listar órdenes: ${error.message}`);
    return (data ?? []).map((fila) =>
      mapearOrdenDesdeFila(fila as Record<string, unknown>),
    );
  }

  async getById(id: string): Promise<OrdenServicio | null> {
    const sb = this.client();
    const { data, error } = await sb
      .from("ordenes_servicio")
      .select(SELECT_ORDEN_COMPLETA)
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(`Error al obtener orden ${id}: ${error.message}`);
    if (!data) return null;
    return mapearOrdenDesdeFila(data as Record<string, unknown>);
  }

  async save(orden: OrdenServicio): Promise<OrdenServicio> {
    const sb = this.client();
    await this.asegurarCliente(sb, orden);

    const { error } = await sb
      .from("ordenes_servicio")
      .upsert(serializarOrdenParaDb(orden), { onConflict: "id" });

    if (error) throw new Error(`Error al guardar orden: ${error.message}`);

    if (orden.items.length > 0) {
      await sb.from("orden_items").delete().eq("orden_id", orden.id);
      const filasItems = orden.items.map((item) => ({
        id: item.id,
        orden_id: orden.id,
        tipo: item.tipo,
        descripcion: item.descripcion,
        precio_bs: item.precioBs,
        mano_obra_modo: item.manoObraModo,
        mano_obra_valor: item.manoObraValor,
        mano_obra_bs: item.manoObraBs,
        aprobado: item.aprobado,
        venta_adicional: item.ventaAdicional,
      }));
      const { error: errorItems } = await sb
        .from("orden_items")
        .insert(filasItems);
      if (errorItems) {
        throw new Error(`Error al guardar ítems: ${errorItems.message}`);
      }
    }

    notificarCambio();
    return (await this.getById(orden.id)) ?? orden;
  }

  async saveMany(
    nuevas: OrdenServicio[],
  ): Promise<{ creadas: number; actualizadas: number }> {
    const sb = this.client();
    let creadas = 0;
    let actualizadas = 0;

    const clientesUnicos = new Map<string, Record<string, unknown>>();
    for (const orden of nuevas) {
      if (!clientesUnicos.has(orden.clienteId)) {
        clientesUnicos.set(orden.clienteId, {
          id: orden.clienteId,
          sucursal_origen_id: normalizarSucursalId(orden.sucursal),
          nombre: orden.clienteNombre,
          celular: orden.clienteCelular,
          celular_normalizado: orden.clienteCelularNormalizado,
        });
      }
    }

    const listaClientes = Array.from(clientesUnicos.values());
    const tamanoLote = 50;

    for (let i = 0; i < listaClientes.length; i += tamanoLote) {
      const loteClientes = listaClientes.slice(i, i + tamanoLote);
      const { error: errClientes } = await sb
        .from("clientes")
        .upsert(loteClientes, { onConflict: "id", ignoreDuplicates: true });
      if (errClientes) {
        throw new Error(`Error al asegurar clientes: ${errClientes.message}`);
      }
    }

    for (let i = 0; i < nuevas.length; i += tamanoLote) {
      const loteOrdenes = nuevas.slice(i, i + tamanoLote);
      const idsLote = loteOrdenes.map((o) => o.id);

      const { data: existentes } = await sb
        .from("ordenes_servicio")
        .select("id")
        .in("id", idsLote);

      const setExistentes = new Set(
        (existentes ?? []).map((r) => String(r.id)),
      );
      for (const o of loteOrdenes) {
        if (setExistentes.has(o.id)) actualizadas += 1;
        else creadas += 1;
      }

      const filasOrdenes = loteOrdenes.map((o) => serializarOrdenParaDb(o));
      const { error: errOrdenes } = await sb
        .from("ordenes_servicio")
        .upsert(filasOrdenes, { onConflict: "id" });
      if (errOrdenes) {
        throw new Error(
          `Error al guardar lote de órdenes: ${errOrdenes.message}`,
        );
      }
    }

    notificarCambio();
    return { creadas, actualizadas };
  }

  async create(input: NuevaOrdenInput): Promise<OrdenServicio> {
    const sb = this.client();
    const orden = crearOrdenServicio(input);
    await this.asegurarCliente(sb, orden);

    const { error } = await sb
      .from("ordenes_servicio")
      .insert(serializarOrdenParaDb(orden));
    if (error) throw new Error(`Error al crear orden: ${error.message}`);

    if (orden.items.length > 0) {
      await sb.from("orden_items").insert(
        orden.items.map((item) => ({
          id: item.id,
          orden_id: orden.id,
          tipo: item.tipo,
          descripcion: item.descripcion,
          precio_bs: item.precioBs,
          mano_obra_modo: item.manoObraModo,
          mano_obra_valor: item.manoObraValor,
          mano_obra_bs: item.manoObraBs,
          aprobado: item.aprobado,
          venta_adicional: item.ventaAdicional,
        })),
      );
    }

    await sb.from("orden_historial_estados").insert({
      orden_id: orden.id,
      estado: "RECIBIDO",
      sucursal_id: normalizarSucursalId(orden.sucursal),
      fecha: orden.fechaRecepcion,
      usuario_id: uuidONull(input.usuarioId),
    });

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: orden.id,
      tipo: "CREACION",
      fecha: orden.creadoEn,
      usuario_id: uuidONull(input.usuarioId),
      descripcion: "Recepción registrada",
      detalle: `${orden.clienteNombre} · ${orden.equipoTipoEtiqueta} · N° ${orden.numeroServicio}`,
    });

    notificarCambio();
    return (await this.getById(orden.id)) ?? orden;
  }

  async update(
    id: string,
    cambios: CambiosOrden,
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;

    const patch: Record<string, unknown> = {};
    if (cambios.numeroServicio !== undefined)
      patch.numero_servicio = cambios.numeroServicio;
    if (cambios.sucursal !== undefined)
      patch.sucursal_id = normalizarSucursalId(cambios.sucursal);
    if (cambios.fechaRecepcion !== undefined)
      patch.fecha_recepcion = cambios.fechaRecepcion;
    if (cambios.fechaEntregaEstimada !== undefined)
      patch.fecha_entrega_estimada = cambios.fechaEntregaEstimada || null;
    if (cambios.fechaEntregaReal !== undefined)
      patch.fecha_entrega_real = cambios.fechaEntregaReal || null;
    if (cambios.clienteId !== undefined) patch.cliente_id = cambios.clienteId;
    if (cambios.clienteNombre !== undefined)
      patch.cliente_nombre = cambios.clienteNombre;
    if (cambios.clienteCelular !== undefined) {
      patch.cliente_celular = cambios.clienteCelular;
      patch.cliente_celular_original = cambios.clienteCelular;
      patch.cliente_celular_normalizado = normalizarCelularBolivia(
        cambios.clienteCelular,
      );
    }
    if (cambios.equipoTipo !== undefined) {
      patch.equipo_tipo = cambios.equipoTipo;
      patch.equipo_tipo_etiqueta =
        cambios.equipoTipoEtiqueta?.trim() ||
        etiquetaTipoEquipo(cambios.equipoTipo);
      patch.equipo_categoria = esCategoriaEquipo(cambios.equipoCategoria)
        ? cambios.equipoCategoria
        : categoriaTipoEquipo(cambios.equipoTipo);
    }
    if (cambios.equipoDetalle !== undefined)
      patch.equipo_detalle = cambios.equipoDetalle;
    if (cambios.marca !== undefined) patch.marca = cambios.marca;
    if (cambios.modelo !== undefined) patch.modelo = cambios.modelo;
    if (cambios.numeroSerie !== undefined)
      patch.numero_serie = cambios.numeroSerie;
    if (cambios.accesorios !== undefined) patch.accesorios = cambios.accesorios;
    if (cambios.ubicacion !== undefined) patch.ubicacion = cambios.ubicacion;
    if (cambios.ram !== undefined) patch.ram = cambios.ram;
    if (cambios.procesador !== undefined) patch.procesador = cambios.procesador;
    if (cambios.almacenamiento !== undefined)
      patch.almacenamiento = cambios.almacenamiento;
    if (cambios.tipoImpresora !== undefined)
      patch.tipo_impresora = cambios.tipoImpresora;
    if (cambios.estadoConsumible !== undefined)
      patch.estado_consumible = cambios.estadoConsumible;
    if (cambios.observacionesEquipo !== undefined)
      patch.observaciones_equipo = cambios.observacionesEquipo;
    if (cambios.reporteProblema !== undefined)
      patch.reporte_problema = cambios.reporteProblema;
    if (cambios.diagnosticoObservaciones !== undefined)
      patch.diagnostico_observaciones = cambios.diagnosticoObservaciones;
    if (cambios.nivelDificultad !== undefined)
      patch.nivel_dificultad = cambios.nivelDificultad;
    if (cambios.tecnicoAsignado !== undefined)
      patch.tecnico_asignado = cambios.tecnicoAsignado;
    if (cambios.tecnicos !== undefined) patch.tecnicos = cambios.tecnicos;
    if (cambios.garantiaMeses !== undefined)
      patch.garantia_meses = cambios.garantiaMeses;
    if (cambios.garantiaRealizada !== undefined)
      patch.garantia_realizada = cambios.garantiaRealizada;
    if (cambios.anticipo !== undefined) patch.anticipo = cambios.anticipo;
    if (cambios.totalCobrado !== undefined)
      patch.total_cobrado = cambios.totalCobrado;

    if (Object.keys(patch).length === 0) return actual;

    if (opciones?.marcarActualizacion !== false) {
      patch.actualizado_en = ahora;
      patch.actualizado_por = uuidONull(usuarioId);
    }

    const { error } = await sb
      .from("ordenes_servicio")
      .update(patch)
      .eq("id", id);
    if (error) throw new Error(`Error al actualizar orden: ${error.message}`);

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "EDICION",
      fecha: ahora,
      usuario_id: uuidONull(usuarioId),
      descripcion: opciones?.descripcion?.trim() || "Edición de la orden",
      detalle:
        opciones?.detalle?.trim() ||
        `Campos modificados: ${Object.keys(cambios).join(", ")}`,
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async cambiarEstado(
    id: string,
    estado: EstadoOrden,
    usuarioId = USUARIO_POR_DEFECTO,
    nota?: string,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);
    if (actual.estadoActual === estado) return actual;

    const fecha = new Date().toISOString();
    const patch: Record<string, unknown> = {
      estado_actual: estado,
      actualizado_en: fecha,
      actualizado_por: uuidONull(usuarioId),
    };

    if (estado === "EN_DIAGNOSTICO" && !actual.fechaDiagnostico) {
      patch.fecha_diagnostico = fecha;
    }
    if (estado === "RECIBIDO") {
      patch.fecha_diagnostico = null;
    }
    if (estado === "ENTREGADO") {
      patch.fecha_entrega_real = actual.fechaEntregaReal ?? fecha;
    } else {
      patch.fecha_entrega_real = null;
    }

    const { error } = await sb
      .from("ordenes_servicio")
      .update(patch)
      .eq("id", id);
    if (error) throw new Error(`Error al cambiar estado: ${error.message}`);

    await sb.from("orden_historial_estados").insert({
      orden_id: id,
      estado,
      sucursal_id: normalizarSucursalId(actual.sucursal),
      fecha,
      usuario_id: uuidONull(usuarioId),
      nota: nota?.trim() || null,
    });

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "ESTADO",
      fecha,
      usuario_id: uuidONull(usuarioId),
      descripcion: `Estado: ${META_ESTADO[estado].etiqueta}`,
      detalle: nota?.trim() || null,
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async actualizarItems(
    id: string,
    items: ItemServicio[],
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const totalCalculado = calcularTotalBs(items);
    const totales = calcularTotalesCotizacion(items);
    const teniaItems = actual.items.length > 0;
    const total =
      items.length > 0 ? totalCalculado : teniaItems ? 0 : actual.totalBs;

    await sb.from("orden_items").delete().eq("orden_id", id);
    if (items.length > 0) {
      const { error: errItems } = await sb.from("orden_items").insert(
        items.map((item) => ({
          id: item.id,
          orden_id: id,
          tipo: item.tipo,
          descripcion: item.descripcion,
          precio_bs: item.precioBs,
          mano_obra_modo: item.manoObraModo,
          mano_obra_valor: item.manoObraValor,
          mano_obra_bs: item.manoObraBs,
          aprobado: item.aprobado,
          venta_adicional: item.ventaAdicional,
          creado_por: uuidONull(opciones?.usuarioId),
        })),
      );
      if (errItems) {
        throw new Error(`Error al actualizar ítems: ${errItems.message}`);
      }
    }

    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;

    const patch: Record<string, unknown> = {
      total_bs: total,
      total_mano_obra_bs: totales.manoObraAprobada,
      total_insumos_bs: totales.insumosAprobados,
    };
    if (opciones?.marcarActualizacion !== false) {
      patch.actualizado_en = ahora;
      patch.actualizado_por = uuidONull(usuarioId);
    }

    const { error } = await sb
      .from("ordenes_servicio")
      .update(patch)
      .eq("id", id);
    if (error) {
      throw new Error(`Error al actualizar totales de orden: ${error.message}`);
    }

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "COTIZACION",
      fecha: ahora,
      usuario_id: uuidONull(usuarioId),
      descripcion: opciones?.descripcion?.trim() || "Cotización actualizada",
      detalle:
        opciones?.detalle?.trim() ||
        `${items.length} ítem(s) · Total aprobado ${totales.totalAprobado.toFixed(2)} Bs.`,
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async actualizarChecklist(
    id: string,
    checklist: ChecklistQa,
    opciones?: OpcionesEdicion,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const siguiente = { ...crearChecklistQaVacio(), ...checklist };
    const ahora = new Date().toISOString();
    const usuarioId = opciones?.usuarioId?.trim() || USUARIO_POR_DEFECTO;

    const patch: Record<string, unknown> = {
      qa_problema_resuelto: siguiente.problemaOriginalResuelto,
      qa_drivers_ok: siguiente.driversOk,
      qa_windows_office: siguiente.windowsOfficeActivado,
      qa_sonido_ok: siguiente.sonidoOk,
      qa_wifi_ok: siguiente.wifiRedOk,
      qa_observaciones: siguiente.observacionesQa,
    };
    if (opciones?.marcarActualizacion !== false) {
      patch.actualizado_en = ahora;
      patch.actualizado_por = uuidONull(usuarioId);
    }

    const { error } = await sb
      .from("ordenes_servicio")
      .update(patch)
      .eq("id", id);
    if (error) throw new Error(`Error al actualizar QA: ${error.message}`);

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "QA",
      fecha: ahora,
      usuario_id: uuidONull(usuarioId),
      descripcion:
        opciones?.descripcion?.trim() || "Checklist de calidad actualizado",
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async agregarNotaSeguimiento(
    id: string,
    textoNota: string,
    usuarioId = USUARIO_POR_DEFECTO,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const limpia = textoNota.trim();
    if (!limpia) return actual;

    const ahora = new Date().toISOString();
    const { error } = await sb.from("orden_seguimientos").insert({
      id: generarId(),
      orden_id: id,
      fecha: ahora,
      texto: limpia,
      usuario_id: uuidONull(usuarioId),
    });
    if (error) throw new Error(`Error al agregar nota: ${error.message}`);

    await sb
      .from("ordenes_servicio")
      .update({
        actualizado_en: ahora,
        actualizado_por: uuidONull(usuarioId),
      })
      .eq("id", id);

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "NOTA",
      fecha: ahora,
      usuario_id: uuidONull(usuarioId),
      descripcion: "Nota de seguimiento",
      detalle: limpia,
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async actualizarSolucion(
    id: string,
    solucion: SolucionProblema,
    usuarioId = "tecnico",
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const ahora = new Date().toISOString();
    const { error } = await sb.from("orden_soluciones").upsert(
      {
        orden_id: id,
        causa_raiz: solucion.causaRaiz.trim(),
        trabajo_realizado: solucion.trabajoRealizado.trim(),
        repuestos_usados: solucion.repuestosUsados.trim(),
        actualizado_en: ahora,
        actualizado_por: uuidONull(usuarioId),
      },
      { onConflict: "orden_id" },
    );
    if (error) throw new Error(`Error al guardar solución: ${error.message}`);

    await sb
      .from("ordenes_servicio")
      .update({
        actualizado_en: ahora,
        actualizado_por: uuidONull(usuarioId),
      })
      .eq("id", id);

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "SOLUCION",
      fecha: ahora,
      usuario_id: uuidONull(usuarioId),
      descripcion: "Solución técnica actualizada",
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async agregarSugerencia(
    id: string,
    sugerencia: NuevaSugerencia,
    autor = "tecnico",
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);
    if (!sugerencia.texto.trim()) return actual;

    const nueva = crearSugerencia(sugerencia, autor);
    const { error } = await sb.from("orden_sugerencias").insert({
      id: nueva.id,
      orden_id: id,
      tipo: nueva.tipo,
      texto: nueva.texto,
      autor: nueva.autor,
      autor_id: uuidONull(autor),
      fecha: nueva.fecha,
      atendida: false,
    });
    if (error) throw new Error(`Error al agregar sugerencia: ${error.message}`);

    await sb
      .from("ordenes_servicio")
      .update({
        actualizado_en: nueva.fecha,
        actualizado_por: uuidONull(autor),
      })
      .eq("id", id);

    await sb.from("orden_eventos").insert({
      id: generarId(),
      orden_id: id,
      tipo: "SUGERENCIA",
      fecha: nueva.fecha,
      usuario_id: uuidONull(autor),
      descripcion: `Sugerencia (${nueva.tipo.toLowerCase()})`,
      detalle: nueva.texto,
    });

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async alternarSugerenciaAtendida(
    id: string,
    sugerenciaId: string,
  ): Promise<OrdenServicio> {
    const sb = this.client();
    const actual = await this.getById(id);
    if (!actual) throw new Error(`No se encontró la orden ${id}.`);

    const objetivo = actual.sugerencias.find((s) => s.id === sugerenciaId);
    if (!objetivo) return actual;

    const { error } = await sb
      .from("orden_sugerencias")
      .update({ atendida: !objetivo.atendida })
      .eq("id", sugerenciaId);
    if (error)
      throw new Error(`Error al actualizar sugerencia: ${error.message}`);

    await sb
      .from("ordenes_servicio")
      .update({ actualizado_en: new Date().toISOString() })
      .eq("id", id);

    notificarCambio();
    return (await this.getById(id)) ?? actual;
  }

  async eliminar(id: string): Promise<void> {
    const sb = this.client();
    const { error } = await sb.from("ordenes_servicio").delete().eq("id", id);
    if (error) throw new Error(`Error al eliminar orden: ${error.message}`);
    notificarCambio();
  }
}