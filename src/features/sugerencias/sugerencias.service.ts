import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/services/api";
import type { RespuestaPaginada } from "@/types/dominio";

/**
 * Contrato del canal de sugerencias del tenant.
 *
 * Cualquier usuario autenticado puede escribir y ver sus propios mensajes.
 * La bandeja completa es exclusiva del SuperAdmin y vive en
 * `features/admin/admin-sugerencias.service.ts`.
 */

export const SUGERENCIAS_POR_PAGINA = 5;

export type TipoSugerencia = "sugerencia" | "mejora" | "problema" | "otro";

export type EstadoSugerencia =
  | "nueva"
  | "leida"
  | "respondida"
  | "archivada";

export interface Sugerencia {
  id: number;
  tipo: TipoSugerencia;
  asunto: string;
  mensaje: string;
  estado: EstadoSugerencia;
  respuesta: string | null;
  respondidaEn: string | null;
  creadoEn: string;
}

export interface CrearSugerenciaPayload {
  tipo: TipoSugerencia;
  asunto: string;
  mensaje: string;
}

export interface RespuestaCrearSugerencia {
  mensaje: string;
  sugerencia: Pick<
    Sugerencia,
    "id" | "tipo" | "asunto" | "mensaje" | "estado" | "creadoEn"
  >;
}

export interface FiltrosMisSugerencias {
  busqueda: string;
  pagina: number;
}

export function useCrearSugerencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CrearSugerenciaPayload) =>
      http.post<RespuestaCrearSugerencia>("/sugerencias", payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["sugerencias", "mias"],
      });
      // El panel global del SuperAdmin muestra el contador de nuevas.
      void queryClient.invalidateQueries({
        queryKey: ["admin", "sugerencias"],
      });
    },
  });
}

export function useMisSugerencias({ busqueda, pagina }: FiltrosMisSugerencias) {
  return useQuery({
    queryKey: ["sugerencias", "mias", { busqueda, pagina }],
    queryFn: () => {
      const query = new URLSearchParams({
        pagina: String(pagina),
        porPagina: String(SUGERENCIAS_POR_PAGINA),
      });

      const texto = busqueda.trim();

      if (texto) {
        query.set("busqueda", texto);
      }

      return http.get<RespuestaPaginada<Sugerencia>>(
        `/sugerencias/mias?${query.toString()}`,
      );
    },
    placeholderData: (anterior) => anterior,
    staleTime: 15_000,
  });
}
