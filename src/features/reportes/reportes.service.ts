import { useQuery } from "@tanstack/react-query";

import { http } from "@/services/api";

/**
 * Contrato de los reportes con la API.
 *
 * Los importes viajan como `number` porque el backend ya los convirtió desde
 * `Prisma.Decimal` al serializar. Las fechas son ISO; las columnas `@db.Date`
 * se formatean con `formatFechaCalendario` y los instantes con `formatFecha`.
 */

export type AgrupacionReporte = "dia" | "semana" | "mes";

export type OrdenRankingClientes =
  | "facturacion"
  | "compras"
  | "reciente"
  | "ticket";

export type EstadoStockReporte = "agotado" | "bajo" | "ok";

export interface PeriodoReporte {
  desde: string;
  hasta: string;
  dias: number;
}

export interface PuntoSerie {
  periodo: string;
  etiqueta: string;
  total: number;
  cantidad: number;
}

export interface GrupoMonto {
  clave: string | number;
  etiqueta: string;
  cantidad: number;
  total: number;
  porcentaje: number;
}

export interface ProductoVendido {
  id: number;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  cantidad: number;
  total: number;
  comprobantes: number;
}

export interface ServicioVendido {
  id: number;
  nombre: string;
  cantidad: number;
  total: number;
  comprobantes: number;
}

/* ───────────────────────────── Resumen ───────────────────────────── */

export interface ResumenReporte {
  generadoEn: string;
  periodo: PeriodoReporte;
  kpis: {
    ventas: {
      total: number;
      cantidad: number;
      ticketPromedio: number;
      descuentos: number;
      iva: number;
    };
    egresos: { total: number; cantidad: number };
    resultado: { bruto: number; margenPorcentaje: number };
    clientes: { atendidos: number; nuevos: number };
    citas: {
      total: number;
      atendidas: number;
      canceladas: number;
      noAsistio: number;
      pendientes: number;
      tasaAsistencia: number;
    };
  };
  variacion: {
    ventas: number | null;
    cantidad: number | null;
    ticket: number | null;
  };
  serie: PuntoSerie[];
  mediosPago: GrupoMonto[];
  egresosPorTipo: GrupoMonto[];
  topProductos: ProductoVendido[];
  topServicios: ServicioVendido[];
}

/* ───────────────────────────── Ventas ───────────────────────────── */

export interface ReporteVentas {
  generadoEn: string;
  periodo: PeriodoReporte;
  agrupacion: AgrupacionReporte;
  totales: {
    total: number;
    cantidad: number;
    ticketPromedio: number;
    subtotal: number;
    descuentos: number;
    iva: number;
    iva5: number;
    iva10: number;
    exenta: number;
  };
  serie: PuntoSerie[];
  porTipoDocumento: GrupoMonto[];
  porCondicionPago: GrupoMonto[];
  porMoneda: GrupoMonto[];
  porMetodoPago: GrupoMonto[];
  porUsuario: Array<{
    id: number;
    nombre: string;
    cantidad: number;
    total: number;
    ticketPromedio: number;
    porcentaje: number;
  }>;
  topProductos: ProductoVendido[];
  topServicios: ServicioVendido[];
}

/* ───────────────────────────── Clientes ───────────────────────────── */

export interface ClienteRanking {
  id: number;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  email: string | null;
  pacientes: number;
  comprobantes: number;
  total: number;
  ticketPromedio: number;
  ultimaCompra: string | null;
  diasSinComprar: number | null;
  saldo: number;
}

export interface ClienteNuevoReporte {
  id: number;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  email: string | null;
}

export interface ClienteInactivoReporte {
  id: number;
  nombre: string;
  documento: string | null;
  telefono: string | null;
  ultimaCompra: string | null;
  diasSinComprar: number;
}

export interface ReporteClientes {
  generadoEn: string;
  periodo: PeriodoReporte;
  orden: OrdenRankingClientes;
  resumen: {
    clientesConCompras: number;
    facturacion: number;
    comprobantes: number;
    ticketPromedio: number;
    clientesNuevos: number;
    clientesSinCompras: number;
    saldoPendiente: number;
  };
  ranking: ClienteRanking[];
  nuevos: ClienteNuevoReporte[];
  inactivos: ClienteInactivoReporte[];
}

