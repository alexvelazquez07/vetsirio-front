import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { http } from "@/services/api";

export type EstadoCita =
  | "pendiente"
  | "confirmada"
  | "en_curso"
  | "atendida"
  | "cancelada"
  | "no_asistio";

export interface VeterinarioAgenda {
  id: number;
  nombre: string;
  apellido: string;
  especialidad: string | null;
  colorAgenda: string | null;
}

export interface PacienteAgenda {
  id: number;
  nombre: string;
  fotoUrl: string | null;
  especie: { nombre: string; icono: string | null } | null;
  cliente: {
    id: number;
    nombres: string | null;
    apellidos: string | null;
    razonSocial: string | null;
    telefono: string | null;
    whatsapp: string | null;
  } | null;
}

export interface CitaAgenda {
  id: number;
  pacienteId: number;
  veterinarioId: number | null;
  fechaInicio: string;
  fechaFin: string;
  estado: EstadoCita;
  motivo: string;
  whatsapp: string | null;
  motivoCitaId: number | null;
  motivoCita: MotivoCitaAgenda | null;
  notas: string | null;
  paciente: PacienteAgenda;
  veterinario: VeterinarioAgenda | null;
  // Traslado de la mascota
  trasladoIda: ModoTrasladoCita;
  trasladoVuelta: ModoTrasladoCita;
  trasladoDireccion: string | null;
  trasladoReferencia: string | null;
  trasladoHoraRecogida: string | null;
  trasladoHoraRetiro: string | null;
  trasladoPersonalRecogidaId: number | null;
  trasladoPersonalRetiroId: number | null;
  estadoRecogida: EstadoTrasladoCita;
  estadoRetiro: EstadoTrasladoCita;
  recogidaEn: string | null;
  retiradaEn: string | null;
  listoEn: string | null;
  trasladoPersonalRecogida: PersonaTrasladoAgenda | null;
  trasladoPersonalRetiro: PersonaTrasladoAgenda | null;
}

export type ModoTrasladoCita = "cliente" | "veterinaria";
export type EstadoTrasladoCita =
  | "no_aplica"
  | "pendiente"
  | "en_camino"
  | "completado";

export interface PersonaTrasladoAgenda {
  id: number;
  nombre: string;
  apellido: string;
}

export interface PersonalTrasladoAgenda extends PersonaTrasladoAgenda {
  especialidad: string | null;
  rol: { nombre: string } | null;
}

export interface MotivoCitaAgenda {
  id: number;
  nombre: string;
  color: string;
  activo: boolean;
  predeterminado: boolean;
}

/**
 * Alta rápida de dueño y mascota desde la agenda.
 *
 * Permite agendar a alguien que todavía no está en el sistema sin obligar a
 * pasar antes por la ficha de clientes. El backend crea cliente y paciente en
 * la misma transacción que la cita.
 */
export interface PacienteNuevoCita {
  nombre: string;
  especieId: number;
  cliente: {
    nombres: string;
    apellidos?: string | null;
    whatsapp: string;
  };
}

/**
 * Plan de traslado que viaja con la cita.
 *
 * `ida` dice cómo llega la mascota al local y `vuelta` cómo se retira. Cuando
 * alguno de los tramos lo hace la veterinaria, `direccion` es obligatoria.
 */
export interface DatosTrasladoCita {
  ida: ModoTrasladoCita;
  vuelta: ModoTrasladoCita;
  direccion: string | null;
  referencia: string | null;
  horaRecogida: string | null;
  horaRetiro: string | null;
  personalRecogidaId: number | null;
  personalRetiroId: number | null;
}

export interface DatosCita {
  pacienteId?: number | null;
  nuevoPaciente?: PacienteNuevoCita | null;
  motivoCitaId: number;
  whatsapp: string | null;
  veterinarioId: number | null;
  fechaInicio: string;
  fechaFin: string;
  notas: string | null;
  traslado?: DatosTrasladoCita;
}

