import type {
  ImportBatch,
  PlanImportacion,
  ResultadoParseo,
} from "../../../core/domain/importacion";
import { generarClienteId, type OrdenServicio } from "../../../core/domain/orden";
import type { PedidoComponente } from "../../../core/domain/pedido";
import type { TarifaItem } from "../../../core/domain/tarifario";
import type { Tecnico } from "../../../core/domain/tecnico";
import { nuevoId } from "../../../core/repositories/almacen";
import { crearCliente } from "../../../core/domain/cliente";
import { clienteRepository } from "../../../core/repositories/local-cliente.repository";
import { importacionRepository } from "../../../core/repositories/local-importacion.repository";
import { ordenRepository } from "../../../core/repositories/local-orden.repository";
import { pedidoRepository } from "../../../core/repositories/local-pedido.repository";
import { tarifaRepository } from "../../../core/repositories/local-tarifa.repository";
import { tecnicoRepository } from "../../../core/repositories/local-tecnico.repository";
import { claveImportacion } from "./clave";

/** Clave para detectar el mismo servicio sin fusionar por número a ciegas. */
function huellaServicio(orden: OrdenServicio): string {
  const dia = orden.fechaRecepcion.slice(0, 10);
  return `${orden.numeroServicio.trim().toLowerCase()}|${orden.clienteCelularNormalizado}|${dia}`;
}

function claveTarifa(item: TarifaItem): string {
  return `${item.categoria}|${item.subcategoria}|${item.nombre}`.toLowerCase();
}

/**
 * Compara lo parseado contra localStorage. No escribe nada.
 * La idempotencia se basa en archivo+hoja+fila+id original.
 */