/* ───────────────────────────── Inventario ───────────────────────────── */

export interface ProductoInventario {
  id: number;
  codigo: string;
  nombre: string;
  unidadMedida: string;
  ubicacion: string | null;
  categoria: string | null;
  proveedor: string | null;
  stockSistema: number;
  stockMinimo: number;
  stockLotes: number;
  controlaLotes: boolean;
  diferencia: number;
  costo: number;
  precio: number;
  valorCosto: number;
  valorVenta: number;
  margen: number;
  margenPorcentaje: number;
  estado: EstadoStockReporte;
  vendidos: number;
  vendidoTotal: number;
  fechaVencimiento: string | null;
}

export interface VencimientoReporte {
  id: number;
  codigoLote: string;
  cantidadActual: number;
  fechaVencimiento: string;
  dias: number | null;
  vencido: boolean;
  producto: {
    id: number;
    codigo: string;
    nombre: string;
    unidadMedida: string;
  };
}

export interface ReporteInventario {
  generadoEn: string;
  periodo: PeriodoReporte;
  resumen: {
    totalProductos: number;
    mostrados: number;
    valorCosto: number;
    valorVenta: number;
    margenPotencial: number;
    unidades: number;
    agotados: number;
    bajoStock: number;
    sinMovimiento: number;
    descuadres: number;
    descuadresValor: number;
    lotesVencidos: number;
    lotesPorVencer: number;
  };
  productos: ProductoInventario[];
  criticos: ProductoInventario[];
  descuadres: ProductoInventario[];
  rotacion: ProductoInventario[];
  vencimientos: VencimientoReporte[];
}

/* ───────────────────────────── Finanzas ───────────────────────────── */

export interface ReporteFinanzas {
  generadoEn: string;
  periodo: PeriodoReporte;
  agrupacion: AgrupacionReporte;
  resumen: {
    ingresos: number;
    egresos: number;
    resultado: number;
    compras: number;
    comprasCantidad: number;
    cobrosCantidad: number;
    egresosCantidad: number;
    margenPorcentaje: number;
  };
  serie: Array<{
    periodo: string;
    etiqueta: string;
    ingresos: number;
    egresos: number;
  }>;
  cobrosPorMetodo: GrupoMonto[];
  egresosPorTipo: GrupoMonto[];
  egresosPorMetodo: GrupoMonto[];
  comprasPorProveedor: GrupoMonto[];
  arqueos: {
    cantidad: number;
    diferenciaTotal: number;
    faltantes: number;
    sobrantes: number;
    detalle: Array<{
      fecha: string;
      montoEsperado: number;
      montoContado: number;
      diferencia: number;
    }>;
  };
}

/* ───────────────────────────── Citas ───────────────────────────── */

export interface PuntoSerieCitas {
  periodo: string;
  etiqueta: string;
  total: number;
  atendidas: number;
  canceladas: number;
  noAsistio: number;
}

export interface ReporteCitas {
  generadoEn: string;
  periodo: PeriodoReporte;
  agrupacion: AgrupacionReporte;
  resumen: {
    total: number;
    atendidas: number;
    pendientes: number;
    canceladas: number;
    noAsistio: number;
    tasaAsistencia: number;
    tasaCancelacion: number;
    tasaNoAsistencia: number;
  };
  variacion: {
    total: number | null;
    atendidas: number | null;
    tasaAsistencia: number | null;
  };
  serie: PuntoSerieCitas[];
  citasPorEstado: GrupoMonto[];
  citasPorMotivo: Array<{
    id: number;
    nombre: string;
    color: string;
    cantidad: number;
  }>;
  citasPorVeterinario: Array<{
    id: number;
    nombre: string;
    total: number;
    atendidas: number;
    canceladas: number;
    noAsistio: number;
    tasaAsistencia: number;
  }>;
  citasPorDiaSemana: Array<{
    dia: number;
    etiqueta: string;
    cantidad: number;
  }>;
  citasPorHora: Array<{
    horaInicio: number;
    etiqueta: string;
    cantidad: number;
  }>;
}

