import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/services/api";
import type {
  EstadoPromocion,
  Promocion,
  Producto,
  RespuestaPaginada,
  Servicio,
} from "@/types/dominio";

export type { EstadoPromocion, Promocion } from "@/types/dominio";

export const PROMOCIONES_POR_PAGINA = 5;

export interface PromocionItemPayload {
  productoId?: number;
  servicioId?: number;
  descripcion?: string;
  cantidad: number;
}

export interface PromocionPayload {
  codigo: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  porcentajeIva: number;
  vigenteDesde: string;
  vigenteHasta?: string;
  activo?: boolean;
  items: PromocionItemPayload[];
}

export interface PromocionResumen {
  total: number;
  activas: number;
  programadas: number;
  vencidas: number;
  inactivas: number;
}

export interface PromocionFiltros {
  busqueda?: string;
  pagina?: number;
  estado?: EstadoPromocion;
  soloVigentes?: boolean;
  incluirInactivos?: boolean;
  ordenarPor?: "nombre" | "codigo" | "precio" | "vigenteDesde" | "creadoEn";
  direccion?: "asc" | "desc";
}

function construirQuery(filtros: PromocionFiltros): string {
  const {
    busqueda = "",
    pagina = 1,
    estado,
    soloVigentes,
    incluirInactivos,
    ordenarPor = "nombre",
    direccion = "asc",
  } = filtros;

  const query = new URLSearchParams({
    pagina: String(pagina),
    porPagina: String(PROMOCIONES_POR_PAGINA),
    ordenarPor,
    direccion,
  });

  if (busqueda.trim()) query.set("busqueda", busqueda.trim());
  if (estado) query.set("estado", estado);
  if (soloVigentes) query.set("soloVigentes", "true");
  if (incluirInactivos) query.set("incluirInactivos", "true");

  return query.toString();
}

export function usePromociones(filtros: PromocionFiltros = {}) {
  return useQuery({
    queryKey: ["promociones", filtros],
    queryFn: () =>
      http.get<RespuestaPaginada<Promocion>>(
        `/promociones?${construirQuery(filtros)}`,
      ),
    placeholderData: (anterior) => anterior,
  });
}

export function usePromocionResumen() {
  return useQuery({
    queryKey: ["promociones", "resumen"],
    queryFn: () => http.get<PromocionResumen>("/promociones/resumen"),
  });
}

export function usePromocionDetalle(id?: number) {
  return useQuery({
    queryKey: ["promociones", "detalle", id],
    queryFn: () => {
      if (id === undefined) {
        throw new Error("Se necesita el identificador de la promoción.");
      }
      return http.get<Promocion>(`/promociones/${id}`);
    },
    enabled: id !== undefined,
  });
}

/**
 * Búsqueda de promociones para la factura de ventas.
 *
 * Sólo devuelve las activas y vigentes: una promoción vencida no debe
 * aparecer como sugerencia, aunque se pueda consultar en su propia pantalla.
 */
export function useBuscarPromocionesVenta(
  termino: string,
  activo = true,
  porPagina = 5,
) {
  return useQuery({
    queryKey: ["promociones", "buscar-venta", termino, porPagina],
    queryFn: () => {
      const query = new URLSearchParams({
        busqueda: termino.trim(),
        porPagina: String(porPagina),
        ordenarPor: "nombre",
        direccion: "asc",
        soloVigentes: "true",
      });

      return http.get<RespuestaPaginada<Promocion>>(
        `/promociones?${query.toString()}`,
      );
    },
    enabled: activo && termino.trim().length > 1,
    staleTime: 15_000,
  });
}

/** Resolución exacta por SKU, para el lector de código de barras. */
export async function buscarPromocionPorCodigoVenta(
  codigo: string,
): Promise<Promocion | null> {
  const normalizado = codigo.trim().toUpperCase();
  if (!normalizado) return null;

  const query = new URLSearchParams({ codigo: normalizado });
  const respuesta = await http.get<{ promocion: Promocion | null }>(
    `/promociones/por-codigo?${query.toString()}`,
  );

  return respuesta.promocion ?? null;
}

/** Búsqueda de productos para armar la promoción. */
export function useBuscarProductosPromocion(
  termino: string,
  activo = true,
  porPagina = 5,
) {
  return useQuery({
    queryKey: ["productos", "buscar-promocion", termino, porPagina],
    queryFn: () => {
      const query = new URLSearchParams({
        busqueda: termino.trim(),
        porPagina: String(porPagina),
        ordenarPor: "nombre",
        direccion: "asc",
      });

      return http.get<RespuestaPaginada<Producto>>(
        `/productos?${query.toString()}`,
      );
    },
    enabled: activo && termino.trim().length > 1,
    staleTime: 15_000,
  });
}

/** Búsqueda de servicios para armar la promoción. */
export function useBuscarServiciosPromocion(
  termino: string,
  activo = true,
  porPagina = 5,
) {
  return useQuery({
    queryKey: ["servicios", "buscar-promocion", termino, porPagina],
    queryFn: () => {
      const query = new URLSearchParams({
        porPagina: String(porPagina),
        ordenarPor: "nombre",
        direccion: "asc",
      });
      if (termino.trim()) query.set("busqueda", termino.trim());

      return http.get<RespuestaPaginada<Servicio>>(
        `/servicios?${query.toString()}`,
      );
    },
    enabled: activo,
    staleTime: 15_000,
  });
}

export function useCrearPromocion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: PromocionPayload) =>
      http.post<Promocion>("/promociones", datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["promociones"] });
    },
  });
}

export function useActualizarPromocion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: PromocionPayload }) =>
      http.put<Promocion>(`/promociones/${id}`, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["promociones"] });
    },
  });
}

export function useDesactivarPromocion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      http.delete<{ mensaje: string }>(`/promociones/${id}`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["promociones"] });
    },
  });
}

export function useReactivarPromocion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      http.post<{ mensaje: string }>(`/promociones/${id}/reactivar`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["promociones"] });
    },
  });
}
