import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/services/api";
import type {
  EstadoHospedaje,
  Hospedaje,
  HospedajeCuidado,
  HospedajeDetalle,
  Paciente,
  RespuestaPaginada,
  TipoCuidadoHospedaje,
  TipoHospedaje,
} from "@/types/dominio";

export const HOSPEDAJE_POR_PAGINA = 5;

export interface PacienteHospedaje {
  id: number;
  nombre: string;
  sexo?: Paciente["sexo"];
  pesoKg?: Paciente["pesoKg"];
  fotoUrl?: string | null;
  alergias?: string | null;
  notas?: string | null;
  especie?: Paciente["especie"];
  cliente?: Paciente["cliente"];
}

export interface ResponsableHospedaje {
  id: number;
  nombre: string;
  apellido: string;
  especialidad: string | null;
  rol: { nombre: string };
}

export interface HospedajeResumen {
  internados: number;
  enObservacion: number;
  activos: number;
  altasHoy: number;
  ingresosMes: number;
  cuidadosHoy: number;
  totalEstimadoActivos: number;
}

export interface HospedajeFiltros {
  busqueda: string;
  pagina: number;
  estado?: EstadoHospedaje;
  tipo?: TipoHospedaje;
  veterinarioId?: number;
  soloActivos?: boolean;
  desde?: string;
  hasta?: string;
}

export interface HospedajeFormData {
  pacienteId: number;
  veterinarioId: number | null;
  tipo: TipoHospedaje;
  estado?: "internado" | "observacion";
  motivo: string;
  diagnostico: string | null;
  fechaIngreso: string;
  altaPrevista: string | null;
  jaula: string | null;
  sector: string | null;
  requiereAislamiento: boolean;
  pesoIngresoKg: number | null;
  temperaturaIngreso: number | null;
  tarifaDiaria: number | null;
  contactoEmergenciaNombre: string | null;
  contactoEmergenciaTelefono: string | null;
  autorizaRetiro: string | null;
  pertenencias: string | null;
  indicaciones: string | null;
  observaciones: string | null;
}

/** En la edición no se mueve el paciente ni se cambia el estado de golpe. */
export type HospedajeActualizacion = Omit<
  HospedajeFormData,
  "pacienteId" | "estado"
>;

export interface CuidadoFormData {
  tipo: TipoCuidadoHospedaje;
  fecha?: string;
  pesoKg: number | null;
  temperatura: number | null;
  frecuenciaCardiaca: number | null;
  frecuenciaRespiratoria: number | null;
  estadoAnimo: string | null;
  descripcion: string | null;
}

export const ESTADOS_HOSPEDAJE: {
  valor: EstadoHospedaje;
  etiqueta: string;
  color: string;
  activo: boolean;
}[] = [
  { valor: "internado", etiqueta: "Internado", color: "blue", activo: true },
  {
    valor: "observacion",
    etiqueta: "En observación",
    color: "orange",
    activo: true,
  },
  { valor: "alta", etiqueta: "Con alta", color: "green", activo: false },
  { valor: "fallecido", etiqueta: "Fallecido", color: "gray", activo: false },
  { valor: "cancelado", etiqueta: "Cancelado", color: "gray", activo: false },
];

export const TIPOS_HOSPEDAJE: {
  valor: TipoHospedaje;
  etiqueta: string;
}[] = [
  { valor: "cirugia", etiqueta: "Postquirúrgico" },
  { valor: "tratamiento", etiqueta: "Tratamiento" },
  { valor: "hospedaje", etiqueta: "Hospedaje" },
  { valor: "observacion", etiqueta: "Observación" },
  { valor: "otro", etiqueta: "Otro" },
];

export const TIPOS_CUIDADO: {
  valor: TipoCuidadoHospedaje;
  etiqueta: string;
}[] = [
  { valor: "control", etiqueta: "Control" },
  { valor: "alimentacion", etiqueta: "Alimentación" },
  { valor: "medicacion", etiqueta: "Medicación" },
  { valor: "eliminacion", etiqueta: "Eliminación" },
  { valor: "nota", etiqueta: "Nota" },
];

export function etiquetaEstadoHospedaje(estado: EstadoHospedaje) {
  return (
    ESTADOS_HOSPEDAJE.find((item) => item.valor === estado)?.etiqueta ?? estado
  );
}

export function colorEstadoHospedaje(estado: EstadoHospedaje) {
  return ESTADOS_HOSPEDAJE.find((item) => item.valor === estado)?.color ?? "gray";
}

export function etiquetaTipoHospedaje(tipo: TipoHospedaje) {
  return TIPOS_HOSPEDAJE.find((item) => item.valor === tipo)?.etiqueta ?? tipo;
}

export function etiquetaTipoCuidado(tipo: TipoCuidadoHospedaje) {
  return TIPOS_CUIDADO.find((item) => item.valor === tipo)?.etiqueta ?? tipo;
}