export async function planificarImportacion(
  resultado: ResultadoParseo,
): Promise<PlanImportacion> {
  const [ordenesExistentes, tecnicosExistentes, tarifasExistentes, pedidosExistentes] =
    await Promise.all([
      ordenRepository.getAll(),
      tecnicoRepository.getAll(),
      tarifaRepository.getAll(),
      pedidoRepository.getAll(),
    ]);

  const clavesExistentes = new Set(
    ordenesExistentes
      .map((orden) => claveImportacion(orden))
      .filter((clave): clave is string => Boolean(clave)),
  );
  const huellasExistentes = new Set(ordenesExistentes.map(huellaServicio));
  const numerosExistentes = new Set(
    ordenesExistentes.map((orden) => orden.numeroServicio.trim().toLowerCase()),
  );

  const ordenesNuevas: OrdenServicio[] = [];
  const ordenesDuplicadas: { orden: OrdenServicio; motivo: string }[] = [];

  for (const orden of resultado.ordenes) {
    const clave = claveImportacion(orden);
    if (clave && clavesExistentes.has(clave)) {
      ordenesDuplicadas.push({ orden, motivo: "Ya importada (mismo archivo, hoja y fila)." });
      continue;
    }
    if (huellasExistentes.has(huellaServicio(orden))) {
      ordenesDuplicadas.push({
        orden,
        motivo: "Coincide con una orden existente (N° servicio + celular + fecha).",
      });
      continue;
    }
    if (numerosExistentes.has(orden.numeroServicio.trim().toLowerCase())) {
      orden.requiereRevision = true;
      orden.motivosRevision = [
        ...orden.motivosRevision,
        "El N° de servicio ya existe; se conserva como registro separado para revisión.",
      ];
    }
    ordenesNuevas.push(orden);
  }

  const nombresTecnicos = new Set(
    tecnicosExistentes.map((tecnico) => tecnico.nombre.trim().toLowerCase()),
  );
  const tecnicosNuevos: Tecnico[] = [...resultado.tecnicos].filter(
    (tecnico) => !nombresTecnicos.has(tecnico.nombre.trim().toLowerCase()),
  );

  // Nombres que aparecen solo en las órdenes también se aseguran en el maestro.
  const nombresEnOrdenes = new Set<string>();
  for (const orden of ordenesNuevas) {
    for (const nombre of orden.tecnicos) {
      if (nombre.trim() && !nombresTecnicos.has(nombre.trim().toLowerCase())) {
        nombresEnOrdenes.add(nombre.trim());
      }
    }
  }
  for (const nombre of nombresEnOrdenes) {
    if (tecnicosNuevos.some((t) => t.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
      continue;
    }
    tecnicosNuevos.push({
      id: nuevoId("tec"),
      nombre,
      nivel: "",
      especialidad: "",
      sucursal: "",
      telefono: "",
      estado: "Activo",
      creadoDesdeOrdenes: true,
      requiereRevision: true,
    });
  }

  const clavesTarifa = new Set(tarifasExistentes.map(claveTarifa));
  const tarifasNuevas = resultado.tarifas.filter(
    (item) => !clavesTarifa.has(claveTarifa(item)),
  );

  const numerosPedido = new Set(
    pedidosExistentes.map((pedido) => pedido.numeroPedido.trim().toLowerCase()),
  );
  const pedidosNuevos: PedidoComponente[] = resultado.pedidos.filter(
    (pedido) => !numerosPedido.has(pedido.numeroPedido.trim().toLowerCase()),
  );

  const clientes = new Set(
    ordenesNuevas.map((orden) =>
      generarClienteId(orden.clienteCelularNormalizado, orden.clienteNombre),
    ),
  );

  return {
    resultado,
    ordenesNuevas,
    ordenesDuplicadas,
    ordenesRevision: ordenesNuevas.filter((orden) => orden.requiereRevision),
    clientesEstimados: clientes.size,
    tecnicosNuevos,
    tarifasNuevas,
    pedidosNuevos,
  };
}

export interface OpcionesAplicar {
  ordenes: boolean;
  tecnicos: boolean;
  tarifas: boolean;
  pedidos: boolean;
}

/** Guarda el plan confirmado y registra el lote de importación. */
export async function aplicarImportacion(
  plan: PlanImportacion,
  opciones: OpcionesAplicar,
): Promise<ImportBatch> {
  let ordenesImportadas = 0;
  let tecnicosImportados = 0;
  let tarifasImportadas = 0;
  let pedidosImportados = 0;

  if (opciones.tecnicos && plan.tecnicosNuevos.length > 0) {
    for (const tecnico of plan.tecnicosNuevos) {
      await tecnicoRepository.asegurarNombre(tecnico.nombre);
      tecnicosImportados += 1;
    }
  }

  if (opciones.ordenes && plan.ordenesNuevas.length > 0) {
    const resultado = await ordenRepository.saveMany(plan.ordenesNuevas);
    ordenesImportadas = resultado.creadas;
    // El maestro de clientes se alimenta en un solo lote con las órdenes importadas.
    await clienteRepository.guardarMuchos(
      plan.ordenesNuevas.map((orden) =>
        crearCliente({
          id: orden.clienteId,
          nombre: orden.clienteNombre,
          celular: orden.clienteCelular || orden.clienteCelularOriginal,
          creadoEn: orden.fechaRecepcion,
        }),
      ),
    );
  }

  if (opciones.tarifas && plan.tarifasNuevas.length > 0) {
    const resultado = await tarifaRepository.saveMany(plan.tarifasNuevas);
    tarifasImportadas = resultado.creados;
  }

  if (opciones.pedidos && plan.pedidosNuevos.length > 0) {
    const resultado = await pedidoRepository.saveMany(plan.pedidosNuevos);
    pedidosImportados = resultado.creados;
  }

  const lote: ImportBatch = {
    id: plan.resultado.ordenes[0]?.origen?.importBatchId ?? nuevoId("lote"),
    archivo: plan.resultado.archivo,
    importadoEn: new Date().toISOString(),
    hojas: plan.resultado.hojas,
    ordenesImportadas,
    ordenesOmitidas: plan.ordenesDuplicadas.length,
    tecnicosImportados,
    tarifasImportadas,
    pedidosImportados,
    advertencias: plan.resultado.advertencias.length,
  };

  await importacionRepository.registrar(lote);
  return lote;
}