export interface DatosMotivoCita {
  nombre: string;
  color: string;
}

export function useMotivosAgenda() {
  return useQuery({
    queryKey: ["agenda", "motivos"],
    queryFn: () => http.get<MotivoCitaAgenda[]>("/citas/motivos"),
    staleTime: 60_000,
  });
}

export function useCrearMotivoAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosMotivoCita) =>
      http.post<MotivoCitaAgenda>("/citas/motivos", datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda", "motivos"] });
    },
  });
}

export function useActualizarMotivoAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      datos,
    }: {
      id: number;
      datos: Partial<DatosMotivoCita>;
    }) => http.patch<MotivoCitaAgenda>(`/citas/motivos/${id}`, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda", "motivos"] });
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
    },
  });
}

export function useCambiarEstadoMotivoAgenda() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      http.patch<MotivoCitaAgenda>(`/citas/motivos/${id}/estado`, { activo }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda", "motivos"] });
    },
  });
}

export function rangoDiaActualAgenda(ahora: Date | number = Date.now()) {
  const fechaActual = typeof ahora === "number" ? new Date(ahora) : ahora;
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Asuncion",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fechaActual);
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  const hoy = `${valor("year")}-${valor("month")}-${valor("day")}`;
  const [anio, mes, dia] = hoy.split("-").map(Number);
  const manana = new Date(Date.UTC(anio, mes - 1, dia + 1, 12))
    .toISOString()
    .slice(0, 10);
  return {
    desde: new Date(`${hoy}T00:00:00-03:00`).toISOString(),
    hasta: new Date(`${manana}T00:00:00-03:00`).toISOString(),
  };
}

export function fechaCortaAgenda(timestamp: number) {
  return new Intl.DateTimeFormat("es-PY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Asuncion",
  }).format(timestamp);
}

export function horaActualAgenda(timestamp: number) {
  return Number(
    new Intl.DateTimeFormat("es-PY", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "America/Asuncion",
    }).format(timestamp),
  );
}

export function useCitasAgenda(
  desde: string,
  hasta: string,
  veterinarioId?: number,
  enabled = true,
) {
  return useQuery({
    queryKey: ["agenda", { desde, hasta, veterinarioId }],
    queryFn: () => {
      const params = new URLSearchParams({ desde, hasta });
      if (veterinarioId) params.set("veterinarioId", String(veterinarioId));
      return http.get<CitaAgenda[]>(`/citas?${params.toString()}`);
    },
    enabled,
  });
}

export function useVeterinariosAgenda() {
  return useQuery({
    queryKey: ["agenda", "veterinarios"],
    queryFn: () => http.get<VeterinarioAgenda[]>("/citas/veterinarios"),
    staleTime: 5 * 60_000,
  });
}

export function useBuscarPacientesAgenda(termino: string, activo = true) {
  return useQuery({
    queryKey: ["agenda", "pacientes", termino],
    queryFn: () =>
      http.get<PacienteAgenda[]>(
        `/citas/pacientes?q=${encodeURIComponent(termino.trim())}`,
      ),
    enabled: termino.trim().length >= 2 && activo,
    staleTime: 15_000,
  });
}

export function useCrearCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: DatosCita) => http.post<CitaAgenda>("/citas", datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
      void queryClient.invalidateQueries({ queryKey: ["grooming"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      // La cita puede haber creado un cliente y una mascota nuevos.
      void queryClient.invalidateQueries({ queryKey: ["clientes"] });
      void queryClient.invalidateQueries({ queryKey: ["pacientes"] });
    },
  });
}

export function useActualizarCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: DatosCita }) =>
      http.patch<CitaAgenda>(`/citas/${id}`, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
      void queryClient.invalidateQueries({ queryKey: ["grooming"] });
    },
  });
}

