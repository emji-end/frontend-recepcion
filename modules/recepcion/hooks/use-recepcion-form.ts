"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { normalizarNombreCliente, type Cliente } from "@/core/domain/cliente";
import { categoriaTipoEquipo, type TipoEquipo } from "@/core/domain/equipo";
import {
  crearItemServicio,
  generarId,
  normalizarCelularBolivia,
  type ItemServicio,
  type OrdenServicio,
} from "@/core/domain/orden";
import {
  EVENTO_CLIENTES,
  clienteRepository,
} from "@/core/repositories/local-cliente.repository";
import {
  EVENTO_ORDENES,
  ordenRepository,
} from "@/core/repositories/local-orden.repository";
import { aDatetimeLocal } from "@/core/utils/tiempos";
import {
  construirClientes,
  type ClienteResumen,
} from "@/modules/clientes/utils/construir-clientes";
import type { CampoEspecificacion } from "@/modules/equipos/components/especificaciones-equipo";
import { useUsuario } from "@/modules/taller/hooks/use-rol";
import {
  FORMULARIO_INICIAL,
  esMismoDia,
  fechaEstimadaPorDefecto,
  validar,
  type Errores,
  type Formulario,
  type VentaAdicional,
} from "@/modules/recepcion/utils/recepcion-formulario";

export interface UseRecepcionFormProps {
  /** Si se entrega, la página decide a dónde navegar después de guardar. */
  onCreada?: (orden: OrdenServicio) => void;
}

export interface UseRecepcionFormResultado {
  formulario: Formulario;
  ventas: VentaAdicional[];
  errores: Errores;
  errorGeneral: string | null;
  enviando: boolean;
  vinculado: ClienteResumen | null;
  categoria: ReturnType<typeof categoriaTipoEquipo>;
  buscandoCliente: boolean;
  sugerencias: ClienteResumen[];
  totalVentas: number;
  entregaHoy: boolean;
  cambiar: <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => void;
  cambiarEspecificacion: (campo: CampoEspecificacion, valor: string) => void;
  elegirTipoEquipo: (tipo: TipoEquipo) => void;
  vincularCliente: (cliente: ClienteResumen) => void;
  desvincularCliente: () => void;
  agregarVenta: () => void;
  actualizarVenta: (id: string, campo: "descripcion" | "precio", valor: string) => void;
  eliminarVenta: (id: string) => void;
  enviar: (evento: FormEvent<HTMLFormElement>) => Promise<void>;
}

