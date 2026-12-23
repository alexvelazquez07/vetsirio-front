import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http, urlDeArchivo } from "@/services/api";
import type {
  RespuestaCandidatosSorteo,
  RespuestaPaginada,
  SorteoHistorial,
  SorteoRealizado,
} from "@/types/dominio";

export type {
  CandidatoSorteo,
  ParticipanteSorteo,
  SorteoHistorial,
  SorteoRealizado,
} from "@/types/dominio";

export const SORTEOS_POR_PAGINA = 5;
export const SORTEO_MAX_PARTICIPANTES = 40;

export type OrdenCandidatosSorteo = "asistencia" | "nombre";

export const urlFotoPaciente = urlDeArchivo;

export interface SorteoPayload {
  premio: string;
  descripcionPremio?: string | null;
  participantesIds: number[];
}

export function useCandidatosSorteo({
  busqueda,
  ordenarPor,
}: {
  busqueda: string;
  ordenarPor: OrdenCandidatosSorteo;
}) {
  return useQuery({
    queryKey: ["sorteos", "candidatos", { busqueda, ordenarPor }],
    queryFn: () => {
      const query = new URLSearchParams({
        ordenarPor,
        limite: "80",
      });
      if (busqueda.trim()) query.set("busqueda", busqueda.trim());

      return http.get<RespuestaCandidatosSorteo>(
        `/sorteos/candidatos?${query.toString()}`,
      );
    },
    placeholderData: (anterior) => anterior,
  });
}

export function useRealizarSorteo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SorteoPayload) =>
      http.post<SorteoRealizado>("/sorteos", payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["sorteos", "historial"] });
    },
  });
}

export function useHistorialSorteos({
  busqueda,
  pagina,
}: {
  busqueda: string;
  pagina: number;
}) {
  return useQuery({
    queryKey: ["sorteos", "historial", { busqueda, pagina }],
    queryFn: () => {
      const query = new URLSearchParams({
        pagina: String(pagina),
        porPagina: String(SORTEOS_POR_PAGINA),
      });
      if (busqueda.trim()) query.set("busqueda", busqueda.trim());

      return http.get<RespuestaPaginada<SorteoHistorial>>(
        `/sorteos/historial?${query.toString()}`,
      );
    },
    placeholderData: (anterior) => anterior,
  });
}