/** Días visibles de la estadía; sirve para la vista previa del formulario. */
export function diasEstimados(
  fechaIngreso: string,
  altaPrevista?: string | null,
): number {
  const inicio = new Date(fechaIngreso).getTime();
  const fin = altaPrevista
    ? new Date(`${altaPrevista.slice(0, 10)}T23:59:59`).getTime()
    : Date.now();

  if (!Number.isFinite(inicio) || !Number.isFinite(fin) || fin < inicio) {
    return 0;
  }

  return Math.max(1, Math.ceil((fin - inicio) / 86_400_000));
}

function construirQuery(filtros: HospedajeFiltros) {
  const query = new URLSearchParams({
    pagina: String(filtros.pagina),
    porPagina: String(HOSPEDAJE_POR_PAGINA),
  });

  if (filtros.busqueda.trim()) query.set("busqueda", filtros.busqueda.trim());
  if (filtros.estado) query.set("estado", filtros.estado);
  if (filtros.tipo) query.set("tipo", filtros.tipo);
  if (filtros.veterinarioId) {
    query.set("veterinarioId", String(filtros.veterinarioId));
  }
  if (filtros.soloActivos) query.set("soloActivos", "true");
  if (filtros.desde) query.set("desde", filtros.desde);
  if (filtros.hasta) query.set("hasta", filtros.hasta);

  return query.toString();
}

export function useHospedajes(filtros: HospedajeFiltros) {
  return useQuery({
    queryKey: ["hospedaje", "listado", filtros],
    queryFn: () =>
      http.get<RespuestaPaginada<Hospedaje>>(
        `/hospedaje?${construirQuery(filtros)}`,
      ),
    placeholderData: (anterior) => anterior,
  });
}

export function useHospedajeResumen() {
  return useQuery({
    queryKey: ["hospedaje", "resumen"],
    queryFn: () => http.get<HospedajeResumen>("/hospedaje/resumen"),
    staleTime: 30_000,
  });
}

export function useHospedajeDetalle(id?: number) {
  return useQuery({
    queryKey: ["hospedaje", "detalle", id],
    queryFn: () => {
      if (id === undefined) {
        throw new Error("Se necesita el identificador del hospedaje.");
      }
      return http.get<HospedajeDetalle>(`/hospedaje/${id}`);
    },
    enabled: id !== undefined,
  });
}

export function useResponsablesHospedaje() {
  return useQuery({
    queryKey: ["hospedaje", "responsables"],
    queryFn: () => http.get<ResponsableHospedaje[]>("/hospedaje/responsables"),
    staleTime: 5 * 60_000,
  });
}

export function useBuscarPacientesHospedaje(termino: string) {
  return useQuery({
    queryKey: ["hospedaje", "pacientes", termino],
    queryFn: () => {
      const query = new URLSearchParams({ q: termino.trim() });
      return http.get<PacienteHospedaje[]>(
        `/hospedaje/pacientes?${query.toString()}`,
      );
    },
    enabled: termino.trim().length >= 2,
    staleTime: 15_000,
  });
}

function invalidarHospedaje(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["hospedaje"] });
  // El panel muestra pacientes internados y la agenda puede reflejar el alta.
  void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  void queryClient.invalidateQueries({ queryKey: ["agenda"] });
}

export function useCrearHospedaje() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: HospedajeFormData) =>
      http.post<Hospedaje>("/hospedaje", datos),
    onSuccess: () => invalidarHospedaje(queryClient),
  });
}

export function useActualizarHospedaje() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      datos,
    }: {
      id: number;
      datos: HospedajeActualizacion;
    }) => http.patch<Hospedaje>(`/hospedaje/${id}`, datos),
    onSuccess: () => invalidarHospedaje(queryClient),
  });
}

export function useCambiarEstadoHospedaje() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      estado,
    }: {
      id: number;
      estado: "internado" | "observacion" | "cancelado";
    }) => http.patch<Hospedaje>(`/hospedaje/${id}/estado`, { estado }),
    onSuccess: () => invalidarHospedaje(queryClient),
  });
}

export interface AltaHospedajeData {
  estado: "alta" | "fallecido";
  fechaAlta?: string;
  motivoAlta: string | null;
  indicacionesAlta: string | null;
}

export function useDarAltaHospedaje() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: AltaHospedajeData }) =>
      http.post<Hospedaje>(`/hospedaje/${id}/alta`, datos),
    onSuccess: () => invalidarHospedaje(queryClient),
  });
}

export function useRegistrarCuidado(hospedajeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: CuidadoFormData) =>
      http.post<HospedajeCuidado>(
        `/hospedaje/${hospedajeId}/cuidados`,
        datos,
      ),
    onSuccess: () => invalidarHospedaje(queryClient),
  });
}