export function useRecepcionForm({
  onCreada,
}: UseRecepcionFormProps = {}): UseRecepcionFormResultado {
  const router = useRouter();
  const usuario = useUsuario();
  const [formulario, setFormulario] = useState<Formulario>(FORMULARIO_INICIAL);
  const [ventas, setVentas] = useState<VentaAdicional[]>([]);
  const [errores, setErrores] = useState<Errores>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [clientesResumen, setClientesResumen] = useState<ClienteResumen[]>([]);
  const [vinculado, setVinculado] = useState<ClienteResumen | null>(null);

  // Fechas iniciales calculadas en el cliente para no fijarlas en el prerender.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      setFormulario((previo) => ({
        ...previo,
        fechaRecepcion: previo.fechaRecepcion || aDatetimeLocal(new Date()),
        fechaEntregaEstimada: previo.fechaEntregaEstimada || fechaEstimadaPorDefecto(),
      }));
    }, 0);
    return () => clearTimeout(temporizador);
  }, []);

  // Sugiere el siguiente número de servicio a partir del último registrado.
  useEffect(() => {
    let activo = true;
    void ordenRepository.getAll().then((ordenes) => {
      if (!activo) return;
      const maximo = ordenes.reduce((max, orden) => {
        const numero = Number.parseInt(orden.numeroServicio.replace(/\D/g, ""), 10);
        return Number.isFinite(numero) ? Math.max(max, numero) : max;
      }, 0);
      setFormulario((previo) =>
        previo.numeroServicio
          ? previo
          : { ...previo, numeroServicio: String(maximo + 1).padStart(4, "0") },
      );
    });
    return () => {
      activo = false;
    };
  }, []);

  // Maestro de clientes + clientes históricos derivados de órdenes.
  useEffect(() => {
    let activo = true;
    const cargar = () =>
      void Promise.all([clienteRepository.getAll(), ordenRepository.getAll()]).then(
        ([clientes, ordenes]) => {
          if (!activo) return;
          setClientesResumen(construirClientes(clientes, ordenes));
        },
      );
    const temporizador = setTimeout(cargar, 0);
    window.addEventListener(EVENTO_CLIENTES, cargar);
    window.addEventListener(EVENTO_ORDENES, cargar);
    return () => {
      activo = false;
      clearTimeout(temporizador);
      window.removeEventListener(EVENTO_CLIENTES, cargar);
      window.removeEventListener(EVENTO_ORDENES, cargar);
    };
  }, []);

  const categoria = formulario.equipoCategoria || categoriaTipoEquipo(formulario.equipoTipo);
  const buscandoCliente =
    formulario.clienteNombre.trim().length >= 3 ||
    formulario.clienteCelular.replace(/\D/g, "").length >= 3;

  const sugerencias = useMemo(() => {
    if (vinculado || !buscandoCliente) return [];
    const nombreBuscado = normalizarNombreCliente(formulario.clienteNombre);
    const celularBuscado = normalizarCelularBolivia(formulario.clienteCelular);
    const digitos = celularBuscado.slice(3);

    return clientesResumen
      .filter((cliente) => {
        const porCelular =
          digitos.length >= 3 &&
          (cliente.celularNormalizado.includes(digitos) ||
            cliente.celular.replace(/\D/g, "").includes(digitos));
        const porNombre =
          nombreBuscado.length >= 3 &&
          normalizarNombreCliente(cliente.nombre).includes(nombreBuscado);
        return porCelular || porNombre;
      })
      .slice(0, 3);
  }, [
    vinculado,
    buscandoCliente,
    clientesResumen,
    formulario.clienteNombre,
    formulario.clienteCelular,
  ]);

  const totalVentas = useMemo(
    () =>
      ventas.reduce((total, venta) => {
        const precio = Number.parseFloat(venta.precio.replace(",", "."));
        return total + (Number.isFinite(precio) && precio > 0 ? precio : 0);
      }, 0),
    [ventas],
  );

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]): void {
    setFormulario((previo) => ({ ...previo, [campo]: valor }));
    setErrores((previos) => ({ ...previos, [campo]: undefined }));
  }

  function cambiarEspecificacion(campo: CampoEspecificacion, valor: string): void {
    setFormulario((previo) => ({
      ...previo,
      especificaciones: { ...previo.especificaciones, [campo]: valor },
    }));
  }

  function elegirTipoEquipo(tipo: TipoEquipo): void {
    setFormulario((previo) => ({
      ...previo,
      equipoTipo: tipo.id,
      equipoTipoEtiqueta: tipo.etiqueta,
      equipoCategoria: tipo.categoria,
    }));
  }

  function vincularCliente(cliente: ClienteResumen): void {
    setVinculado(cliente);
    setFormulario((previo) => ({
      ...previo,
      clienteNombre: cliente.nombre,
      clienteCelular: cliente.celular || previo.clienteCelular,
    }));
    setErrores((previos) => ({
      ...previos,
      clienteNombre: undefined,
      clienteCelular: undefined,
    }));
  }

  function desvincularCliente(): void {
    setVinculado(null);
  }

  function agregarVenta(): void {
    setVentas((previas) => [...previas, { id: generarId(), descripcion: "", precio: "" }]);
    setErrores((previos) => ({ ...previos, ventas: undefined }));
  }

  function actualizarVenta(id: string, campo: "descripcion" | "precio", valor: string): void {
    setVentas((previas) =>
      previas.map((venta) => (venta.id === id ? { ...venta, [campo]: valor } : venta)),
    );
    setErrores((previos) => ({ ...previos, ventas: undefined }));
  }

  function eliminarVenta(id: string): void {
    setVentas((previas) => previas.filter((venta) => venta.id !== id));
  }

  async function resolverCliente(): Promise<Cliente> {
    const nombre = formulario.clienteNombre.trim();
    const celular = formulario.clienteCelular.trim();
    const normalizado = normalizarCelularBolivia(celular);

    if (vinculado) {
      const previo = await clienteRepository.getById(vinculado.id);
      return clienteRepository.guardar({
        id: vinculado.id,
        nombre,
        celular,
        celularNormalizado: normalizado,
        notas: previo?.notas ?? vinculado.notas,
        creadoEn: previo?.creadoEn ?? vinculado.creadoEn,
        actualizadoEn: new Date().toISOString(),
      });
    }

    if (normalizado.length >= 11) {
      const coincidencias = await clienteRepository.buscar({ celular, limite: 5 });
      const exacto = coincidencias.find(
        (cliente) => cliente.celularNormalizado === normalizado,
      );
      if (exacto) return exacto;
    }

    return clienteRepository.crear({ nombre, celular });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    const nuevasErrores = validar(formulario, ventas);
    setErrores(nuevasErrores);
    if (Object.keys(nuevasErrores).length > 0) return;

    setEnviando(true);
    setErrorGeneral(null);
    try {
      const cliente = await resolverCliente();
      const itemsVenta: ItemServicio[] = ventas.flatMap((venta) => {
        const descripcion = venta.descripcion.trim();
        const precio = Number.parseFloat(venta.precio.replace(",", "."));
        if (!descripcion || !Number.isFinite(precio)) return [];
        return [
          crearItemServicio({
            tipo: "VENTA",
            descripcion,
            precioBs: precio,
            manoObraModo: "SIN_DESGLOSE",
            aprobado: true,
            ventaAdicional: true,
          }),
        ];
      });

      const creada = await ordenRepository.create({
        numeroServicio: formulario.numeroServicio,
        fechaRecepcion: formulario.fechaRecepcion
          ? new Date(formulario.fechaRecepcion).toISOString()
          : undefined,
        fechaEntregaEstimada: formulario.fechaEntregaEstimada
          ? new Date(formulario.fechaEntregaEstimada).toISOString()
          : undefined,
        clienteId: cliente.id,
        clienteNombre: formulario.clienteNombre,
        clienteCelular: formulario.clienteCelular,
        equipoTipo: formulario.equipoTipo,
        equipoTipoEtiqueta: formulario.equipoTipoEtiqueta,
        equipoCategoria: formulario.equipoCategoria,
        equipoDetalle: formulario.equipoDetalle,
        marca: formulario.marca,
        modelo: formulario.modelo,
        numeroSerie: formulario.numeroSerie,
        accesorios: formulario.accesorios,
        ubicacion: formulario.ubicacion,
        ram: categoria === "COMPUTO" ? formulario.especificaciones.ram : "",
        procesador: categoria === "COMPUTO" ? formulario.especificaciones.procesador : "",
        almacenamiento:
          categoria === "COMPUTO" ? formulario.especificaciones.almacenamiento : "",
        tipoImpresora:
          categoria === "IMPRESORA" ? formulario.especificaciones.tipoImpresora : "",
        estadoConsumible:
          categoria === "IMPRESORA" ? formulario.especificaciones.estadoConsumible : "",
        observacionesEquipo: formulario.especificaciones.observacionesEquipo,
        reporteProblema: formulario.reporteProblema,
        tecnicoAsignado: formulario.tecnicoAsignado || undefined,
        usuarioId: usuario.id,
        items: itemsVenta,
      });

      if (onCreada) {
        onCreada(creada);
      } else {
        router.push(`/ordenes/${creada.id}`);
      }
    } catch (error) {
      setErrorGeneral(
        error instanceof Error ? error.message : "No se pudo registrar la recepción.",
      );
      setEnviando(false);
    }
  }

  const entregaHoy = esMismoDia(
    formulario.fechaEntregaEstimada,
    formulario.fechaRecepcion,
  );

  return {
    formulario,
    ventas,
    errores,
    errorGeneral,
    enviando,
    vinculado,
    categoria,
    buscandoCliente,
    sugerencias,
    totalVentas,
    entregaHoy,
    cambiar,
    cambiarEspecificacion,
    elegirTipoEquipo,
    vincularCliente,
    desvincularCliente,
    agregarVenta,
    actualizarVenta,
    eliminarVenta,
    enviar,
  };
}
