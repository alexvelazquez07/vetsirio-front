import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  EstadoSugerencia,
  TipoSugerencia,
} from "@/features/sugerencias/sugerencias.service";
import { http } from "@/services/api";
import type { RespuestaPaginada } from "@/types/dominio";

/**
 * Contrato de la bandeja de sugerencias del SuperAdmin.
 *
 * Es la vista que cruza veterinarias: sólo la consume el Panel global, cuyas
 * rutas están protegidas con `@SoloSuperAdmin` en el backend.
 */

export const SUGERENCIAS_ADMIN_POR_PAGINA = 5;

export interface AutorSugerenciaAdmin {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
}

export interface SugerenciaAdmin {
  id: number;
  veterinariaId: number;
  usuarioId: number;
  tipo: TipoSugerencia;
  asunto: string;
  mensaje: string;
  estado: EstadoSugerencia;
  leidaEn: string | null;
  respuesta: string | null;
  respondidaEn: string | null;
  respondidaPor: number | null;
  creadoEn: string;
  veterinaria: {
    id: number;
    nombreComercial: string;
    ruc: string;
  };
  autor: AutorSugerenciaAdmin;
  respondidaPorUsuario: {
    nombre: string;
    apellido: string;
  } | null;
}

export interface ResumenSugerenciasAdmin {
  totalNuevas: number;
  porVeterinaria: Array<{
    veterinariaId: number;
    nuevas: number;
    ultimaEn: string | null;
  }>;
}

export interface FiltrosSugerenciasAdmin {
  estado: EstadoSugerencia | "todas";
  busqueda: string;
  pagina: number;
  veterinariaId?: number | null;
}

export interface ActualizarSugerenciaPayload {
  id: number;
  estado?: EstadoSugerencia;
  respuesta?: string;
}

export interface RespuestaActualizarSugerencia {
  mensaje: string;
  sugerencia: {
    id: number;
    estado: EstadoSugerencia;
    respuesta: string | null;
    respondidaEn: string | null;
  };
}

/** Contadores de nuevas por veterinaria, para las columnas de alerta. */
export function useResumenSugerencias() {
  return useQuery({
    queryKey: ["admin", "sugerencias", "resumen"],
    queryFn: () =>
      http.get<ResumenSugerenciasAdmin>("/admin/sugerencias/resumen"),
    staleTime: 15_000,
    // La alerta del panel tiene que alcanzar sin recargar la página.
    refetchInterval: 30_000,
  });
}

export function useSugerenciasAdmin(filtros: FiltrosSugerenciasAdmin) {
  return useQuery({
    queryKey: ["admin", "sugerencias", filtros],
    queryFn: () => {
      const query = new URLSearchParams({
        estado: filtros.estado,
        pagina: String(filtros.pagina),
        porPagina: String(SUGERENCIAS_ADMIN_POR_PAGINA),
      });

      const busqueda = filtros.busqueda.trim();

      if (busqueda) {
        query.set("busqueda", busqueda);
      }

      if (filtros.veterinariaId) {
        query.set("veterinariaId", String(filtros.veterinariaId));
      }

      return http.get<RespuestaPaginada<SugerenciaAdmin>>(
        `/admin/sugerencias?${query.toString()}`,
      );
    },
    placeholderData: (anterior) => anterior,
    staleTime: 15_000,
  });
}

/**
 * Marca leída/archivada o responde una sugerencia.
 *
 * Cualquier cambio invalida la bandeja y el resumen: la alerta del panel tiene
 * que bajar en el mismo instante en que el SuperAdmin atiende el mensaje.
 */
export function useActualizarSugerencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, estado, respuesta }: ActualizarSugerenciaPayload) =>
      http.patch<RespuestaActualizarSugerencia>(`/admin/sugerencias/${id}`, {
        estado,
        respuesta,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["admin", "sugerencias"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "solicitudes"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["admin", "veterinarias"],
      });
    },
  });
}
