import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Input,
  Select,
  Skeleton,
  Spinner,
  Text,
  Textarea,
  chakra,
  createListCollection,
} from "@chakra-ui/react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Car,
  Check,
  Clock3,
  PackageCheck,
  Pencil,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Stethoscope,
  Trash2,
  Truck,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { FormDialog } from "@/components/data/FormDialog";
import { AvatarMascota } from "@/components/data/FotoMascota";
import { useBusquedaDiferida } from "@/components/data/Paginacion";
import {
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { toaster } from "@/components/ui/toaster";
import { PageHeader, Panel } from "@/components/layout/PageHeader";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import { useEspeciesPaciente } from "@/features/patients/patients.service";
import { formatHora } from "@/lib/formato";
import { DetalleTrasladoCita, FormularioTraslado } from "./TrasladoCita";
import {
  etiquetaRetiroCompletado,
  recepcionCompletadaCita,
  recogidaCompletadaCita,
  recogidaPendienteCita,
  retiroCompletadoCita,
  retiroPendienteCita,
  useActualizarCita,
  useActualizarEstadoCita,
  useActualizarEstadoTrasladoCita,
  useActualizarMotivoAgenda,
  useActualizarTrasladoCita,
  useCambiarEstadoMotivoAgenda,
  useCrearMotivoAgenda,
  useMarcarListaCita,
  useMotivosAgenda,
  useBuscarPacientesAgenda,
  useCancelarCita,
  useCitasAgenda,
  useCrearCita,
  usePersonalTrasladoAgenda,
  useVeterinariosAgenda,
} from "./agenda.service";
import type {
  CitaAgenda,
  DatosCita,
  DatosMotivoCita,
  DatosTrasladoCita,
  EstadoCita,
  EstadoTrasladoCita,
  ModoTrasladoCita,
  MotivoCitaAgenda,
  PacienteAgenda,
  PacienteNuevoCita,
  PersonalTrasladoAgenda,
  VeterinarioAgenda,
} from "./agenda.service";

type VistaAgenda = "dia" | "semana" | "mes";

const ZONA_AGENDA = "America/Asuncion";
const ALTURA_HORA = 68;
const ESTADOS: Record<
  EstadoCita,
  { etiqueta: string; corta: string; tono: string }
> = {
  pendiente: { etiqueta: "Pendiente", corta: "Pend.", tono: "warning" },
  confirmada: { etiqueta: "Confirmada", corta: "Conf.", tono: "success" },
  en_curso: { etiqueta: "En curso", corta: "Curso", tono: "info" },
  atendida: { etiqueta: "Atendida", corta: "Atend.", tono: "brand" },
  cancelada: { etiqueta: "Cancelada", corta: "Cancel.", tono: "danger" },
  no_asistio: { etiqueta: "No asistió", corta: "Inasist.", tono: "gray" },
};

const ETIQUETAS_TRASLADO: Record<EstadoTrasladoCita, string> = {
  no_aplica: "No aplica",
  pendiente: "Pendiente",
  en_camino: "En camino",
  completado: "Completado",
};



const OPCIONES_FILTRO_TRASLADO = [
  { value: "", label: "Todo el traslado" },
  { value: "a_buscar", label: "A buscar" },
  { value: "espera_dueno", label: "Listos · espera dueño" },
  { value: "llevar", label: "Listos · llevar" },
];

/** Fondo suave que identifica "hoy" en el calendario. */
const FONDO_HOY =
  "color-mix(in srgb, var(--chakra-colors-brand-500) 7%, transparent)";

/**
 * Animaciones de la agenda: sólo opacidad, transformaciones y sombras. Con
 * "reducir movimiento" activado quedan estáticas.
 */
const CSS_AGENDA = `
@keyframes vs-ag-latir {
  0%   { box-shadow: 0 0 0 0 var(--vs-ag-halo, rgba(220,38,38,.5)); }
  70%  { box-shadow: 0 0 0 6px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}
@keyframes vs-ag-entrada {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .vs-ag-anim { animation: none !important; transition: none !important; }
}
`;

function fechaClave(fecha: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: ZONA_AGENDA,
  }).formatToParts(fecha);
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

function fechaDesdeClave(clave: string): Date {
  const [anio, mes, dia] = clave.split("-").map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia, 12));
}

function sumarDias(fecha: Date, dias: number): Date {
  const resultado = new Date(fecha);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado;
}

function sumarMeses(fecha: Date, meses: number): Date {
  return new Date(
    Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1, 12),
  );
}

function claveDeDia(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

function inicioSemana(fecha: Date): Date {
  const diaSemana = fecha.getUTCDay() || 7;
  return sumarDias(fecha, 1 - diaSemana);
}

function inicioZona(clave: string): string {
  return new Date(`${clave}T00:00:00-03:00`).toISOString();
}

function rangoVista(fecha: Date, vista: VistaAgenda) {
  if (vista === "dia") {
    const desde = fechaClave(fecha);
    return {
      desde: inicioZona(desde),
      hasta: inicioZona(claveDeDia(sumarDias(fechaDesdeClave(desde), 1))),
    };
  }
  if (vista === "semana") {
    const inicio = inicioSemana(fecha);
    return {
      desde: inicioZona(claveDeDia(inicio)),
      hasta: inicioZona(claveDeDia(sumarDias(inicio, 7))),
    };
  }
  const inicio = new Date(
    Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1, 12),
  );
  const fin = sumarMeses(inicio, 1);
  return {
    desde: inicioZona(claveDeDia(inicio)),
    hasta: inicioZona(claveDeDia(fin)),
  };
}

function fechaHora(fecha: Date, hora: string): string {
  return new Date(`${fechaClave(fecha)}T${hora}:00-03:00`).toISOString();
}

function etiquetaDia(fecha: Date, opciones: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("es-PY", {
    ...opciones,
    timeZone: ZONA_AGENDA,
  }).format(fecha);
}

/** Hora y minuto actuales en la zona horaria de la clínica. */
function horaEnZona(marca: number): { hora: number; minuto: number } {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_AGENDA,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(marca));
  const valor = (tipo: string) =>
    Number(partes.find((parte) => parte.type === tipo)?.value ?? 0);
  return { hora: valor("hour"), minuto: valor("minute") };
}

/** Reloj que se actualiza solo: mantiene al día la marca de "hoy" y "ahora". */
function useAhora(intervaloMs = 60_000): number {
  const [ahora, setAhora] = useState(Date.now);

  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs]);

  return ahora;
}

function nombreCliente(paciente: PacienteAgenda) {
  const cliente = paciente.cliente;
  if (!cliente) return "Responsable sin registrar";
  return (
    [cliente.nombres, cliente.apellidos].filter(Boolean).join(" ") ||
    cliente.razonSocial ||
    "Responsable sin registrar"
  );
}

function nombreVeterinario(veterinario: VeterinarioAgenda | null) {
  return veterinario
    ? `${veterinario.nombre} ${veterinario.apellido}`
    : "Sin asignar";
}

function tonoEstado(estado: EstadoCita) {
  return ESTADOS[estado].tono;
}

function InsigniaEstado({
  estado,
  compacta = false,
}: {
  estado: EstadoCita;
  compacta?: boolean;
}) {
  const definicion = ESTADOS[estado];
  return (
    <Badge
      colorPalette={tonoEstado(estado)}
      size="sm"
      variant="subtle"
      flexShrink={0}
      title={definicion.etiqueta}
      aria-label={`Estado: ${definicion.etiqueta}`}
    >
      {compacta ? definicion.corta : definicion.etiqueta}
    </Badge>
  );
}

/** Punto de color del estado; "en curso" late para indicar actividad. */
function PuntoEstado({ estado }: { estado: EstadoCita }) {
  const tono = tonoEstado(estado);

  return (
    <Box
      className="vs-ag-anim"
      aria-hidden="true"
      w="2"
      h="2"
      borderRadius="full"
      flexShrink={0}
      bg={`${tono}.500`}
      title={ESTADOS[estado].etiqueta}
      style={
        estado === "en_curso"
          ? ({
              animation: "vs-ag-latir 1.8s ease-out infinite",
              "--vs-ag-halo": "rgba(59,130,246,.5)",
            } as React.CSSProperties)
          : undefined
      }
    />
  );
}

function colorVeterinario(veterinario: VeterinarioAgenda | null) {
  const color = veterinario?.colorAgenda;
  return color && /^#[\da-f]{6}$/i.test(color) ? color : "#0D9E87";
}

function colorMotivoCita(cita: CitaAgenda) {
  const color = cita.motivoCita?.color;
  return color && /^#[\da-f]{6}$/i.test(color)
    ? color
    : colorVeterinario(cita.veterinario);
}

function nombreMotivoCita(cita: CitaAgenda) {
  return cita.motivoCita?.nombre ?? cita.motivo;
}