export function useActualizarEstadoCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      estado,
    }: {
      id: number;
      estado: Exclude<EstadoCita, "cancelada">;
    }) => http.patch<CitaAgenda>(`/citas/${id}/estado`, { estado }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
      void queryClient.invalidateQueries({ queryKey: ["grooming"] });
    },
  });
}

export function useCancelarCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      http.post<CitaAgenda>(`/citas/${id}/cancelar`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
      void queryClient.invalidateQueries({ queryKey: ["grooming"] });
    },
  });
}

export function usePersonalTrasladoAgenda() {
  return useQuery({
    queryKey: ["agenda", "personal"],
    queryFn: () => http.get<PersonalTrasladoAgenda[]>("/citas/personal"),
    staleTime: 5 * 60_000,
  });
}

export function useActualizarTrasladoCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      datos,
    }: {
      id: number;
      datos: Partial<DatosTrasladoCita>;
    }) => http.patch<CitaAgenda>(`/citas/${id}/traslado`, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
    },
  });
}

export function useActualizarEstadoTrasladoCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      tramo,
      estado,
    }: {
      id: number;
      tramo: "recogida" | "retiro";
      estado: Exclude<EstadoTrasladoCita, "no_aplica">;
    }) =>
      http.patch<CitaAgenda>(`/citas/${id}/traslado/estado`, {
        tramo,
        estado,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
    },
  });
}

export function useMarcarListaCita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, listo }: { id: number; listo: boolean }) =>
      http.patch<CitaAgenda>(`/citas/${id}/lista`, { listo }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["agenda"] });
    },
  });
}

/** La atención de la cita ya arrancó (en curso o finalizada). */
export function atencionIniciadaCita(cita: CitaAgenda) {
  return cita.estado === "en_curso" || cita.estado === "atendida";
}

/**
 * La mascota está lista para retirar cuando la cita ya fue atendida y además
 * se marcó la lista para avisar que se puede retirar o entregar.
 */
export function citaListaParaRetirar(cita: CitaAgenda) {
  return cita.estado === "atendida" && cita.listoEn !== null;
}

/** La mascota ya está lista pero todavía nadie se la llevó. */
export function retiroPendienteCita(cita: CitaAgenda) {
  return (
    citaListaParaRetirar(cita) &&
    cita.estadoRetiro !== "completado" &&
    cita.estado !== "cancelada" &&
    cita.estado !== "no_asistio"
  );
}

/** El dueño trajo a la mascota y ya quedó recepcionada en el local. */
export function recepcionCompletadaCita(cita: CitaAgenda) {
  return cita.trasladoIda === "cliente" && atencionIniciadaCita(cita);
}

/** La veterinaria tenía que buscar a la mascota y ya la recogió. */
export function recogidaCompletadaCita(cita: CitaAgenda) {
  return (
    cita.trasladoIda === "veterinaria" &&
    cita.estadoRecogida === "completado" &&
    cita.estado !== "cancelada" &&
    cita.estado !== "no_asistio"
  );
}

/** La mascota ya se retiró o la veterinaria terminó de entregarla. */
export function retiroCompletadoCita(cita: CitaAgenda) {
  return (
    cita.estadoRetiro === "completado" &&
    cita.estado !== "cancelada" &&
    cita.estado !== "no_asistio"
  );
}

/** Etiqueta del retiro completado según quién trasladó a la mascota. */
export function etiquetaRetiroCompletado(cita: CitaAgenda) {
  return cita.trasladoVuelta === "veterinaria"
    ? "Enviada por chofer"
    : "Retirada";
}

/** La veterinaria tiene que ir a buscar a la mascota y todavía no lo hizo. */
export function recogidaPendienteCita(cita: CitaAgenda) {
  return (
    cita.trasladoIda === "veterinaria" &&
    cita.estadoRecogida !== "completado" &&
    cita.estadoRecogida !== "no_aplica" &&
    cita.estado !== "cancelada" &&
    cita.estado !== "no_asistio"
  );
}