/* ───────────────────────────── Atención ───────────────────────────── */

export interface ReporteAtencion {
  generadoEn: string;
  periodo: PeriodoReporte;
  resumen: {
    citas: number;
    atendidas: number;
    canceladas: number;
    noAsistio: number;
    pendientes: number;
    tasaAsistencia: number;
    consultas: number;
    pacientesAtendidos: number;
    vacunaciones: number;
  };
  citasPorEstado: GrupoMonto[];
  citasPorMotivo: Array<{
    id: number;
    nombre: string;
    color: string;
    cantidad: number;
  }>;
  porVeterinario: Array<{
    id: number;
    nombre: string;
    citas: number;
    consultas: number;
  }>;
  grooming: Array<{
    estado: string;
    cantidad: number;
    total: number;
  }>;
}

/* ───────────────────────────── Filtros y hooks ───────────────────────────── */

export interface FiltrosReporte {
  desde?: string;
  hasta?: string;
}

export interface FiltrosReporteVentas extends FiltrosReporte {
  agrupacion?: AgrupacionReporte;
}

export interface FiltrosReporteCitas extends FiltrosReporte {
  agrupacion?: AgrupacionReporte;
}

export interface FiltrosReporteClientes extends FiltrosReporte {
  limite?: number;
  orden?: OrdenRankingClientes;
  busqueda?: string;
}

export interface FiltrosReporteInventario extends FiltrosReporte {
  categoriaId?: number;
  busqueda?: string;
  soloCriticos?: boolean;
}

function construirQuery(
  parametros: Record<string, string | number | boolean | undefined>,
): string {
  const query = new URLSearchParams();

  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor === undefined || valor === "" || valor === false) continue;
    query.set(clave, String(valor));
  }

  const texto = query.toString();
  return texto ? `?${texto}` : "";
}

export function useResumenReporte(filtros: FiltrosReporte) {
  return useQuery({
    queryKey: ["reportes", "resumen", filtros],
    queryFn: () =>
      http.get<ResumenReporte>(
        `/reportes/resumen${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useReporteVentas(filtros: FiltrosReporteVentas) {
  return useQuery({
    queryKey: ["reportes", "ventas", filtros],
    queryFn: () =>
      http.get<ReporteVentas>(
        `/reportes/ventas${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
          agrupacion: filtros.agrupacion,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useReporteCitas(filtros: FiltrosReporteCitas) {
  return useQuery({
    queryKey: ["reportes", "citas", filtros],
    queryFn: () =>
      http.get<ReporteCitas>(
        `/reportes/citas${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
          agrupacion: filtros.agrupacion,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useRankingClientes(filtros: FiltrosReporteClientes) {
  return useQuery({
    queryKey: ["reportes", "clientes", filtros],
    queryFn: () =>
      http.get<ReporteClientes>(
        `/reportes/clientes${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
          limite: filtros.limite,
          orden: filtros.orden,
          busqueda: filtros.busqueda?.trim(),
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useReporteInventario(filtros: FiltrosReporteInventario) {
  return useQuery({
    queryKey: ["reportes", "inventario", filtros],
    queryFn: () =>
      http.get<ReporteInventario>(
        `/reportes/inventario${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
          categoriaId: filtros.categoriaId,
          busqueda: filtros.busqueda?.trim(),
          soloCriticos: filtros.soloCriticos,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useReporteFinanzas(filtros: FiltrosReporte) {
  return useQuery({
    queryKey: ["reportes", "finanzas", filtros],
    queryFn: () =>
      http.get<ReporteFinanzas>(
        `/reportes/finanzas${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

export function useReporteAtencion(filtros: FiltrosReporte) {
  return useQuery({
    queryKey: ["reportes", "atencion", filtros],
    queryFn: () =>
      http.get<ReporteAtencion>(
        `/reportes/atencion${construirQuery({
          desde: filtros.desde,
          hasta: filtros.hasta,
        })}`,
      ),
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}