function fechaFormateada(valor: string) {
  return etiquetaDia(new Date(valor), {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}


/** ISO → valor para <input type="datetime-local"> en la zona de la clínica. */
function valorFechaHoraLocal(iso: string | null) {
  if (!iso) return "";
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_AGENDA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  return `${valor("year")}-${valor("month")}-${valor("day")}T${valor("hour")}:${valor("minute")}`;
}

/** Valor de <input type="datetime-local"> → ISO con el offset de Asunción. */
function isoDesdeFechaHoraLocal(valor: string) {
  return valor ? new Date(`${valor}:00-03:00`).toISOString() : null;
}

function insigniaTrasladoCita(
  cita: CitaAgenda,
): { texto: string; tono: string } | null {
  if (cita.estadoRecogida === "en_camino") {
    return { texto: "Yendo a buscar", tono: "info" };
  }
  if (cita.estadoRetiro === "en_camino") {
    return { texto: "En camino", tono: "info" };
  }
  if (retiroPendienteCita(cita)) {
    return cita.trasladoVuelta === "veterinaria"
      ? { texto: "Listo · llevar", tono: "warning" }
      : { texto: "Listo · espera dueño", tono: "success" };
  }
  return null;
}

function tituloRango(fecha: Date, vista: VistaAgenda) {
  if (vista === "dia") {
    return etiquetaDia(fecha, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
  if (vista === "mes") {
    return etiquetaDia(fecha, { month: "long", year: "numeric" });
  }
  const inicio = inicioSemana(fecha);
  const fin = sumarDias(inicio, 6);
  return `${etiquetaDia(inicio, { day: "numeric", month: "short" })} – ${etiquetaDia(fin, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function AgendaPage() {
  const { puede } = useAuth();
  const [hoy] = useState(() => fechaClave(new Date()));
  const [fechaSeleccionada, setFechaSeleccionada] = useState(() =>
    fechaDesdeClave(hoy),
  );
  const [vista, setVista] = useState<VistaAgenda>("semana");
  const [veterinarioFiltro, setVeterinarioFiltro] = useState("");
  const [filtroTraslado, setFiltroTraslado] = useState("");
  const [citaFormulario, setCitaFormulario] = useState<CitaAgenda | null>(null);
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [motivosAbierto, setMotivosAbierto] = useState(false);
  const [fechaHoraInicial, setFechaHoraInicial] = useState("");
  const [citaSeleccionada, setCitaSeleccionada] = useState<CitaAgenda | null>(
    null,
  );
  const { desde, hasta } = useMemo(
    () => rangoVista(fechaSeleccionada, vista),
    [fechaSeleccionada, vista],
  );
  const veterinarioId = veterinarioFiltro
    ? Number(veterinarioFiltro)
    : undefined;
  const consultaCitas = useCitasAgenda(desde, hasta, veterinarioId);
  const consultaVeterinarios = useVeterinariosAgenda();
  const consultaMotivos = useMotivosAgenda();
  const consultaPersonal = usePersonalTrasladoAgenda();
  const crearCita = useCrearCita();
  const actualizarCita = useActualizarCita();
  const actualizarEstado = useActualizarEstadoCita();
  const cancelarCita = useCancelarCita();
  const actualizarTraslado = useActualizarTrasladoCita();
  const actualizarEstadoTraslado = useActualizarEstadoTrasladoCita();
  const marcarLista = useMarcarListaCita();
  const citas = consultaCitas.data ?? [];
  const citasActivas = citas.filter((cita) => cita.estado !== "cancelada");
  const citasPendientes = citasActivas.filter(
    (cita) => cita.estado === "pendiente",
  );
  const citasConfirmadas = citasActivas.filter(
    (cita) => cita.estado === "confirmada",
  );
  const citasHoy = citasActivas.filter(
    (cita) => fechaClave(new Date(cita.fechaInicio)) === hoy,
  );
  const citasListas = citas.filter(retiroPendienteCita);
  const esperanDueno = citasListas.filter(
    (cita) => cita.trasladoVuelta === "cliente",
  ).length;
  const llevamos = citasListas.length - esperanDueno;
  const citasFiltradas = !filtroTraslado
    ? citas
    : citas.filter((cita) => {
        if (filtroTraslado === "a_buscar") return recogidaPendienteCita(cita);
        if (filtroTraslado === "espera_dueno") {
          return retiroPendienteCita(cita) && cita.trasladoVuelta === "cliente";
        }
        if (filtroTraslado === "llevar") {
          return (
            retiroPendienteCita(cita) && cita.trasladoVuelta === "veterinaria"
          );
        }
        return true;
      });
  // ¿El período que se está viendo incluye el día de hoy?
  const inicioHoy = inicioZona(hoy);
  const periodoIncluyeHoy = desde <= inicioHoy && inicioHoy < hasta;

  const collectionVeterinariosFiltro = useMemo(() => {
    return createListCollection({
      items: [
        { label: "Todo el equipo", value: "" },
        ...(consultaVeterinarios.data ?? []).map((v) => ({
          label: nombreVeterinario(v),
          value: String(v.id),
        })),
      ],
    });
  }, [consultaVeterinarios.data]);

  const collectionFiltroTraslado = useMemo(
    () => createListCollection({ items: OPCIONES_FILTRO_TRASLADO }),
    [],
  );

  function moverFecha(direccion: number) {
    setFechaSeleccionada((actual) => {
      if (vista === "dia") return sumarDias(actual, direccion);
      if (vista === "semana") return sumarDias(actual, direccion * 7);
      return sumarMeses(actual, direccion);
    });
  }

  function abrirNuevaCita(fecha = fechaSeleccionada, hora = "09:00") {
    setCitaFormulario(null);
    setFechaHoraInicial(fechaHora(fecha, hora));
    setFormularioAbierto(true);
  }

  function abrirEdicion(cita: CitaAgenda) {
    setCitaSeleccionada(null);
    setCitaFormulario(cita);
    setFechaHoraInicial(cita.fechaInicio);
    setFormularioAbierto(true);
  }

  async function guardarCita(datos: DatosCita) {
    try {
      if (citaFormulario) {
        await actualizarCita.mutateAsync({ id: citaFormulario.id, datos });
      } else {
        await crearCita.mutateAsync(datos);
      }
      toaster.success({
        title: citaFormulario ? "Cita actualizada" : "Cita agendada",
        description: `${fechaFormateada(datos.fechaInicio)} · ${formatHora(datos.fechaInicio)}`,
      });
      setFormularioAbierto(false);
    } catch (error) {
      toaster.error({
        title: "No se pudo guardar la cita",
        description: mensajeDeError(error),
      });
    }
  }

  async function cambiarEstado(cita: CitaAgenda, estado: EstadoCita) {
    if (estado === "cancelada") {
      try {
        await cancelarCita.mutateAsync(cita.id);
        toaster.success({ title: "Cita cancelada" });
        setCitaSeleccionada(null);
      } catch (error) {
        toaster.error({
          title: "No se pudo cancelar la cita",
          description: mensajeDeError(error),
        });
      }
      return;
    }

    try {
      const actualizada = await actualizarEstado.mutateAsync({
        id: cita.id,
        estado,
      });
      toaster.success({
        title: "Estado actualizado",
        description: ESTADOS[estado].etiqueta,
      });
      // Mantenemos el detalle abierto con la cita actualizada para poder
      // encadenar acciones (por ejemplo: Confirmar → Recibir mascota).
      setCitaSeleccionada((actual) =>
        actual && actual.id === actualizada.id ? actualizada : actual,
      );
    } catch (error) {
      toaster.error({
        title: "No se pudo actualizar el estado",
        description: mensajeDeError(error),
      });
    }
  }

  async function guardarTraslado(datos: Partial<DatosTrasladoCita>) {
    if (!citaSeleccionada) return;
    try {
      const actualizada = await actualizarTraslado.mutateAsync({
        id: citaSeleccionada.id,
        datos,
      });
      setCitaSeleccionada(actualizada);
      toaster.success({ title: "Traslado actualizado" });
    } catch (error) {
      toaster.error({
        title: "No se pudo actualizar el traslado",
        description: mensajeDeError(error),
      });
    }
  }

  async function cambiarEstadoTraslado(
    tramo: "recogida" | "retiro",
    estado: Exclude<EstadoTrasladoCita, "no_aplica">,
  ) {
    if (!citaSeleccionada) return;
    try {
      const actualizada = await actualizarEstadoTraslado.mutateAsync({
        id: citaSeleccionada.id,
        tramo,
        estado,
      });
      setCitaSeleccionada(actualizada);
      toaster.success({
        title:
          tramo === "recogida"
            ? estado === "completado"
              ? "Mascota recogida"
              : "Recogida actualizada"
            : estado === "completado"
              ? "Mascota retirada"
              : "Retiro actualizado",
        description: ETIQUETAS_TRASLADO[estado],
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo actualizar el traslado",
        description: mensajeDeError(error),
      });
    }
  }

  async function cambiarListaCita(listo: boolean) {
    if (!citaSeleccionada) return;
    try {
      const actualizada = await marcarLista.mutateAsync({
        id: citaSeleccionada.id,
        listo,
      });
      setCitaSeleccionada(actualizada);
      toaster.success({
        title: listo
          ? "Mascota marcada como lista"
          : "Se quitó la marca de lista",
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo actualizar la lista",
        description: mensajeDeError(error),
      });
    }
  }

  const guardandoTraslado =
    actualizarTraslado.isPending ||
    actualizarEstadoTraslado.isPending ||
    marcarLista.isPending;
  const recibiendoMascota =
    actualizarEstado.isPending &&
    actualizarEstado.variables?.estado === "en_curso";

  return (
    <Box>
      <style>{CSS_AGENDA}</style>

      <PageHeader
        titulo="Agenda"
        descripcion="Organizá los turnos del equipo y atendé a cada paciente a tiempo."
        acciones={
          <Flex
            gap="2"
            direction={{ base: "column", sm: "row" }}
            w={{ base: "full", md: "auto" }}
          >
            {puede("citas.editar") && (
              <Button
                variant="outline"
                onClick={() => setMotivosAbierto(true)}
                w={{ base: "full", md: "auto" }}
              >
                <Palette size={16} />
                Motivos
              </Button>
            )}
            {puede("citas.crear") && (
              <Button
                colorPalette="brand"
                onClick={() => abrirNuevaCita()}
                w={{ base: "full", md: "auto" }}
              >
                <Plus size={17} />
                Nueva cita
              </Button>
            )}
          </Flex>
        }
      />

      <Grid
        templateColumns={{
          base: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(5, minmax(0, 1fr))",
        }}
        gap="3"
        mb="5"
      >
        <Resumen
          etiqueta="Turnos del período"
          valor={String(citasActivas.length)}
          nota={vista === "dia" ? "En el día" : "En la agenda"}
          icono={CalendarDays}
          tono="brand"
        />
        <Resumen
          etiqueta="Citas de hoy"
          valor={periodoIncluyeHoy ? String(citasHoy.length) : "—"}
          nota={periodoIncluyeHoy ? "Programadas hoy" : "Hoy no está a la vista"}
          icono={CalendarCheck}
          tono="info"
        />
        <Resumen
          etiqueta="Pendientes"
          valor={String(citasPendientes.length)}
          nota="Esperando confirmación"
          icono={Clock3}
          tono="warning"
        />
        <Resumen
          etiqueta="Confirmados"
          valor={String(citasConfirmadas.length)}
          nota="Con horario confirmado"
          icono={Check}
          tono="success"
        />
        <Resumen
          etiqueta="Listos para retirar"
          valor={String(citasListas.length)}
          nota={`${esperanDueno} esperan dueño · ${llevamos} llevamos`}
          icono={PackageCheck}
          tono="warning"
        />
      </Grid>

      <Panel flush>
        <Flex
          align={{ base: "stretch", lg: "center" }}
          justify="space-between"
          gap="4"
          wrap="wrap"
          px={{ base: "4", md: "5" }}
          py="4"
          borderBottomWidth="1px"
          borderColor="ink.200"
        >
          <Flex align="center" gap="3" wrap="wrap">
            <Flex align="center" gap="1">
              <Button
                aria-label="Período anterior"
                size="sm"
                variant="outline"
                onClick={() => moverFecha(-1)}
              >
                <ArrowLeft size={16} />
              </Button>
              <Button
                aria-label="Período siguiente"
                size="sm"
                variant="outline"
                onClick={() => moverFecha(1)}
              >
                <ArrowRight size={16} />
              </Button>
            </Flex>
            {/* Se destaca cuando hoy no está a la vista: es el camino de vuelta. */}
            <Button
              size="sm"
              colorPalette="brand"
              variant={periodoIncluyeHoy ? "subtle" : "solid"}
              onClick={() => setFechaSeleccionada(fechaDesdeClave(hoy))}
            >
              <CalendarCheck size={15} />
              Hoy
            </Button>
            <Heading
              as="h2"
              size="md"
              color="ink.900"
              textTransform="capitalize"
            >
              {tituloRango(fechaSeleccionada, vista)}
            </Heading>
          </Flex>

          <Flex
            align="center"
            gap="2"
            direction={{ base: "column", sm: "row" }}
            w={{ base: "full", lg: "auto" }}
          >
            <SegmentedControl
              size="sm"
              value={vista}
              onValueChange={(detalle) => {
                const valor = String(detalle.value) as VistaAgenda;
                if (valor === "dia" || valor === "semana" || valor === "mes") {
                  setVista(valor);
                }
              }}
              items={[
                { value: "dia", label: "Día" },
                { value: "semana", label: "Semana" },
                { value: "mes", label: "Mes" },
              ]}
              w={{ base: "full", sm: "auto" }}
            />

            <Select.Root
              collection={collectionVeterinariosFiltro}
              value={veterinarioFiltro ? [veterinarioFiltro] : [""]}
              onValueChange={(e) => setVeterinarioFiltro(e.value[0] ?? "")}
              size="sm"
              width={{ base: "full", sm: "13rem" }}
            >
              <Select.Trigger bg="surface" borderColor="ink.200">
                <Select.ValueText placeholder="Todo el equipo" />
              </Select.Trigger>
              <Select.Content>
                <Select.Item item={{ label: "Todo el equipo", value: "" }}>
                  Todo el equipo
                </Select.Item>
                {(consultaVeterinarios.data ?? []).map((veterinario) => (
                  <Select.Item
                    key={veterinario.id}
                    item={{
                      label: nombreVeterinario(veterinario),
                      value: String(veterinario.id),
                    }}
                  >
                    {nombreVeterinario(veterinario)}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>

            <Select.Root
              collection={collectionFiltroTraslado}
              value={[filtroTraslado]}
              onValueChange={(e) => setFiltroTraslado(e.value[0] ?? "")}
              size="sm"
              width={{ base: "full", sm: "13rem" }}
            >
              <Select.Trigger bg="surface" borderColor="ink.200">
                <Select.ValueText placeholder="Todo el traslado" />
              </Select.Trigger>
              <Select.Content>
                {OPCIONES_FILTRO_TRASLADO.map((opcion) => (
                  <Select.Item key={opcion.value} item={opcion}>
                    {opcion.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </Flex>
        </Flex>

        {consultaMotivos.isError ? (
          <Text px="5" py="2" fontSize="xs" color="danger.fg" role="alert">
            No se pudo cargar el catálogo de motivos:{" "}
            {mensajeDeError(consultaMotivos.error)}
          </Text>
        ) : (
          <Flex
            align="center"
            gap="3"
            wrap="wrap"
            px={{ base: "4", md: "5" }}
            py="2.5"
            borderBottomWidth="1px"
            borderColor="ink.100"
            aria-label="Leyenda de motivos"
          >
            <Text fontSize="xs" color="ink.500" fontWeight="semibold">
              Motivos:
            </Text>
            {(consultaMotivos.data ?? [])
              .filter((motivo) => motivo.activo)
              .map((motivo) => (
                <Flex key={motivo.id} align="center" gap="1.5">
                  <Box
                    w="2.5"
                    h="2.5"
                    borderRadius="full"
                    bg={motivo.color}
                    aria-hidden="true"
                  />
                  <Text fontSize="xs" color="ink.600">
                    {motivo.nombre}
                  </Text>
                </Flex>
              ))}

            {/* Cómo se reconoce el día actual en el calendario. */}
            {vista !== "mes" && periodoIncluyeHoy && (
              <Flex align="center" gap="1.5" ml={{ md: "auto" }}>
                <Box
                  aria-hidden="true"
                  w="4"
                  h="0.5"
                  borderRadius="full"
                  bg="danger.500"
                />
                <Text fontSize="xs" color="ink.600">
                  Hora actual
                </Text>
              </Flex>
            )}
            {periodoIncluyeHoy && (
              <Flex
                align="center"
                gap="1.5"
                ml={vista === "mes" ? { md: "auto" } : undefined}
              >
                <Box
                  aria-hidden="true"
                  w="3"
                  h="3"
                  borderRadius="sm"
                  borderWidth="2px"
                  borderColor="brand.500"
                  bg={FONDO_HOY}
                />
                <Text fontSize="xs" color="ink.600">
                  Hoy
                </Text>
              </Flex>
            )}
          </Flex>
        )}

        {consultaCitas.isPending ? (
          <EsqueletoAgenda />
        ) : consultaCitas.isError ? (
          <Flex
            direction="column"
            align="center"
            justify="center"
            minH="20rem"
            px="6"
          >
            <Text fontWeight="semibold" color="danger.fg">
              No pudimos cargar la agenda
            </Text>
            <Text textAlign="center" color="ink.600" fontSize="sm" mt="1">
              {mensajeDeError(consultaCitas.error)}
            </Text>
            <Button
              mt="4"
              size="sm"
              variant="outline"
              onClick={() => void consultaCitas.refetch()}
            >
              Reintentar
            </Button>
          </Flex>
        ) : (
          <>
            {citas.length === 0 && (
              <Flex
                align="center"
                justify="center"
                gap="3"
                wrap="wrap"
                px="4"
                py="3"
                bg="ink.50"
                borderBottomWidth="1px"
                borderColor="ink.100"
              >
                <CalendarDays size={16} color="var(--chakra-colors-ink-400)" />
                <Text fontSize="sm" color="ink.600">
                  No hay citas en este período.
                  {puede("citas.crear") && " Hacé clic en un horario para agendar."}
                </Text>
                {puede("citas.crear") && (
                  <Button
                    size="xs"
                    variant="subtle"
                    colorPalette="brand"
                    onClick={() => abrirNuevaCita()}
                  >
                    <Plus size={14} />
                    Agendar cita
                  </Button>
                )}
              </Flex>
            )}

            {citas.length > 0 && citasFiltradas.length === 0 && (
              <Flex
                align="center"
                justify="center"
                gap="3"
                wrap="wrap"
                px="4"
                py="3"
                bg="warning.subtle"
                borderBottomWidth="1px"
                borderColor="ink.100"
              >
                <Car size={16} color="var(--chakra-colors-ink-500)" />
                <Text fontSize="sm" color="ink.700">
                  Ninguna cita coincide con el filtro de traslado.
                </Text>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setFiltroTraslado("")}
                >
                  Ver todas
                </Button>
              </Flex>
            )}

            {vista === "mes" ? (
              <CalendarioMes
                fecha={fechaSeleccionada}
                citas={citasFiltradas}
                alSeleccionarDia={(dia) => {
                  setFechaSeleccionada(dia);
                  setVista("dia");
                }}
                alSeleccionarCita={setCitaSeleccionada}
              />
            ) : (
              <CalendarioTiempo
                fecha={fechaSeleccionada}
                vista={vista}
                citas={citasFiltradas}
                puedeCrear={puede("citas.crear")}
                alSeleccionarHora={abrirNuevaCita}
                alSeleccionarCita={setCitaSeleccionada}
              />
            )}
          </>
        )}

        {consultaCitas.isFetching && !consultaCitas.isPending && (
          <Flex
            align="center"
            gap="2"
            px="5"
            py="2"
            borderTopWidth="1px"
            borderColor="ink.100"
            color="ink.500"
          >
            <Spinner size="xs" />
            <Text fontSize="xs">Actualizando agenda…</Text>
          </Flex>
        )}
      </Panel>

      {consultaVeterinarios.isError && (
        <Text mt="3" fontSize="sm" color="danger.fg" role="alert">
          No se pudo cargar el listado del equipo:{" "}
          {mensajeDeError(consultaVeterinarios.error)}
        </Text>
      )}

      <FormDialog
        abierto={formularioAbierto}
        onClose={() => setFormularioAbierto(false)}
        titulo={citaFormulario ? "Editar cita" : "Agendar una cita"}
        descripcion="Completá los datos del paciente y elegí un horario disponible."
        textoConfirmar={citaFormulario ? "Guardar cambios" : "Agendar cita"}
        ancho="lg"
        onConfirmar={() => {
          const form = document.getElementById("agenda-cita-form");
          if (form instanceof HTMLFormElement) form.requestSubmit();
        }}
        confirmarDeshabilitado={
          citaFormulario ? !puede("citas.editar") : !puede("citas.crear")
        }
        guardando={crearCita.isPending || actualizarCita.isPending}
      >
        <FormularioCita
          key={
            formularioAbierto
              ? `${citaFormulario?.id ?? "nuevo"}-${fechaHoraInicial}`
              : "cerrado"
          }
          cita={citaFormulario}
          fechaHoraInicial={fechaHoraInicial}
          hoy={hoy}
          veterinarios={consultaVeterinarios.data ?? []}
          buscandoPaciente={puede("citas.crear") || puede("citas.editar")}
          alGuardar={guardarCita}
          errorDeCargaVeterinarios={
            consultaVeterinarios.isError
              ? mensajeDeError(consultaVeterinarios.error)
              : ""
          }
          motivos={consultaMotivos.data ?? []}
          cargandoMotivos={consultaMotivos.isPending}
          errorDeCargaMotivos={
            consultaMotivos.isError ? mensajeDeError(consultaMotivos.error) : ""
          }
          personal={consultaPersonal.data ?? []}
          errorDeCargaPersonal={
            consultaPersonal.isError
              ? mensajeDeError(consultaPersonal.error)
              : ""
          }
        />
      </FormDialog>

      <AdministrarMotivosDialog
        abierto={motivosAbierto}
        puedeEditar={puede("citas.editar")}
        alCerrar={() => setMotivosAbierto(false)}
      />

      <DetalleCita
        key={citaSeleccionada?.id ?? "sin-cita"}
        cita={citaSeleccionada}
        abierto={citaSeleccionada !== null}
        puedeEditar={puede("citas.editar")}
        puedeCancelar={puede("citas.cancelar")}
        guardando={actualizarEstado.isPending || cancelarCita.isPending}
        guardandoTraslado={guardandoTraslado}
        alCerrar={() => setCitaSeleccionada(null)}
        alEditar={abrirEdicion}
        alCambiarEstado={(estado) => {
          if (citaSeleccionada) void cambiarEstado(citaSeleccionada, estado);
        }}
        alActualizarTraslado={(datos) => void guardarTraslado(datos)}
        alCambiarEstadoTraslado={(tramo, estado) =>
          void cambiarEstadoTraslado(tramo, estado)
        }
        alMarcarLista={(listo) => void cambiarListaCita(listo)}
        alRecibir={() => {
          if (citaSeleccionada) void cambiarEstado(citaSeleccionada, "en_curso");
        }}
        recibiendoMascota={recibiendoMascota}
      />
    </Box>
  );
}

function Resumen({
  etiqueta,
  valor,
  nota,
  icono: Icono,
  tono,
}: {
  etiqueta: string;
  valor: string;
  nota: string;
  icono: typeof CalendarDays;
  tono: "brand" | "warning" | "success" | "info";
}) {
  return (
    <Panel padding="4">
      <Flex align="center" justify="space-between" gap="3">
        <Box minW={0}>
          <Text color="ink.500" fontSize="sm" truncate>
            {etiqueta}
          </Text>
          <Heading
            size="xl"
            color="ink.900"
            lineHeight="1"
            mt="1.5"
            fontVariantNumeric="tabular-nums"
          >
            {valor}
          </Heading>
          <Text color="ink.500" fontSize="xs" mt="1.5" truncate>
            {nota}
          </Text>
        </Box>
        <Flex
          align="center"
          justify="center"
          w="11"
          h="11"
          borderRadius="xl"
          bg={`${tono}.subtle`}
          color={`${tono}.fg`}
          flexShrink={0}
        >
          <Icono size={20} />
        </Flex>
      </Flex>
    </Panel>
  );
}

/** Marcador de posición mientras llegan las citas. */
function EsqueletoAgenda() {
  return (
    <Box overflowX="auto">
      <Box
        minW="640px"
        p={{ base: "4", md: "5" }}
        role="status"
        aria-label="Cargando agenda"
      >
        <Grid templateColumns="72px repeat(7, minmax(0, 1fr))" gap="2" mb="3">
          <Box />
          {Array.from({ length: 7 }, (_, indice) => (
            <Skeleton key={indice} h="12" borderRadius="md" />
          ))}
        </Grid>
        {Array.from({ length: 5 }, (_, fila) => (
          <Grid
            key={fila}
            templateColumns="72px repeat(7, minmax(0, 1fr))"
            gap="2"
            mb="2"
          >
            <Skeleton h="4" w="10" alignSelf="start" mt="2" />
            {Array.from({ length: 7 }, (_, columna) => (
              <Skeleton
                key={columna}
                h="14"
                borderRadius="md"
                opacity={(fila + columna) % 3 === 0 ? 1 : 0.45}
              />
            ))}
          </Grid>
        ))}
      </Box>
    </Box>
  );
}

function CalendarioTiempo({
  fecha,
  vista,
  citas,
  puedeCrear,
  alSeleccionarHora,
  alSeleccionarCita,
}: {
  fecha: Date;
  vista: Exclude<VistaAgenda, "mes">;
  citas: CitaAgenda[];
  puedeCrear: boolean;
  alSeleccionarHora: (fecha: Date, hora: string) => void;
  alSeleccionarCita: (cita: CitaAgenda) => void;
}) {
  // "Hoy" y "ahora" se recalculan solos: la marca sigue correcta aunque la
  // pantalla quede abierta durante horas o pase la medianoche.
  const ahora = useAhora();
  const hoy = fechaClave(new Date(ahora));
  const { hora: horaAhora, minuto: minutoAhora } = horaEnZona(ahora);

  const dias =
    vista === "dia"
      ? [fecha]
      : Array.from({ length: 7 }, (_, indice) =>
          sumarDias(inicioSemana(fecha), indice),
        );
  const hayHoy = dias.some((dia) => fechaClave(dia) === hoy);
  const horaMinima = Math.min(
    8,
    ...citas.map((cita) => Number(formatHora(cita.fechaInicio).slice(0, 2))),
  );
  const horaMaxima = Math.max(
    18,
    ...citas.map((cita) => Number(formatHora(cita.fechaFin).slice(0, 2))),
  );
  const horas = Array.from(
    {
      length: Math.max(
        1,
        Math.min(23, horaMaxima) - Math.max(0, horaMinima) + 1,
      ),
    },
    (_, indice) => Math.max(0, horaMinima) + indice,
  );
  const citasPorDiaYHora = new Map<string, CitaAgenda[]>();

  for (const cita of citas) {
    const llave = `${fechaClave(new Date(cita.fechaInicio))}-${Number(formatHora(cita.fechaInicio).slice(0, 2))}`;
    const lista = citasPorDiaYHora.get(llave) ?? [];
    lista.push(cita);
    citasPorDiaYHora.set(llave, lista);
  }

  return (
    <Box overflowX="auto" overscrollBehaviorX="contain">
      <Box minW={vista === "semana" ? "970px" : "540px"}>
        <Grid
          templateColumns={`72px repeat(${dias.length}, minmax(0, 1fr))`}
          bg="surface"
          borderBottomWidth="1px"
          borderColor="ink.200"
          position="sticky"
          top="0"
          zIndex="2"
        >
          <Box />
          {dias.map((dia) => {
            const esHoy = fechaClave(dia) === hoy;
            const seleccionada = fechaClave(dia) === fechaClave(fecha);
            return (
              <Flex
                key={fechaClave(dia)}
                direction="column"
                align="center"
                py="2.5"
                borderLeftWidth="1px"
                borderColor="ink.100"
                borderTopWidth="3px"
                borderTopColor={esHoy ? "brand.500" : "transparent"}
                bg={
                  esHoy
                    ? "brand.subtle"
                    : seleccionada && vista === "dia"
                      ? "brand.subtle"
                      : "surface"
                }
              >
                <Text
                  fontSize="xs"
                  fontWeight="semibold"
                  color={esHoy ? "brand.fg" : "ink.500"}
                  textTransform="uppercase"
                >
                  {etiquetaDia(dia, { weekday: "short" })}
                </Text>
                <Flex
                  align="center"
                  justify="center"
                  w="9"
                  h="9"
                  mt="0.5"
                  borderRadius="full"
                  fontSize="lg"
                  fontWeight="bold"
                  bg={esHoy ? "brand.500" : "transparent"}
                  color={esHoy ? "white" : "ink.900"}
                  boxShadow={
                    esHoy
                      ? "0 4px 12px -2px color-mix(in srgb, var(--chakra-colors-brand-500) 55%, transparent)"
                      : undefined
                  }
                  aria-current={esHoy ? "date" : undefined}
                >
                  {etiquetaDia(dia, { day: "numeric" })}
                </Flex>
                {esHoy && (
                  <Badge
                    size="xs"
                    variant="solid"
                    colorPalette="brand"
                    mt="1"
                    letterSpacing="0.06em"
                  >
                    HOY
                  </Badge>
                )}
              </Flex>
            );
          })}
        </Grid>

        {horas.map((hora) => {
          const esHoraActual = hayHoy && hora === horaAhora;

          return (
            <Grid
              key={hora}
              templateColumns={`72px repeat(${dias.length}, minmax(0, 1fr))`}
              minH={`${ALTURA_HORA}px`}
              borderBottomWidth="1px"
              borderColor="ink.100"
            >
              <Flex
                position="relative"
                justify="center"
                pt="2"
                fontSize="xs"
                fontWeight={esHoraActual ? "bold" : "normal"}
                color={esHoraActual ? "brand.fg" : "ink.500"}
              >
                {`${String(hora).padStart(2, "0")}:00`}

                {/* Hora actual, en el margen izquierdo, a la altura de la línea. */}
                {esHoraActual && (
                  <Box
                    aria-hidden="true"
                    position="absolute"
                    right="1.5"
                    px="1.5"
                    py="0.5"
                    borderRadius="sm"
                    bg="danger.500"
                    color="white"
                    fontSize="2xs"
                    fontWeight="bold"
                    lineHeight="1.2"
                    zIndex="1"
                    style={{
                      top: `${(minutoAhora / 60) * 100}%`,
                      transform: "translateY(-50%)",
                    }}
                  >
                    {`${String(horaAhora).padStart(2, "0")}:${String(minutoAhora).padStart(2, "0")}`}
                  </Box>
                )}
              </Flex>

              {dias.map((dia) => {
                const claveDiaActual = fechaClave(dia);
                const esHoy = claveDiaActual === hoy;
                const transcurrida = esHoy && hora < horaAhora;
                const llave = `${claveDiaActual}-${hora}`;
                const eventos = citasPorDiaYHora.get(llave) ?? [];
                const mostrarLineaAhora = esHoy && hora === horaAhora;

                return (
                  <Box
                    key={llave}
                    position="relative"
                    p="1"
                    borderLeftWidth="1px"
                    borderColor={esHoy ? "brand.muted" : "ink.100"}
                    // Hoy: las horas que faltan se tiñen de la marca y las que ya
                    // pasaron se atenúan, para ver de un vistazo "lo que resta".
                    bg={transcurrida ? "ink.50" : esHoy ? FONDO_HOY : undefined}
                    minW={0}
                    role={puedeCrear ? "button" : undefined}
                    tabIndex={puedeCrear ? 0 : undefined}
                    aria-label={
                      puedeCrear
                        ? `Agendar el ${etiquetaDia(dia, { day: "numeric", month: "long" })} a las ${String(hora).padStart(2, "0")}:00`
                        : undefined
                    }
                    cursor={puedeCrear ? "pointer" : "default"}
                    _hover={puedeCrear ? { bg: "ink.50" } : undefined}
                    onClick={() =>
                      puedeCrear &&
                      eventos.length === 0 &&
                      alSeleccionarHora(
                        dia,
                        `${String(hora).padStart(2, "0")}:00`,
                      )
                    }
                    onKeyDown={(event) => {
                      if (
                        puedeCrear &&
                        eventos.length === 0 &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        event.preventDefault();
                        alSeleccionarHora(
                          dia,
                          `${String(hora).padStart(2, "0")}:00`,
                        );
                      }
                    }}
                  >
                    {mostrarLineaAhora && (
                      <Box
                        aria-hidden="true"
                        position="absolute"
                        left="0"
                        right="0"
                        zIndex="1"
                        pointerEvents="none"
                        style={{ top: `${(minutoAhora / 60) * 100}%` }}
                      >
                        <Box h="2px" bg="danger.500" />
                        <Box
                          className="vs-ag-anim"
                          position="absolute"
                          left="-5px"
                          top="-4px"
                          w="10px"
                          h="10px"
                          borderRadius="full"
                          bg="danger.500"
                          style={{ animation: "vs-ag-latir 2s ease-out infinite" }}
                        />
                      </Box>
                    )}

                    <Flex direction="column" gap="1">
                      {eventos.map((cita) => (
                        <TarjetaCita
                          key={cita.id}
                          cita={cita}
                          compacta={vista === "semana"}
                          onClick={() => alSeleccionarCita(cita)}
                        />
                      ))}
                    </Flex>
                    {puedeCrear && eventos.length === 0 && (
                      <Flex
                        align="center"
                        justify="center"
                        h="full"
                        minH="54px"
                        color="ink.300"
                        opacity="0"
                        transition="opacity 0.15s ease"
                        _groupHover={{ opacity: 1 }}
                        _hover={{ opacity: 1 }}
                        pointerEvents="none"
                      >
                        <Plus size={15} />
                      </Flex>
                    )}
                  </Box>
                );
              })}
            </Grid>
          );
        })}
      </Box>
    </Box>
  );
}

function TarjetaCita({
  cita,
  compacta,
  onClick,
}: {
  cita: CitaAgenda;
  compacta: boolean;
  onClick: () => void;
}) {
  const color = colorMotivoCita(cita);
  const cancelada = cita.estado === "cancelada";
  const cerrada = ["atendida", "no_asistio"].includes(cita.estado);
  const insigniaTraslado = insigniaTrasladoCita(cita);
  const atendida = cita.estado === "atendida";
  const recepcionada = recepcionCompletadaCita(cita);
  const recogidaCompletada = recogidaCompletadaCita(cita);
  const retiroCompletado = retiroCompletadoCita(cita);
  const etiquetaRecogida = recogidaCompletada
    ? cita.recogidaEn
      ? `Mascota recogida a las ${formatHora(cita.recogidaEn)}`
      : "Mascota recogida"
    : "";
  const textoRetiro = retiroCompletado
    ? etiquetaRetiroCompletado(cita)
    : "";
  const etiquetaRetiro = retiroCompletado
    ? cita.trasladoVuelta === "veterinaria"
      ? "Mascota enviada por el chofer"
      : "Mascota retirada"
    : "";

  return (
    <Box
      as="button"
      w="full"
      textAlign="left"
      borderLeftWidth="3px"
      borderLeftColor={color}
      borderRadius="md"
      bg={
        cancelada
          ? "ink.50"
          : `color-mix(in srgb, ${color} 13%, var(--chakra-colors-surface))`
      }
      px="2"
      py="1.5"
      color="ink.800"
      opacity={cancelada ? 0.6 : cerrada ? 0.85 : 1}
      boxShadow="xs"
      transition="all 0.12s ease"
      _hover={{ boxShadow: "md", transform: "translateY(-1px)" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "1px",
      }}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      aria-label={`${formatHora(cita.fechaInicio)} ${cita.paciente.nombre}, ${nombreMotivoCita(cita)}, ${ESTADOS[cita.estado].etiqueta}${recepcionada ? ", mascota recepcionada" : ""}${recogidaCompletada ? ", mascota recogida" : ""}${retiroCompletado ? `, ${etiquetaRetiro}` : ""}`}
      title={`${ESTADOS[cita.estado].etiqueta} · ${cita.paciente.nombre}${recepcionada ? " · Mascota recepcionada" : ""}${recogidaCompletada ? " · Mascota recogida" : ""}${retiroCompletado ? ` · ${etiquetaRetiro}` : ""}`}
    >
      <Flex align="center" gap="1.5">
        <PuntoEstado estado={cita.estado} />
        <Text fontSize="xs" fontWeight="bold" flexShrink={0}>
          {formatHora(cita.fechaInicio)}
          {!compacta && `–${formatHora(cita.fechaFin)}`}
        </Text>
        <Flex ml="auto" align="center" gap="1" flexShrink={0}>
          {!compacta && !atendida && !cancelada && (
            <InsigniaEstado estado={cita.estado} />
          )}
          <Badge
            size="xs"
            variant={atendida || cancelada ? "solid" : "subtle"}
            colorPalette={atendida ? "success" : cancelada ? "danger" : "gray"}
            gap={atendida || cancelada ? "1" : undefined}
            title={
              cancelada
                ? "La cita fue cancelada"
                : atendida
                  ? "La mascota ya fue atendida"
                  : "La mascota todavía no fue atendida"
            }
          >
            {cancelada ? <X size={10} /> : atendida && <Check size={10} />}
            {cancelada ? "Cancelada" : atendida ? "Atendida" : "Sin atender"}
          </Badge>
        </Flex>
      </Flex>
      <Flex align="center" gap="1.5" mt="0.5" minW={0}>
        <AvatarMascota
          nombre={cita.paciente.nombre}
          fotoUrl={cita.paciente.fotoUrl}
          size="2xs"
          detalle={[cita.paciente.especie?.nombre, nombreCliente(cita.paciente)]
            .filter(Boolean)
            .join(" · ")}
        />
        <Text
          fontSize="xs"
          fontWeight="semibold"
          truncate
          textDecoration={cancelada ? "line-through" : undefined}
        >
          {cita.paciente.nombre}
        </Text>
      </Flex>
      <Text fontSize="xs" color="ink.600" truncate>
        {nombreMotivoCita(cita)}
      </Text>
      {(cita.trasladoIda === "veterinaria" ||
        cita.trasladoVuelta === "veterinaria" ||
        insigniaTraslado ||
        recepcionada ||
        recogidaCompletada ||
        retiroCompletado) && (
        <Flex align="center" gap="1.5" mt="0.5" wrap="wrap">
          {recogidaCompletada ? (
            <Badge
              size="xs"
              variant="subtle"
              colorPalette="success"
              gap="1"
              title={etiquetaRecogida}
            >
              <Check size={10} />
              Recogida
            </Badge>
          ) : recepcionada ? (
            <Badge
              size="xs"
              variant="subtle"
              colorPalette="success"
              gap="1"
              title="Mascota recepcionada en el local"
            >
              <Check size={10} />
              Recepcionada
            </Badge>
          ) : (
            cita.trasladoIda === "veterinaria" && (
              <Flex
                align="center"
                gap="0.5"
                color="ink.500"
                title="La veterinaria pasa a buscar a la mascota"
              >
                <Car size={11} />
                <Text fontSize="2xs">Buscar</Text>
              </Flex>
            )
          )}
          {retiroCompletado ? (
            <Badge
              size="xs"
              variant="subtle"
              colorPalette="success"
              gap="1"
              title={etiquetaRetiro}
            >
              <Check size={10} />
              {textoRetiro}
            </Badge>
          ) : (
            cita.trasladoVuelta === "veterinaria" && (
              <Flex
                align="center"
                gap="0.5"
                color="ink.500"
                title="La veterinaria lleva a la mascota"
              >
                <Truck size={11} />
                <Text fontSize="2xs">Llevar</Text>
              </Flex>
            )
          )}
          {insigniaTraslado && (
            <Badge
              size="xs"
              variant="subtle"
              colorPalette={insigniaTraslado.tono}
            >
              {insigniaTraslado.texto}
            </Badge>
          )}
        </Flex>
      )}
      {cita.veterinario && !compacta && (
        <Text fontSize="xs" color="ink.500" truncate>
          {nombreVeterinario(cita.veterinario)}
        </Text>
      )}
    </Box>
  );
}

function CalendarioMes({
  fecha,
  citas,
  alSeleccionarDia,
  alSeleccionarCita,
}: {
  fecha: Date;
  citas: CitaAgenda[];
  alSeleccionarDia: (dia: Date) => void;
  alSeleccionarCita: (cita: CitaAgenda) => void;
}) {
  const ahora = useAhora();
  const hoy = fechaClave(new Date(ahora));
  const primerDia = new Date(
    Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1, 12),
  );
  const desplazamiento = primerDia.getUTCDay() || 7;
  const dias = Array.from({ length: 42 }, (_, indice) =>
    sumarDias(primerDia, indice - desplazamiento + 1),
  );
  const diasSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  // Columna (0 = lunes) del día actual, para resaltar también su encabezado.
  const columnaHoy = dias.findIndex((dia) => claveDeDia(dia) === hoy);

  return (
    <Box p={{ base: "2", md: "4" }} overflowX="auto">
      <Grid minW="660px" templateColumns="repeat(7, minmax(0, 1fr))">
        {diasSemana.map((dia, indice) => (
          <Text
            key={dia}
            py="2"
            textAlign="center"
            textTransform="uppercase"
            fontSize="xs"
            fontWeight="semibold"
            color={
              columnaHoy >= 0 && columnaHoy % 7 === indice
                ? "brand.fg"
                : "ink.500"
            }
          >
            {dia}
          </Text>
        ))}
        {dias.map((dia) => {
          const delMes = dia.getUTCMonth() === fecha.getUTCMonth();
          const clave = claveDeDia(dia);
          const eventosDia = citas.filter(
            (cita) => fechaClave(new Date(cita.fechaInicio)) === clave,
          );
          const esHoy = clave === hoy;
          return (
            <Box
              key={clave}
              position="relative"
              minH={{ base: "5.5rem", md: "7.5rem" }}
              p="1.5"
              borderTopWidth="1px"
              borderLeftWidth="1px"
              borderColor="ink.100"
              bg={esHoy ? FONDO_HOY : delMes ? "surface" : "ink.50"}
              opacity={delMes || esHoy ? 1 : 0.55}
              // Hoy: marco de la marca por dentro de la celda.
              boxShadow={
                esHoy
                  ? "inset 0 0 0 2px var(--chakra-colors-brand-500)"
                  : undefined
              }
            >
              <Flex align="center" justify="space-between" gap="1">
                <Button
                  size="xs"
                  variant={esHoy ? "solid" : "ghost"}
                  colorPalette={esHoy ? "brand" : undefined}
                  color={esHoy ? undefined : "ink.600"}
                  minW="7"
                  h="7"
                  borderRadius="full"
                  onClick={() => alSeleccionarDia(dia)}
                  aria-label={`Ver agenda del ${etiquetaDia(dia, { day: "numeric", month: "long" })}`}
                  aria-current={esHoy ? "date" : undefined}
                >
                  {etiquetaDia(dia, { day: "numeric" })}
                </Button>
                {esHoy && (
                  <Badge
                    size="xs"
                    variant="solid"
                    colorPalette="brand"
                    letterSpacing="0.06em"
                  >
                    HOY
                  </Badge>
                )}
              </Flex>
              <Flex direction="column" gap="1" mt="1">
                {eventosDia.slice(0, 3).map((cita) => {
                  const recepcion = recepcionCompletadaCita(cita);
                  const atendida = cita.estado === "atendida";
                  const cancelada = cita.estado === "cancelada";
                  const recogida = recogidaCompletadaCita(cita);
                  const retiro = retiroCompletadoCita(cita);
                  const textoRetiro = retiro
                    ? etiquetaRetiroCompletado(cita)
                    : "";
                  return (
                    <Box
                      key={cita.id}
                      as="button"
                      w="full"
                      textAlign="left"
                      px="1.5"
                      py="1"
                      borderRadius="sm"
                      borderLeftWidth="2px"
                      borderLeftColor={colorMotivoCita(cita)}
                      bg={`color-mix(in srgb, ${colorMotivoCita(cita)} 12%, var(--chakra-colors-surface))`}
                      opacity={cita.estado === "cancelada" ? 0.6 : 1}
                      onClick={() => alSeleccionarCita(cita)}
                      _hover={{ bg: "brand.muted" }}
                      aria-label={`${formatHora(cita.fechaInicio)} ${cita.paciente.nombre}, ${nombreMotivoCita(cita)}. Estado: ${ESTADOS[cita.estado].etiqueta}${recepcion ? ", mascota recepcionada" : ""}${recogida ? ", mascota recogida" : ""}${retiro ? `, ${textoRetiro}` : ""}`}
                      title={`${ESTADOS[cita.estado].etiqueta}: ${cita.paciente.nombre}${recepcion ? " · Mascota recepcionada" : ""}${recogida ? " · Mascota recogida" : ""}${retiro ? ` · ${textoRetiro}` : ""}`}
                    >
                      <Flex align="center" gap="1.5">
                        <PuntoEstado estado={cita.estado} />
                        <AvatarMascota
                          nombre={cita.paciente.nombre}
                          fotoUrl={cita.paciente.fotoUrl}
                          size="2xs"
                          detalle={[
                            cita.paciente.especie?.nombre,
                            nombreCliente(cita.paciente),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        />
                        <Text
                          fontSize="xs"
                          fontWeight="semibold"
                          truncate
                          textDecoration={
                            cita.estado === "cancelada"
                              ? "line-through"
                              : undefined
                          }
                        >
                          {formatHora(cita.fechaInicio)} · {cita.paciente.nombre}
                        </Text>
                      </Flex>
                      <Flex gap="1" mt="0.5" wrap="wrap">
                        <Badge
                          size="xs"
                          variant={atendida || cancelada ? "solid" : "subtle"}
                          colorPalette={
                            atendida ? "success" : cancelada ? "danger" : "gray"
                          }
                          gap={atendida || cancelada ? "1" : undefined}
                          title={
                            cancelada
                              ? "La cita fue cancelada"
                              : atendida
                                ? "La mascota ya fue atendida"
                                : "La mascota todavía no fue atendida"
                          }
                        >
                          {cancelada ? (
                            <X size={10} />
                          ) : (
                            atendida && <Check size={10} />
                          )}
                          {cancelada
                            ? "Cancelada"
                            : atendida
                              ? "Atendida"
                              : "Sin atender"}
                        </Badge>
                        {recepcion && (
                          <Badge
                            size="xs"
                            variant="subtle"
                            colorPalette="success"
                            gap="1"
                            title="Mascota recepcionada en el local"
                          >
                            <Check size={10} />
                            Recepcionada
                          </Badge>
                        )}
                        {recogida && (
                          <Badge
                            size="xs"
                            variant="subtle"
                            colorPalette="success"
                            gap="1"
                            title="Mascota recogida"
                          >
                            <Check size={10} />
                            Recogida
                          </Badge>
                        )}
                        {retiro && (
                          <Badge
                            size="xs"
                            variant="subtle"
                            colorPalette="success"
                            gap="1"
                            title={
                              cita.trasladoVuelta === "veterinaria"
                                ? "Mascota enviada por el chofer"
                                : "Mascota retirada"
                            }
                          >
                            <Check size={10} />
                            {textoRetiro}
                          </Badge>
                        )}
                      </Flex>
                    </Box>
                  );
                })}
                {eventosDia.length > 3 && (
                  <Button
                    size="2xs"
                    variant="ghost"
                    colorPalette="brand"
                    justifyContent="flex-start"
                    onClick={() => alSeleccionarDia(dia)}
                  >
                    +{eventosDia.length - 3} más
                  </Button>
                )}
              </Flex>
            </Box>
          );
        })}
      </Grid>
    </Box>
  );
}

function FormularioCita({
  cita,
  fechaHoraInicial,
  hoy,
  veterinarios,
  motivos,
  cargandoMotivos,
  buscandoPaciente,
  alGuardar,
  errorDeCargaVeterinarios,
  errorDeCargaMotivos,
  personal,
  errorDeCargaPersonal,
}: {
  cita: CitaAgenda | null;
  fechaHoraInicial: string;
  hoy: string;
  veterinarios: VeterinarioAgenda[];
  motivos: MotivoCitaAgenda[];
  cargandoMotivos: boolean;
  buscandoPaciente: boolean;
  alGuardar: (datos: DatosCita) => Promise<void>;
  errorDeCargaVeterinarios: string;
  errorDeCargaMotivos: string;
  personal: PersonalTrasladoAgenda[];
  errorDeCargaPersonal: string;
}) {
  const inicial =
    cita?.fechaInicio ??
    (fechaHoraInicial || fechaHora(fechaDesdeClave(hoy), "09:00"));
  const local = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_AGENDA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(inicial));
  const valor = (tipo: string) =>
    local.find((parte) => parte.type === tipo)?.value ?? "";

  const {
    texto: busquedaPaciente,
    setTexto: setBusquedaPaciente,
    busqueda: terminoPaciente,
  } = useBusquedaDiferida();
  const [paciente, setPaciente] = useState<PacienteAgenda | null>(
    cita?.paciente ?? null,
  );
  const [whatsapp, setWhatsapp] = useState(cita?.whatsapp ?? "");
  const [veterinarioId, setVeterinarioId] = useState(
    cita?.veterinarioId ? String(cita.veterinarioId) : "",
  );
  const [motivoCitaId, setMotivoCitaId] = useState(
    cita?.motivoCitaId ? String(cita.motivoCitaId) : "",
  );
  const [fecha, setFecha] = useState(
    `${valor("year")}-${valor("month")}-${valor("day")}`,
  );
  const [hora, setHora] = useState(`${valor("hour")}:${valor("minute")}`);
  const [duracion, setDuracion] = useState(() =>
    cita
      ? String(
          Math.max(
            5,
            Math.round(
              (new Date(cita.fechaFin).getTime() -
                new Date(cita.fechaInicio).getTime()) /
                60_000,
            ),
          ),
        )
      : "30",
  );
  const [notas, setNotas] = useState(cita?.notas ?? "");
  const [trasladoIda, setTrasladoIda] = useState<ModoTrasladoCita>(
    cita?.trasladoIda ?? "cliente",
  );
  const [trasladoVuelta, setTrasladoVuelta] = useState<ModoTrasladoCita>(
    cita?.trasladoVuelta ?? "cliente",
  );
  const [trasladoDireccion, setTrasladoDireccion] = useState(
    cita?.trasladoDireccion ?? "",
  );
  const [trasladoReferencia, setTrasladoReferencia] = useState(
    cita?.trasladoReferencia ?? "",
  );
  const [trasladoHoraRecogida, setTrasladoHoraRecogida] = useState(() =>
    valorFechaHoraLocal(cita?.trasladoHoraRecogida ?? null),
  );
  const [trasladoHoraRetiro, setTrasladoHoraRetiro] = useState(() =>
    valorFechaHoraLocal(cita?.trasladoHoraRetiro ?? null),
  );
  const [personalRecogidaId, setPersonalRecogidaId] = useState(
    cita?.trasladoPersonalRecogidaId
      ? String(cita.trasladoPersonalRecogidaId)
      : "",
  );
  const [personalRetiroId, setPersonalRetiroId] = useState(
    cita?.trasladoPersonalRetiroId
      ? String(cita.trasladoPersonalRetiroId)
      : "",
  );
  const [errorValidacion, setErrorValidacion] = useState("");
  const [busquedaActiva, setBusquedaActiva] = useState(false);
  const [modoNuevo, setModoNuevo] = useState(false);
  const [duenioNombres, setDuenioNombres] = useState("");
  const [duenioApellidos, setDuenioApellidos] = useState("");
  const [nombreMascota, setNombreMascota] = useState("");
  const [especieId, setEspecieId] = useState("");
  const especies = useEspeciesPaciente();
  const pacientes = useBuscarPacientesAgenda(
    terminoPaciente,
    buscandoPaciente && busquedaActiva && !modoNuevo,
  );
  const esperandoBusqueda =
    busquedaPaciente.trim().length >= 2 &&
    busquedaPaciente.trim() !== terminoPaciente;

  const collectionDuracion = useMemo(() => {
    const minutosOpts = [15, 30, 45, 60, 90, 120];
    return createListCollection({
      items: minutosOpts.map((m) => ({
        label:
          m < 60 ? `${m} minutos` : `${m / 60} ${m === 60 ? "hora" : "horas"}`,
        value: String(m),
      })),
    });
  }, []);

  const collectionVeterinarios = useMemo(() => {
    return createListCollection({
      items: [
        { label: "Sin asignar", value: "" },
        ...veterinarios.map((v) => ({
          label: `${nombreVeterinario(v)}${v.especialidad ? ` · ${v.especialidad}` : ""}`,
          value: String(v.id),
        })),
      ],
    });
  }, [veterinarios]);

  const collectionMotivos = useMemo(() => {
    const items = motivos
      .filter((item) => item.activo || item.id === cita?.motivoCitaId)
      .map((item) => ({
        label: `${item.nombre}${!item.activo ? " (inactivo)" : ""}`,
        value: String(item.id),
      }));
    return createListCollection({ items });
  }, [motivos, cita?.motivoCitaId]);

  const collectionEspecies = useMemo(
    () =>
      createListCollection({
        items: (especies.data ?? []).map((especie) => ({
          label: especie.nombre,
          value: String(especie.id),
        })),
      }),
    [especies.data],
  );

  // La especie es obligatoria en la ficha del paciente. Se preselecciona la
  // más común para que agendar a un perro no exija un clic de más.
  const especiePredeterminada = useMemo(() => {
    const lista = especies.data ?? [];
    const predeterminada =
      lista.find((especie) => especie.nombre === "Perro") ?? lista[0];
    return predeterminada ? String(predeterminada.id) : "";
  }, [especies.data]);
  const especieSeleccionada = especieId || especiePredeterminada;

  function seleccionarPaciente(seleccionado: PacienteAgenda) {
    setPaciente(seleccionado);
    setModoNuevo(false);
    setWhatsapp(
      seleccionado.cliente?.whatsapp ?? seleccionado.cliente?.telefono ?? "",
    );
    setBusquedaPaciente("");
    setBusquedaActiva(false);
    setErrorValidacion("");
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!paciente && !modoNuevo) {
      setErrorValidacion("Buscá y seleccioná un paciente.");
      return;
    }
    if (!paciente && modoNuevo) {
      if (duenioNombres.trim().length < 2) {
        setErrorValidacion("Ingresá el nombre del dueño.");
        return;
      }
      if (!nombreMascota.trim()) {
        setErrorValidacion("Ingresá el nombre de la mascota.");
        return;
      }
      if (!especieSeleccionada) {
        setErrorValidacion("Seleccioná la especie de la mascota.");
        return;
      }
      if (whatsapp.trim().length < 6) {
        setErrorValidacion("Ingresá el WhatsApp del contacto.");
        return;
      }
    }
    if (!motivoCitaId) {
      setErrorValidacion("Seleccioná un motivo para la cita.");
      return;
    }
    if (!fecha || !hora) {
      setErrorValidacion("Completá la fecha y la hora de la cita.");
      return;
    }

    const necesitaTraslado =
      trasladoIda === "veterinaria" || trasladoVuelta === "veterinaria";
    if (necesitaTraslado && !trasladoDireccion.trim()) {
      setErrorValidacion(
        "Indicá la dirección donde la veterinaria busca o entrega a la mascota.",
      );
      return;
    }
    const recogidaIso =
      trasladoIda === "veterinaria"
        ? isoDesdeFechaHoraLocal(trasladoHoraRecogida)
        : null;
    const retiroIso = isoDesdeFechaHoraLocal(trasladoHoraRetiro);
    if (
      trasladoIda === "veterinaria" &&
      trasladoVuelta === "veterinaria" &&
      recogidaIso &&
      retiroIso &&
      new Date(retiroIso).getTime() <= new Date(recogidaIso).getTime()
    ) {
      setErrorValidacion(
        "La hora de retiro debe ser posterior a la hora de recogida.",
      );
      return;
    }

    const inicio = fechaHora(fechaDesdeClave(fecha), hora);
    const fin = new Date(
      new Date(inicio).getTime() + Number(duracion) * 60_000,
    ).toISOString();
    setErrorValidacion("");

    const base: DatosCita = {
      motivoCitaId: Number(motivoCitaId),
      whatsapp: whatsapp.trim() || null,
      veterinarioId: veterinarioId ? Number(veterinarioId) : null,
      fechaInicio: inicio,
      fechaFin: fin,
      notas: notas.trim() || null,
      traslado: {
        ida: trasladoIda,
        vuelta: trasladoVuelta,
        direccion: necesitaTraslado ? trasladoDireccion.trim() || null : null,
        referencia: trasladoReferencia.trim() || null,
        horaRecogida: recogidaIso,
        horaRetiro: retiroIso,
        personalRecogidaId:
          trasladoIda === "veterinaria" && personalRecogidaId
            ? Number(personalRecogidaId)
            : null,
        personalRetiroId:
          trasladoVuelta === "veterinaria" && personalRetiroId
            ? Number(personalRetiroId)
            : null,
      },
    };

    if (paciente) {
      await alGuardar({ ...base, pacienteId: paciente.id });
      return;
    }

    const nuevoPaciente: PacienteNuevoCita = {
      nombre: nombreMascota.trim(),
      especieId: Number(especieSeleccionada),
      cliente: {
        nombres: duenioNombres.trim(),
        apellidos: duenioApellidos.trim() || null,
        whatsapp: whatsapp.trim(),
      },
    };
    await alGuardar({ ...base, nuevoPaciente });
  }

  return (
    <chakra.form id="agenda-cita-form" onSubmit={enviar}>
      <Flex direction="column" gap="4">
        <Box>
          <Flex align="center" justify="space-between" gap="2" mb="1.5">
            <Text fontSize="sm" fontWeight="semibold">
              {modoNuevo && !paciente ? "Cliente y mascota nuevos" : "Paciente"}
              <chakra.span color="danger.fg"> *</chakra.span>
            </Text>
            {!paciente && (
              <Button
                size="xs"
                variant="ghost"
                colorPalette="brand"
                onClick={() => {
                  setModoNuevo((actual) => !actual);
                  setBusquedaActiva(false);
                  setErrorValidacion("");
                }}
              >
                {modoNuevo ? (
                  "Buscar paciente existente"
                ) : (
                  <>
                    <UserPlus size={14} />
                    Cliente nuevo
                  </>
                )}
              </Button>
            )}
          </Flex>
          {paciente ? (
            <Flex
              align="center"
              gap="3"
              borderWidth="1px"
              borderColor="brand.muted"
              borderRadius="md"
              bg="brand.subtle"
              p="3"
            >
              <AvatarMascota
                nombre={paciente.nombre}
                fotoUrl={paciente.fotoUrl}
                size="md"
                detalle={[paciente.especie?.nombre, nombreCliente(paciente)]
                  .filter(Boolean)
                  .join(" · ")}
              />
              <Box minW={0} flex="1">
                <Text fontSize="sm" fontWeight="semibold" color="ink.900">
                  {paciente.nombre}
                  {paciente.especie ? ` · ${paciente.especie.nombre}` : ""}
                </Text>
                <Text fontSize="xs" color="ink.600" truncate>
                  {nombreCliente(paciente)}
                  {whatsapp ? ` · ${whatsapp}` : ""}
                </Text>
              </Box>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  setPaciente(null);
                  setBusquedaActiva(true);
                }}
                aria-label="Cambiar paciente"
              >
                <X size={15} />
              </Button>
            </Flex>
          ) : modoNuevo ? (
            <Box
              borderWidth="1px"
              borderColor="ink.200"
              borderRadius="md"
              bg="surface"
              p="3"
            >
              <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="3">
                <CampoFormulario etiqueta="Nombre del dueño" requerido>
                  <Input
                    value={duenioNombres}
                    onChange={(event) => setDuenioNombres(event.target.value)}
                    placeholder="Ej. María González"
                    maxLength={150}
                    autoComplete="name"
                    bg="surface"
                    borderColor="ink.200"
                    size="sm"
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Apellido del dueño">
                  <Input
                    value={duenioApellidos}
                    onChange={(event) => setDuenioApellidos(event.target.value)}
                    placeholder="Opcional"
                    maxLength={150}
                    bg="surface"
                    borderColor="ink.200"
                    size="sm"
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Nombre de la mascota" requerido>
                  <Input
                    value={nombreMascota}
                    onChange={(event) => setNombreMascota(event.target.value)}
                    placeholder="Ej. Luna"
                    maxLength={120}
                    bg="surface"
                    borderColor="ink.200"
                    size="sm"
                  />
                </CampoFormulario>
                <CampoFormulario etiqueta="Especie" requerido>
                  <Select.Root
                    collection={collectionEspecies}
                    value={[especieSeleccionada]}
                    onValueChange={(e) => setEspecieId(e.value[0] ?? "")}
                    disabled={especies.isPending || especies.isError}
                    size="sm"
                  >
                    <Select.Trigger bg="surface" borderColor="ink.200">
                      <Select.ValueText
                        placeholder={
                          especies.isPending
                            ? "Cargando especies…"
                            : "Seleccioná la especie"
                        }
                      />
                    </Select.Trigger>
                    <Select.Content>
                      {(especies.data ?? []).map((especie) => (
                        <Select.Item
                          key={especie.id}
                          item={{
                            label: especie.nombre,
                            value: String(especie.id),
                          }}
                        >
                          {especie.nombre}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </CampoFormulario>
              </Grid>
              <Text fontSize="xs" color="ink.500" mt="3">
                Se creará la ficha del cliente y de la mascota junto con la
                cita. Si el dueño ya está registrado, buscalo arriba para no
                duplicarlo. El documento se puede completar después desde
                Clientes.
              </Text>
              {especies.isError && (
                <Text fontSize="xs" color="danger.fg" mt="2" role="alert">
                  No se pudieron cargar las especies:{" "}
                  {mensajeDeError(especies.error)}
                </Text>
              )}
            </Box>
          ) : (
            <Box position="relative">
              <Flex
                align="center"
                gap="2"
                borderWidth="1px"
                borderColor="ink.200"
                borderRadius="md"
                px="3"
                bg="surface"
                _focusWithin={{
                  borderColor: "brand.500",
                  boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
                }}
              >
                <Search size={17} color="var(--chakra-colors-ink-400)" />
                <Input
                  value={busquedaPaciente}
                  onFocus={() => setBusquedaActiva(true)}
                  onChange={(event) => setBusquedaPaciente(event.target.value)}
                  placeholder="Buscar por mascota o responsable…"
                  aria-label="Buscar paciente"
                  border="none"
                  outline="none"
                  bg="transparent"
                  _focus={{ border: "none", boxShadow: "none" }}
                  py="2.5"
                  fontSize="sm"
                  w="full"
                />
              </Flex>
              {busquedaActiva && busquedaPaciente.trim().length >= 2 && (
                <Box
                  position="absolute"
                  top="calc(100% + 4px)"
                  left="0"
                  right="0"
                  zIndex="popover"
                  bg="surface"
                  borderWidth="1px"
                  borderColor="ink.200"
                  borderRadius="md"
                  boxShadow="lg"
                  overflow="hidden"
                  maxH="15rem"
                  overflowY="auto"
                >
                  {esperandoBusqueda || pacientes.isPending ? (
                    <Flex align="center" gap="2" px="3" py="3">
                      <Spinner size="xs" color="brand.500" />
                      <Text fontSize="sm" color="ink.500">
                        Buscando pacientes…
                      </Text>
                    </Flex>
                  ) : pacientes.isError ? (
                    <Text role="alert" fontSize="sm" color="danger.fg" p="3">
                      No se pudieron buscar pacientes:{" "}
                      {mensajeDeError(pacientes.error)}
                    </Text>
                  ) : pacientes.data?.length ? (
                    pacientes.data.map((resultado) => (
                      <Button
                        key={resultado.id}
                        variant="ghost"
                        justifyContent="flex-start"
                        w="full"
                        h="auto"
                        borderRadius="0"
                        px="3"
                        py="2.5"
                        onClick={() => seleccionarPaciente(resultado)}
                      >
                        <AvatarMascota
                          nombre={resultado.nombre}
                          fotoUrl={resultado.fotoUrl}
                          size="sm"
                          detalle={[
                            resultado.especie?.nombre,
                            nombreCliente(resultado),
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        />
                        <Box textAlign="left" minW={0}>
                          <Text fontSize="sm" fontWeight="semibold">
                            {resultado.nombre}
                            {resultado.especie
                              ? ` · ${resultado.especie.nombre}`
                              : ""}
                          </Text>
                          <Text fontSize="xs" color="ink.500" truncate>
                            {nombreCliente(resultado)}
                            {(resultado.cliente?.whatsapp ??
                            resultado.cliente?.telefono)
                              ? ` · ${resultado.cliente.whatsapp ?? resultado.cliente.telefono}`
                              : ""}
                          </Text>
                        </Box>
                      </Button>
                    ))
                  ) : (
                    <Box p="3">
                      <Text fontSize="sm" color="ink.500">
                        No encontramos pacientes con ese nombre.
                      </Text>
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette="brand"
                        mt="1.5"
                        onClick={() => {
                          setModoNuevo(true);
                          setBusquedaActiva(false);
                          setErrorValidacion("");
                        }}
                      >
                        <UserPlus size={14} />
                        Registrar cliente nuevo
                      </Button>
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          )}
        </Box>

        <CampoFormulario etiqueta="WhatsApp del contacto" requerido={modoNuevo}>
          <Input
            type="tel"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            placeholder="Ej. 0981123456"
            maxLength={30}
            autoComplete="tel"
            required={modoNuevo}
            bg="surface"
            borderColor="ink.200"
            size="sm"
          />
        </CampoFormulario>

        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="3">
          <CampoFormulario etiqueta="Fecha" requerido>
            <Input
              type="date"
              value={fecha}
              onChange={(event) => setFecha(event.target.value)}
              min={hoy}
              required
              bg="surface"
              borderColor="ink.200"
              size="sm"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Hora de inicio" requerido>
            <Input
              type="time"
              value={hora}
              onChange={(event) => setHora(event.target.value)}
              required
              bg="surface"
              borderColor="ink.200"
              size="sm"
            />
          </CampoFormulario>
          <CampoFormulario etiqueta="Duración">
            <Select.Root
              collection={collectionDuracion}
              value={[duracion]}
              onValueChange={(e) => setDuracion(e.value[0] ?? "30")}
              size="sm"
            >
              <Select.Trigger bg="surface" borderColor="ink.200">
                <Select.ValueText placeholder="Seleccionar duración" />
              </Select.Trigger>
              <Select.Content>
                {[15, 30, 45, 60, 90, 120].map((minutos) => (
                  <Select.Item
                    key={minutos}
                    item={{
                      label:
                        minutos < 60
                          ? `${minutos} minutos`
                          : `${minutos / 60} ${minutos === 60 ? "hora" : "horas"}`,
                      value: String(minutos),
                    }}
                  >
                    {minutos < 60
                      ? `${minutos} minutos`
                      : `${minutos / 60} ${minutos === 60 ? "hora" : "horas"}`}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </CampoFormulario>
          <CampoFormulario etiqueta="Veterinario">
            <Select.Root
              collection={collectionVeterinarios}
              value={[veterinarioId]}
              onValueChange={(e) => setVeterinarioId(e.value[0] ?? "")}
              size="sm"
            >
              <Select.Trigger bg="surface" borderColor="ink.200">
                <Select.ValueText placeholder="Sin asignar" />
              </Select.Trigger>
              <Select.Content>
                <Select.Item item={{ label: "Sin asignar", value: "" }}>
                  Sin asignar
                </Select.Item>
                {veterinarios.map((veterinario) => (
                  <Select.Item
                    key={veterinario.id}
                    item={{
                      label: `${nombreVeterinario(veterinario)}${veterinario.especialidad ? ` · ${veterinario.especialidad}` : ""}`,
                      value: String(veterinario.id),
                    }}
                  >
                    {nombreVeterinario(veterinario)}
                    {veterinario.especialidad
                      ? ` · ${veterinario.especialidad}`
                      : ""}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </CampoFormulario>
        </Grid>

        {errorDeCargaVeterinarios && (
          <Text color="danger.fg" fontSize="sm" role="alert">
            No se pudo cargar el equipo: {errorDeCargaVeterinarios}
          </Text>
        )}

        <CampoFormulario etiqueta="Motivo de la cita" requerido>
          <Flex align="center" gap="2">
            {motivos.find((item) => String(item.id) === motivoCitaId) && (
              <Box
                w="3"
                h="3"
                borderRadius="full"
                bg={
                  motivos.find((item) => String(item.id) === motivoCitaId)
                    ?.color
                }
                flexShrink={0}
              />
            )}
            <Select.Root
              collection={collectionMotivos}
              value={[motivoCitaId]}
              onValueChange={(e) => setMotivoCitaId(e.value[0] ?? "")}
              disabled={cargandoMotivos || Boolean(errorDeCargaMotivos)}
              size="sm"
              width="full"
            >
              <Select.Trigger bg="surface" borderColor="ink.200">
                <Select.ValueText
                  placeholder={
                    cargandoMotivos
                      ? "Cargando motivos…"
                      : "Seleccioná un motivo"
                  }
                />
              </Select.Trigger>
              <Select.Content>
                {motivos
                  .filter(
                    (item) => item.activo || item.id === cita?.motivoCitaId,
                  )
                  .map((item) => (
                    <Select.Item
                      key={item.id}
                      item={{
                        label: `${item.nombre}${!item.activo ? " (inactivo)" : ""}`,
                        value: String(item.id),
                      }}
                    >
                      {item.nombre}
                      {!item.activo ? " (inactivo)" : ""}
                    </Select.Item>
                  ))}
              </Select.Content>
            </Select.Root>
          </Flex>
        </CampoFormulario>

        {errorDeCargaMotivos && (
          <Text color="danger.fg" fontSize="sm" role="alert">
            No se pudo cargar el catálogo de motivos: {errorDeCargaMotivos}
          </Text>
        )}
                <FormularioTraslado
          valores={{
            ida: trasladoIda,
            vuelta: trasladoVuelta,
            direccion: trasladoDireccion,
            referencia: trasladoReferencia,
            horaRecogida: trasladoHoraRecogida,
            horaRetiro: trasladoHoraRetiro,
            personalRecogidaId,
            personalRetiroId,
          }}
          cambiar={{
            ida: setTrasladoIda,
            vuelta: setTrasladoVuelta,
            direccion: setTrasladoDireccion,
            referencia: setTrasladoReferencia,
            horaRecogida: setTrasladoHoraRecogida,
            horaRetiro: setTrasladoHoraRetiro,
            personalRecogidaId: setPersonalRecogidaId,
            personalRetiroId: setPersonalRetiroId,
          }}
          personal={personal}
          errorPersonal={errorDeCargaPersonal}
        />

        <CampoFormulario etiqueta="Notas internas">
          <Textarea
            value={notas}
            onChange={(event) => setNotas(event.target.value)}
            placeholder="Información útil para el equipo (opcional)"
            maxLength={5000}
            rows={3}
            resize="vertical"
            bg="surface"
            borderColor="ink.200"
            size="sm"
          />
        </CampoFormulario>

        {errorValidacion && (
          <Text color="danger.fg" fontSize="sm" role="alert">
            {errorValidacion}
          </Text>
        )}
      </Flex>
    </chakra.form>
  );
}

function CampoFormulario({
  etiqueta,
  requerido,
  children,
}: {
  etiqueta: string;
  requerido?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Box>
      <Text fontSize="sm" fontWeight="semibold" mb="1.5">
        {etiqueta}
        {requerido && <chakra.span color="danger.fg"> *</chakra.span>}
      </Text>
      <Box>{children}</Box>
    </Box>
  );
}

function AdministrarMotivosDialog({
  abierto,
  puedeEditar,
  alCerrar,
}: {
  abierto: boolean;
  puedeEditar: boolean;
  alCerrar: () => void;
}) {
  const motivos = useMotivosAgenda();
  const crear = useCrearMotivoAgenda();
  const actualizar = useActualizarMotivoAgenda();
  const cambiarEstado = useCambiarEstadoMotivoAgenda();
  const [formularioVisible, setFormularioVisible] = useState(false);
  const [motivoEditando, setMotivoEditando] = useState<MotivoCitaAgenda | null>(
    null,
  );
  const [nombre, setNombre] = useState("");
  const [color, setColor] = useState("#0D9E87");
  const [error, setError] = useState("");
  const guardando = crear.isPending || actualizar.isPending;

  function nuevoMotivo() {
    setMotivoEditando(null);
    setNombre("");
    setColor("#0D9E87");
    setError("");
    setFormularioVisible(true);
  }

  function editarMotivo(motivo: MotivoCitaAgenda) {
    setMotivoEditando(motivo);
    setNombre(motivo.nombre);
    setColor(motivo.color);
    setError("");
    setFormularioVisible(true);
  }

  async function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nombre.trim()) {
      setError("Ingresá un nombre para el motivo.");
      return;
    }

    const datos: DatosMotivoCita = {
      nombre: nombre.trim(),
      color: color.toUpperCase(),
    };
    try {
      if (motivoEditando) {
        await actualizar.mutateAsync({
          id: motivoEditando.id,
          datos,
        });
      } else {
        await crear.mutateAsync(datos);
      }
      toaster.success({
        title: motivoEditando ? "Motivo actualizado" : "Motivo creado",
        description: datos.nombre,
      });
      setFormularioVisible(false);
      setMotivoEditando(null);
      setNombre("");
      setColor("#0D9E87");
      setError("");
    } catch (error) {
      const descripcion = mensajeDeError(error);
      setError(descripcion);
      toaster.error({
        title: "No se pudo guardar el motivo",
        description: descripcion,
      });
    }
  }

  async function alternarEstado(motivo: MotivoCitaAgenda) {
    try {
      await cambiarEstado.mutateAsync({
        id: motivo.id,
        activo: !motivo.activo,
      });
      toaster.success({
        title: motivo.activo ? "Motivo desactivado" : "Motivo reactivado",
        description: motivo.nombre,
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo cambiar el estado",
        description: mensajeDeError(error),
      });
    }
  }

  return (
    <DialogRoot
      open={abierto}
      onOpenChange={(detalle) => {
        if (!detalle.open) {
          setFormularioVisible(false);
          alCerrar();
        }
      }}
      size="lg"
    >
      <DialogContent
        maxW="42rem"
        borderRadius="xl"
        p="0"
        overflow="hidden"
        position="relative"
      >
        <DialogHeader px="5" py="4" pr="14" bg="brand.800" color="white">
          <DialogTitle fontSize="lg" fontWeight="bold">
            Motivos de las citas
          </DialogTitle>
          <Text fontSize="sm" color="brand.100" mt="1">
            Definí categorías y colores para reconocer cada turno en el
            calendario.
          </Text>
        </DialogHeader>
        <chakra.button
          type="button"
          position="absolute"
          top="3"
          right="3"
          zIndex="1"
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="9"
          h="9"
          borderRadius="full"
          bg="brand.700"
          color="white"
          aria-label="Cerrar motivos"
          onClick={() => {
            setFormularioVisible(false);
            alCerrar();
          }}
        >
          <X size={18} />
        </chakra.button>
        <DialogBody p={{ base: "4", md: "5" }}>
          <Flex
            align={{ base: "stretch", sm: "center" }}
            justify="space-between"
            gap="3"
            mb="4"
            direction={{ base: "column", sm: "row" }}
          >
            <Box>
              <Heading as="h3" size="sm" color="ink.900">
                Catálogo de motivos
              </Heading>
              <Text fontSize="xs" color="ink.500" mt="1">
                Las citas existentes mantienen su motivo aunque lo desactives.
              </Text>
            </Box>
            {puedeEditar && !formularioVisible && (
              <Button
                size="sm"
                colorPalette="brand"
                onClick={nuevoMotivo}
                flexShrink={0}
              >
                <Plus size={15} />
                Agregar motivo
              </Button>
            )}
          </Flex>

          {formularioVisible && (
            <chakra.form
              onSubmit={guardar}
              borderWidth="1px"
              borderColor="brand.muted"
              borderRadius="lg"
              bg="brand.subtle"
              p="4"
              mb="4"
            >
              <Text fontSize="sm" fontWeight="semibold" mb="3">
                {motivoEditando ? "Editar motivo" : "Nuevo motivo"}
              </Text>
              <Grid
                templateColumns={{ base: "1fr", sm: "minmax(0, 1fr) auto" }}
                alignItems="end"
                gap="3"
              >
                <CampoFormulario etiqueta="Nombre del motivo" requerido>
                  <Input
                    value={nombre}
                    onChange={(event) => setNombre(event.target.value)}
                    placeholder="Ej.: Vacuna, Control, Peluquería"
                    maxLength={100}
                    required
                    bg="surface"
                    borderColor="ink.200"
                    size="sm"
                  />
                </CampoFormulario>
                <Flex align="center" gap="2">
                  <Input
                    type="color"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                    aria-label="Color del motivo"
                    w="3rem"
                    h="2.75rem"
                    p="1"
                    borderWidth="1px"
                    borderColor="ink.200"
                    borderRadius="md"
                    bg="surface"
                    cursor="pointer"
                  />
                  <Input
                    value={color.toUpperCase()}
                    onChange={(event) => {
                      const valor = event.target.value;
                      if (/^#[\da-f]{0,6}$/i.test(valor)) setColor(valor);
                    }}
                    onBlur={() => {
                      if (!/^#[\da-f]{6}$/i.test(color)) {
                        setColor("#0D9E87");
                      }
                    }}
                    aria-label="Código hexadecimal del color"
                    maxLength={7}
                    w="6.5rem"
                    size="sm"
                    px="2"
                    borderWidth="1px"
                    borderColor="ink.200"
                    borderRadius="md"
                    bg="surface"
                  />
                </Flex>
              </Grid>
              {error && (
                <Text color="danger.fg" fontSize="sm" mt="2" role="alert">
                  {error}
                </Text>
              )}
              <Flex justify="flex-end" gap="2" mt="4">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setFormularioVisible(false)}
                  disabled={guardando}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  type="submit"
                  colorPalette="brand"
                  loading={guardando}
                >
                  {motivoEditando ? "Guardar cambios" : "Crear motivo"}
                </Button>
              </Flex>
            </chakra.form>
          )}

          {motivos.isPending ? (
            <Flex align="center" justify="center" gap="2" py="8">
              <Spinner size="sm" color="brand.500" />
              <Text fontSize="sm" color="ink.500">
                Cargando motivos…
              </Text>
            </Flex>
          ) : motivos.isError ? (
            <Flex direction="column" align="center" gap="3" py="6">
              <Text fontSize="sm" color="danger.fg" role="alert">
                No se pudo cargar el catálogo: {mensajeDeError(motivos.error)}
              </Text>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void motivos.refetch()}
              >
                Reintentar
              </Button>
            </Flex>
          ) : motivos.data?.length ? (
            <Flex direction="column" gap="2">
              {motivos.data.map((motivo) => (
                <Flex
                  key={motivo.id}
                  align="center"
                  gap="3"
                  px="3"
                  py="2.5"
                  borderWidth="1px"
                  borderColor="ink.100"
                  borderRadius="md"
                  opacity={motivo.activo ? 1 : 0.62}
                >
                  <Box
                    w="3"
                    h="9"
                    borderRadius="full"
                    bg={motivo.color}
                    flexShrink={0}
                  />
                  <Box minW={0} flex="1">
                    <Flex align="center" gap="2" wrap="wrap">
                      <Text fontSize="sm" fontWeight="semibold" color="ink.900">
                        {motivo.nombre}
                      </Text>
                      {motivo.predeterminado && (
                        <Badge colorPalette="brand" variant="subtle" size="sm">
                          Inicial
                        </Badge>
                      )}
                      {!motivo.activo && (
                        <Badge colorPalette="gray" variant="subtle" size="sm">
                          Inactivo
                        </Badge>
                      )}
                    </Flex>
                    <Text fontSize="xs" color="ink.500">
                      {motivo.color.toUpperCase()}
                    </Text>
                  </Box>
                  {puedeEditar && (
                    <Flex align="center" gap="1" flexShrink={0}>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => editarMotivo(motivo)}
                        aria-label={`Editar ${motivo.nombre}`}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        size="xs"
                        variant="ghost"
                        colorPalette={motivo.activo ? "danger" : "success"}
                        onClick={() => void alternarEstado(motivo)}
                        loading={cambiarEstado.isPending}
                        aria-label={
                          motivo.activo
                            ? `Desactivar ${motivo.nombre}`
                            : `Reactivar ${motivo.nombre}`
                        }
                      >
                        {motivo.activo ? (
                          <Trash2 size={14} />
                        ) : (
                          <RotateCcw size={14} />
                        )}
                      </Button>
                    </Flex>
                  )}
                </Flex>
              ))}
            </Flex>
          ) : (
            <Text fontSize="sm" color="ink.500" textAlign="center" py="6">
              Aún no hay motivos en el catálogo.
            </Text>
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}


function DetalleCita({
  cita,
  abierto,
  puedeEditar,
  puedeCancelar,
  guardando,
  guardandoTraslado,
  alCerrar,
  alEditar,
  alCambiarEstado,
  alActualizarTraslado,
  alCambiarEstadoTraslado,
  alMarcarLista,
  alRecibir,
  recibiendoMascota,
}: {
  cita: CitaAgenda | null;
  abierto: boolean;
  puedeEditar: boolean;
  puedeCancelar: boolean;
  guardando: boolean;
  guardandoTraslado: boolean;
  alCerrar: () => void;
  alEditar: (cita: CitaAgenda) => void;
  alCambiarEstado: (estado: EstadoCita) => void;
  alActualizarTraslado: (datos: Partial<DatosTrasladoCita>) => void;
  alCambiarEstadoTraslado: (
    tramo: "recogida" | "retiro",
    estado: Exclude<EstadoTrasladoCita, "no_aplica">,
  ) => void;
  alMarcarLista: (listo: boolean) => void;
  alRecibir: () => void;
  recibiendoMascota: boolean;
}) {
  const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);

  return (
    <DialogRoot
      open={abierto}
      onOpenChange={(detalle) => {
        if (!detalle.open) alCerrar();
      }}
      size="sm"
    >
      <DialogContent
        maxW="30rem"
        borderRadius="xl"
        p="0"
        overflow="hidden"
        position="relative"
        display="flex"
        flexDirection="column"
      >
        {cita && (
          <>
            <DialogHeader
              px="5"
              py="4"
              pr="14"
              bg="brand.800"
              color="white"
              flexShrink="0"
            >
              <DialogTitle fontSize="lg" fontWeight="bold">
                Detalle de la cita
              </DialogTitle>
              <Text fontSize="sm" color="brand.100" mt="1">
                {fechaFormateada(cita.fechaInicio)} ·{" "}
                {formatHora(cita.fechaInicio)}–{formatHora(cita.fechaFin)}
              </Text>
            </DialogHeader>
            <chakra.button
              type="button"
              position="absolute"
              top="3"
              right="3"
              zIndex="1"
              display="flex"
              alignItems="center"
              justifyContent="center"
              w="9"
              h="9"
              borderRadius="full"
              bg="brand.700"
              color="white"
              aria-label="Cerrar detalle"
              onClick={alCerrar}
            >
              <X size={18} />
            </chakra.button>
            <DialogBody p="5" flex="1" minH="0" overflowY="auto">
              <Flex align="center" gap="3" mb="5">
                <AvatarMascota
                  nombre={cita.paciente.nombre}
                  fotoUrl={cita.paciente.fotoUrl}
                  size="lg"
                  detalle={[
                    cita.paciente.especie?.nombre,
                    nombreCliente(cita.paciente),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                />
                <Box minW={0}>
                  <Heading size="md" color="ink.900">
                    {cita.paciente.nombre}
                  </Heading>
                  <Text fontSize="sm" color="ink.600">
                    {cita.paciente.especie?.nombre ?? "Paciente"} ·{" "}
                    {nombreCliente(cita.paciente)}
                  </Text>
                </Box>
              </Flex>

              <Grid templateColumns="1fr 1fr" gap="4" mb="4">
                <DetalleCampo
                  etiqueta="Estado"
                  valor={
                    <Badge
                      colorPalette={tonoEstado(cita.estado)}
                      variant="subtle"
                    >
                      {ESTADOS[cita.estado].etiqueta}
                    </Badge>
                  }
                />
                <DetalleCampo
                  etiqueta="Veterinario"
                  valor={nombreVeterinario(cita.veterinario)}
                />
                <DetalleCampo
                  etiqueta="Motivo"
                  valor={nombreMotivoCita(cita)}
                />
                <DetalleCampo
                  etiqueta="WhatsApp de la cita"
                  valor={cita.whatsapp ?? "No registrado"}
                />
              </Grid>
              {cita.notas && (
                <Box bg="ink.50" borderRadius="md" p="3" mb="4">
                  <Text fontSize="xs" fontWeight="semibold" color="ink.600">
                    Notas
                  </Text>
                  <Text fontSize="sm" color="ink.800" mt="1">
                    {cita.notas}
                  </Text>
                </Box>
              )}

              <DetalleTrasladoCita
                cita={cita}
                puedeEditar={puedeEditar}
                guardando={guardandoTraslado}
                alActualizarTraslado={alActualizarTraslado}
                alCambiarEstadoTraslado={alCambiarEstadoTraslado}
                alMarcarLista={alMarcarLista}
                alRecibir={alRecibir}
                recibiendo={recibiendoMascota}
              />

              <Flex gap="2" wrap="wrap" mt="5">
                {puedeEditar &&
                  cita.estado === "pendiente" &&
                  estadoEditable(cita.estado) && (
                    <Button
                      size="sm"
                      colorPalette="success"
                      onClick={() => alCambiarEstado("confirmada")}
                      loading={guardando}
                    >
                      <Check size={15} />
                      Confirmar
                    </Button>
                  )}
                {puedeEditar && estadoEditable(cita.estado) && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => alEditar(cita)}
                  >
                    Editar cita
                  </Button>
                )}
                {puedeEditar &&
                  cita.estado === "confirmada" &&
                  estadoEditable(cita.estado) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => alCambiarEstado("en_curso")}
                      loading={guardando}
                    >
                      <Stethoscope size={15} />
                      Iniciar atención
                    </Button>
                  )}
                {puedeEditar && cita.estado === "en_curso" && (
                  <Button
                    size="sm"
                    colorPalette="success"
                    onClick={() => alCambiarEstado("atendida")}
                    loading={guardando}
                  >
                    <Check size={15} />
                    Marcar atendida
                  </Button>
                )}
                {puedeEditar &&
                  ["pendiente", "confirmada"].includes(cita.estado) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => alCambiarEstado("no_asistio")}
                      loading={guardando}
                    >
                      Marcar inasistencia
                    </Button>
                  )}
                {puedeCancelar && estadoEditable(cita.estado) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    colorPalette="danger"
                    onClick={() => setConfirmandoCancelacion(true)}
                    loading={guardando}
                  >
                    Cancelar cita
                  </Button>
                )}
              </Flex>
              {confirmandoCancelacion && (
                <Flex
                  align={{ base: "stretch", sm: "center" }}
                  justify="space-between"
                  gap="3"
                  mt="4"
                  p="3"
                  borderRadius="md"
                  bg="danger.subtle"
                  direction={{ base: "column", sm: "row" }}
                >
                  <Text fontSize="sm" color="danger.fg">
                    ¿Querés cancelar esta cita? No se puede deshacer.
                  </Text>
                  <Flex gap="2" flexShrink={0}>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setConfirmandoCancelacion(false)}
                    >
                      Volver
                    </Button>
                    <Button
                      size="xs"
                      colorPalette="danger"
                      onClick={() => {
                        setConfirmandoCancelacion(false);
                        alCambiarEstado("cancelada");
                      }}
                      loading={guardando}
                    >
                      Confirmar cancelación
                    </Button>
                  </Flex>
                </Flex>
              )}
            </DialogBody>
          </>
        )}
      </DialogContent>
    </DialogRoot>
  );
}

function estadoEditable(estado: EstadoCita) {
  return !["atendida", "cancelada", "no_asistio"].includes(estado);
}

function DetalleCampo({
  etiqueta,
  valor,
}: {
  etiqueta: string;
  valor: React.ReactNode;
}) {
  return (
    <Box>
      <Text fontSize="xs" color="ink.500" mb="1">
        {etiqueta}
      </Text>
      <Text fontSize="sm" fontWeight="medium" color="ink.800">
        {valor}
      </Text>
    </Box>
  );
}