import {
  Badge,
  Box,
  Button,
  EmptyState,
  Flex,
  Grid,
  IconButton,
  Input,
  NativeSelect,
  Skeleton,
  Stack,
  Text,
  VStack,
  chakra,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Ban,
  Banknote,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Columns2,
  Pencil,
  Play,
  Plus,
  Scissors,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { DataTable } from "@/components/data/DataTable";
import { AvatarMascota } from "@/components/data/FotoMascota";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import { urlDeArchivo } from "@/services/api";
import type {
  EstadoGrooming,
  GroomingSesion,
} from "@/types/dominio";
import { GroomingForm } from "./GroomingForm";
import {
  CampoFoto,
  ComparadorFotos,
  EstadoBadge,
  EstilosGrooming,
  FlujoEstado,
  MarcoImagen,
  VisorFoto,
  animEntrada,
} from "./GroomingPartes";
import {
  ESTADOS_GROOMING,
  GROOMING_POR_PAGINA,
  colorEstadoGrooming,
  etiquetaEstadoGrooming,
  useActualizarGroomingSesion,
  useCambiarEstadoGrooming,
  useGroomingDetalle,
  useGroomingResumen,
  useGroomingSesiones,
  usePeluquerosGrooming,
  type GroomingFormData,
} from "./grooming.service";

/* ─────────────────────────────────── Utilidades ─────────────────────────────────── */

type Periodo = "todas" | "hoy" | "semana" | "mes";

function rangoPeriodo(periodo: Periodo): { desde?: string; hasta?: string } {
  if (periodo === "todas") return {};

  const ahora = new Date();
  const hasta = ahora.toISOString();
  const desde = new Date(ahora);

  if (periodo === "hoy") {
    desde.setHours(0, 0, 0, 0);
  } else if (periodo === "semana") {
    const dia = desde.getDay();
    const diasDesdeLunes = dia === 0 ? 6 : dia - 1;
    desde.setDate(desde.getDate() - diasDesdeLunes);
    desde.setHours(0, 0, 0, 0);
  } else {
    desde.setDate(1);
    desde.setHours(0, 0, 0, 0);
  }

  return { desde: desde.toISOString(), hasta };
}

function fechaHora(valor: string) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return "Fecha inválida";
  return new Intl.DateTimeFormat("es-PY", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(fecha);
}

function diaYHora(valor: string) {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) {
    return { dia: "Fecha inválida", hora: "" };
  }
  return {
    dia: new Intl.DateTimeFormat("es-PY", { dateStyle: "medium" }).format(fecha),
    hora: new Intl.DateTimeFormat("es-PY", { timeStyle: "short" }).format(fecha),
  };
}

function duracion(sesion: GroomingSesion) {
  if (!sesion.fechaFin) return null;
  const inicio = new Date(sesion.fechaInicio).getTime();
  const fin = new Date(sesion.fechaFin).getTime();
  if (Number.isNaN(inicio) || Number.isNaN(fin) || fin <= inicio) return null;
  const minutos = Math.round((fin - inicio) / 60_000);
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto ? `${horas} h ${resto} min` : `${horas} h`;
}

const formatoMoneda = new Intl.NumberFormat("es-PY", {
  style: "currency",
  currency: "PYG",
  maximumFractionDigits: 0,
});

function precio(valor: string | number) {
  const numero = Number(valor);
  return Number.isFinite(numero) ? formatoMoneda.format(numero) : "—";
}

function nombreResponsable(sesion: GroomingSesion) {
  const cliente = sesion.paciente.cliente;
  if (!cliente) return "Responsable sin registrar";
  return (
    [cliente.nombres, cliente.apellidos].filter(Boolean).join(" ") ||
    cliente.razonSocial ||
    cliente.documento ||
    "Responsable sin registrar"
  );
}

function nombrePeluquero(sesion: GroomingSesion) {
  return sesion.peluquero
    ? `${sesion.peluquero.nombre} ${sesion.peluquero.apellido}`
    : "Sin peluquero asignado";
}

const HORA = new Intl.DateTimeFormat("es-PY", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function horaCita(valor: string) {
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? "—" : HORA.format(fecha);
}

function mensajeEstadoCita(estado: string) {
  const etiquetas: Record<string, string> = {
    pendiente: "Pendiente",
    confirmada: "Confirmada",
    en_curso: "En curso",
    atendida: "Atendida",
    cancelada: "Cancelada",
    no_asistio: "No asistió",
  };
  return etiquetas[estado] ?? estado;
}

/** Paso que sigue en el flujo, o `null` si la sesión ya terminó. */
function siguienteEstado(estado: EstadoGrooming): EstadoGrooming | null {
  if (estado === "pendiente") return "en_proceso";
  if (estado === "en_proceso") return "finalizada";
  return null;
}

const ACCIONES_SIGUIENTE: Record<
  string,
  {
    corto: string;
    largo: string;
    icono: typeof Play;
    paleta: "blue" | "green";
    pista: string;
  }
> = {
  en_proceso: {
    corto: "Iniciar",
    largo: "Iniciar atención",
    icono: Play,
    paleta: "blue",
    pista: "Esperando atención. Iniciá la sesión cuando empiece el servicio.",
  },
  finalizada: {
    corto: "Finalizar",
    largo: "Finalizar sesión",
    icono: Check,
    paleta: "green",
    pista:
      "Se está trabajando. Al finalizar podés cargar la foto de cómo quedó.",
  },
};

function pistaDeEstado(estado: EstadoGrooming) {
  if (estado === "finalizada") return "Servicio completado. Ya cuenta en los ingresos del mes.";
  if (estado === "cancelada") return "La sesión se canceló y ya no se puede modificar.";
  return ACCIONES_SIGUIENTE[siguienteEstado(estado) ?? ""]?.pista ?? "";
}

/* ─────────────────────────────── Componentes de apoyo ─────────────────────────────── */

/** Número que sube suavemente hasta su valor, en vez de cambiar de golpe. */
function NumeroAnimado({
  valor,
  formato,
}: {
  valor: number;
  formato: (numero: number) => string;
}) {
  const [mostrado, setMostrado] = useState(0);
  const previo = useRef(0);

  useEffect(() => {
    const reducir =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducir) {
      previo.current = valor;
      setMostrado(valor);
      return;
    }

    const desde = previo.current;
    const inicio = performance.now();
    const duracionMs = 650;
    let cuadro = 0;

    const paso = (ahora: number) => {
      const avance = Math.min(1, (ahora - inicio) / duracionMs);
      const suave = 1 - Math.pow(1 - avance, 3);
      const actual = desde + (valor - desde) * suave;
      previo.current = actual;
      setMostrado(actual);
      if (avance < 1) cuadro = requestAnimationFrame(paso);
    };

    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);

  return <>{formato(Math.round(mostrado))}</>;
}

function TarjetaResumen({
  icono: Icono,
  etiqueta,
  valor,
  formato,
  detalle,
  color = "brand",
  cargando,
  activa = false,
  onClick,
  indice = 0,
}: {
  icono: typeof Scissors;
  etiqueta: string;
  valor: number;
  formato: (numero: number) => string;
  detalle: string;
  color?: string;
  cargando?: boolean;
  activa?: boolean;
  onClick?: () => void;
  indice?: number;
}) {
  const contenido = (
    <>
      <Flex
        align="center"
        justify="center"
        w="11"
        h="11"
        flexShrink={0}
        borderRadius="xl"
        bg={activa ? `${color}.500` : `${color}.50`}
        color={activa ? "white" : `${color}.600`}
        transition="background 200ms ease, color 200ms ease"
      >
        <Icono size={20} />
      </Flex>
      <Box minW="0" textAlign="left">
        <Text fontSize="xs" fontWeight="medium" color="ink.500" truncate>
          {etiqueta}
        </Text>
        {cargando ? (
          <Skeleton h="6" w="16" mt="1" borderRadius="sm" />
        ) : (
          <Text
            fontSize="xl"
            fontWeight="bold"
            color="ink.900"
            lineHeight="1.2"
            fontVariantNumeric="tabular-nums"
          >
            <NumeroAnimado valor={valor} formato={formato} />
          </Text>
        )}
        <Text fontSize="2xs" color="ink.500" mt="0.5" truncate>
          {activa ? "Filtro aplicado · tocá para quitar" : detalle}
        </Text>
      </Box>
    </>
  );

  const estilos = {
    className: "vs-gr-anim",
    style: animEntrada(indice),
    display: "flex",
    alignItems: "center",
    gap: "3.5",
    bg: "surface",
    borderWidth: "1px",
    borderColor: activa ? `${color}.400` : "ink.200",
    borderRadius: "xl",
    p: { base: "3.5", md: "4" },
    boxShadow: activa
      ? `0 0 0 3px color-mix(in srgb, var(--chakra-colors-${color}-500) 18%, transparent)`
      : undefined,
    transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
  } as const;

  if (!onClick) return <Box {...estilos}>{contenido}</Box>;

  return (
    <chakra.button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      w="full"
      cursor="pointer"
      _hover={{ transform: "translateY(-2px)", boxShadow: "md" }}
      _active={{ transform: "translateY(0)" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}
      {...estilos}
    >
      {contenido}
    </chakra.button>
  );
}

/** Píldora de filtro por estado, con el color de ese estado. */
function ChipEstado({
  etiqueta,
  paleta,
  activo,
  onClick,
}: {
  etiqueta: string;
  paleta?: string;
  activo: boolean;
  onClick: () => void;
}) {
  return (
    <chakra.button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      display="inline-flex"
      alignItems="center"
      gap="2"
      px="3.5"
      py="1.5"
      borderRadius="full"
      borderWidth="1px"
      fontSize="sm"
      fontWeight="medium"
      borderColor={activo ? "noche.900" : "ink.200"}
      bg={activo ? "noche.900" : "surface"}
      color={activo ? "white" : "ink.700"}
      transition="all 160ms ease"
      _hover={activo ? undefined : { borderColor: "ink.400", bg: "ink.50" }}
      _active={{ transform: "scale(0.97)" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}
    >
      {paleta && (
        <Box
          w="2"
          h="2"
          borderRadius="full"
          bg={`${paleta}.500`}
          flexShrink={0}
        />
      )}
      {etiqueta}
    </chakra.button>
  );
}

function Tarjeta({
  children,
  indice = 0,
  ...props
}: { children: React.ReactNode; indice?: number } & React.ComponentProps<typeof Box>) {
  return (
    <Box
      className="vs-gr-anim"
      bg="surface"
      borderWidth="1px"
      borderColor="ink.200"
      borderRadius="xl"
      p={{ base: "4", md: "5" }}
      style={animEntrada(indice)}
      {...props}
    >
      {children}
    </Box>
  );
}

function TituloTarjeta({
  icono: Icono,
  children,
}: {
  icono: typeof Scissors;
  children: React.ReactNode;
}) {
  return (
    <Flex align="center" gap="2.5" mb="4">
      <Flex
        align="center"
        justify="center"
        w="8"
        h="8"
        borderRadius="lg"
        bg="brand.subtle"
        color="brand.fg"
        flexShrink={0}
      >
        <Icono size={16} />
      </Flex>
      <Text fontSize="sm" fontWeight="semibold" color="ink.900">
        {children}
      </Text>
    </Flex>
  );
}

function Dato({
  titulo,
  valor,
  ancho,
}: {
  titulo: string;
  valor: string | null | undefined;
  ancho?: boolean;
}) {
  if (!valor || !valor.trim()) return null;
  return (
    <Box minW="0" gridColumn={ancho ? "1 / -1" : undefined}>
      <Text fontSize="xs" fontWeight="medium" color="ink.500">
        {titulo}
      </Text>
      <Text fontSize="sm" fontWeight="medium" color="ink.900" mt="0.5">
        {valor}
      </Text>
    </Box>
  );
}

/** Tres barritas que muestran de un vistazo en qué etapa está la sesión. */
function MiniProgreso({ estado }: { estado: EstadoGrooming }) {
  const nivel =
    estado === "pendiente" ? 1 : estado === "en_proceso" ? 2 : estado === "finalizada" ? 3 : 0;
  const colores = ["orange.400", "blue.400", "green.500"];

  return (
    <Flex gap="1" mt="1.5" aria-hidden="true">
      {colores.map((color, i) => (
        <Box
          key={color}
          h="1"
          w="5"
          borderRadius="full"
          bg={i < nivel ? color : "ink.200"}
          transition="background 300ms ease"
        />
      ))}
    </Flex>
  );
}

function CargandoTabla() {
  return (
    <Stack gap="3" p="5" aria-label="Cargando sesiones" role="status">
      {Array.from({ length: 6 }).map((_, indice) => (
        <Flex key={indice} align="center" gap="4">
          <Skeleton h="10" w="28" borderRadius="md" />
          <Skeleton h="10" w="10" borderRadius="full" />
          <Skeleton h="10" flex="1" borderRadius="md" />
          <Skeleton
            h="10"
            w="24"
            borderRadius="md"
            display={{ base: "none", md: "block" }}
          />
        </Flex>
      ))}
    </Stack>
  );
}

function columnasGrooming({
  onVer,
  onAvanzar,
  puedeEditar,
  cambiandoId,
}: {
  onVer: (sesion: GroomingSesion) => void;
  onAvanzar: (sesion: GroomingSesion, nuevo: EstadoGrooming) => void;
  puedeEditar: boolean;
  cambiandoId: number | null;
}): ColumnDef<GroomingSesion>[] {
  return [
    {
      accessorKey: "fechaInicio",
      header: "Fecha",
      cell: ({ row }) => {
        const { dia, hora } = diaYHora(row.original.fechaInicio);
        return (
          <Box whiteSpace="nowrap">
            <Text fontSize="sm" fontWeight="medium" color="ink.800">
              {dia}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {hora}
              {duracion(row.original) ? ` · ${duracion(row.original)}` : ""}
            </Text>
          </Box>
        );
      },
    },
    {
      id: "paciente",
      header: "Paciente",
      cell: ({ row }) => (
        <Flex align="center" gap="3" minW="44">
          <AvatarMascota
            nombre={row.original.paciente.nombre}
            fotoUrl={row.original.paciente.fotoUrl}
            size="md"
            detalle={[
              row.original.paciente.especie?.nombre,
              nombreResponsable(row.original),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <Box minW="0">
            <Text fontWeight="semibold" color="ink.900" truncate>
              {row.original.paciente.nombre}
            </Text>
            <Text fontSize="xs" color="ink.500" truncate>
              {row.original.paciente.especie?.nombre ??
                "Especie no registrada"}{" "}
              · {nombreResponsable(row.original)}
            </Text>
          </Box>
        </Flex>
      ),
    },
    {
      id: "servicio",
      header: "Servicio",
      cell: ({ row }) => (
        <Box minW="0" maxW="56">
          <Flex align="center" gap="2" wrap="wrap">
            <Text fontSize="sm" fontWeight="medium" color="ink.800" truncate>
              {row.original.tipoServicio || "Servicio sin detallar"}
            </Text>
            {row.original.cita && (
              <Badge colorPalette="purple" variant="subtle" size="xs">
                En agenda
              </Badge>
            )}
          </Flex>
          <Text fontSize="xs" color="ink.500" truncate>
            {nombrePeluquero(row.original)}
          </Text>
        </Box>
      ),
    },
    {
      accessorKey: "estado",
      header: "Estado",
      cell: ({ row }) => (
        <Box>
          <EstadoBadge estado={row.original.estado} />
          <MiniProgreso estado={row.original.estado} />
        </Box>
      ),
    },
    {
      accessorKey: "precio",
      header: "Precio",
      meta: { align: "right" },
      cell: ({ row }) => (
        <Text fontSize="sm" fontWeight="semibold" color="ink.900" whiteSpace="nowrap">
          {precio(row.original.precio)}
        </Text>
      ),
    },
    {
      id: "acciones",
      header: "",
      meta: { align: "right" },
      enableSorting: false,
      cell: ({ row }) => {
        const sesion = row.original;
        const siguiente = siguienteEstado(sesion.estado);
        const accion = siguiente ? ACCIONES_SIGUIENTE[siguiente] : null;
        const IconoAccion = accion?.icono;

        return (
          <Flex justify="flex-end" align="center" gap="1.5">
            {puedeEditar && siguiente && accion && IconoAccion && (
              <Button
                size="xs"
                variant="subtle"
                colorPalette={accion.paleta}
                loading={cambiandoId === sesion.id}
                onClick={(evento) => {
                  evento.stopPropagation();
                  onAvanzar(sesion, siguiente);
                }}
                aria-label={`${accion.largo}: ${sesion.paciente.nombre}`}
              >
                <IconoAccion size={14} /> {accion.corto}
              </Button>
            )}
            <Button
              size="xs"
              variant="ghost"
              colorPalette="brand"
              onClick={(evento) => {
                evento.stopPropagation();
                onVer(sesion);
              }}
              aria-label={`Ver sesión de ${sesion.paciente.nombre}`}
            >
              Ver ficha <ChevronRight size={15} />
            </Button>
          </Flex>
        );
      },
    },
  ];
}

/** Fotos de la ficha: lado a lado o comparador con deslizador. */
function SeccionFotos({
  antes,
  despues,
}: {
  antes: string | null;
  despues: string | null;
}) {
  const hayAmbas = Boolean(urlDeArchivo(antes) && urlDeArchivo(despues));
  const [modo, setModo] = useState<"lado" | "comparar">(
    hayAmbas ? "comparar" : "lado",
  );
  const [ampliada, setAmpliada] = useState<{ url: string; titulo: string } | null>(
    null,
  );

  return (
    <>
      {hayAmbas && (
        <Flex
          role="group"
          aria-label="Modo de visualización"
          mb="3"
          p="0.5"
          gap="0.5"
          w="fit-content"
          borderRadius="lg"
          bg="ink.100"
        >
          {(
            [
              { valor: "comparar", etiqueta: "Comparar", icono: SlidersHorizontal },
              { valor: "lado", etiqueta: "Lado a lado", icono: Columns2 },
            ] as const
          ).map((opcion) => {
            const Icono = opcion.icono;
            const activo = modo === opcion.valor;
            return (
              <chakra.button
                key={opcion.valor}
                type="button"
                aria-pressed={activo}
                onClick={() => setModo(opcion.valor)}
                display="inline-flex"
                alignItems="center"
                gap="1.5"
                px="3"
                py="1"
                borderRadius="md"
                fontSize="xs"
                fontWeight="medium"
                bg={activo ? "surface" : "transparent"}
                color={activo ? "ink.900" : "ink.600"}
                boxShadow={activo ? "sm" : undefined}
                transition="all 150ms ease"
              >
                <Icono size={13} /> {opcion.etiqueta}
              </chakra.button>
            );
          })}
        </Flex>
      )}

      {hayAmbas && modo === "comparar" ? (
        <Box maxW="34rem" mx="auto">
          <ComparadorFotos antesUrl={antes} despuesUrl={despues} />
          <Text fontSize="xs" color="ink.500" textAlign="center" mt="2">
            Deslizá para ver el antes y el después.
          </Text>
        </Box>
      ) : (
        <Grid
          templateColumns={{ base: "1fr", sm: "repeat(2, minmax(0, 1fr))" }}
          gap="4"
        >
          <MarcoImagen
            url={antes}
            alt="Foto de antes de la sesión"
            etiqueta="Antes"
            textoVacio="Sin foto del antes"
            onAbrir={() => {
              const url = urlDeArchivo(antes);
              if (url) setAmpliada({ url: antes ?? "", titulo: "Foto de antes" });
            }}
          />
          <MarcoImagen
            url={despues}
            alt="Foto de después de la sesión"
            etiqueta="Después"
            textoVacio="Sin foto del después"
            onAbrir={() => {
              const url = urlDeArchivo(despues);
              if (url) setAmpliada({ url: despues ?? "", titulo: "Foto de después" });
            }}
          />
        </Grid>
      )}

      <VisorFoto
        url={ampliada?.url ?? null}
        titulo={ampliada?.titulo ?? ""}
        onCerrar={() => setAmpliada(null)}
      />
    </>
  );
}

/* ─────────────────────────────────────── Página ─────────────────────────────────────── */

/** Datos completos de la sesión, con la foto del después ya resuelta. */
function datosDesdeSesion(
  sesion: GroomingSesion,
  fotoDespues: string,
): GroomingFormData {
  const inicio = new Date(sesion.fechaInicio).getTime();
  return {
    pacienteId: sesion.paciente.id,
    peluqueroId: sesion.peluqueroId ?? null,
    fechaInicio: sesion.fechaInicio,
    fechaFin:
      sesion.fechaFin ??
      new Date(
        (Number.isNaN(inicio) ? Date.now() : inicio) + 60 * 60 * 1000,
      ).toISOString(),
    tipoServicio: sesion.tipoServicio ?? null,
    estado: sesion.estado,
    precio: Number(sesion.precio),
    observaciones: sesion.observaciones ?? null,
    fotoAntesUrl: sesion.fotoAntesUrl ?? null,
    fotoDespuesUrl: fotoDespues || null,
  };
}

/**
 * Paso previo a finalizar: permite cargar la foto de cómo quedó el animal.
 *
 * La foto es opcional. Si se cargó o cambió una, primero se guarda en la sesión
 * y después se pasa a Finalizada, que es la transición que ya sincroniza la
 * agenda y los ingresos.
 */
function DialogoFinalizar({
  sesion,
  onCerrar,
}: {
  sesion: GroomingSesion;
  onCerrar: () => void;
}) {
  const detalle = useGroomingDetalle(sesion.id);
  const actualizar = useActualizarGroomingSesion();
  const cambiarEstado = useCambiarEstadoGrooming();

  // `null` significa "sin tocar": se muestra la foto que ya tenga la sesión.
  const [foto, setFoto] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const completa = detalle.data ?? null;
  const base = completa ?? sesion;
  const fotoActual = foto ?? base.fotoDespuesUrl ?? "";

  async function finalizar() {
    if (!completa) return;
    setError("");
    setGuardando(true);

    try {
      const original = completa.fotoDespuesUrl ?? "";
      if (fotoActual !== original) {
        await actualizar.mutateAsync({
          id: completa.id,
          datos: datosDesdeSesion(completa, fotoActual),
        });
      }
      await cambiarEstado.mutateAsync({ id: completa.id, estado: "finalizada" });

      toaster.success({
        title: "Sesión finalizada",
        description: `${completa.paciente.nombre} · ${
          fotoActual ? "con foto del después" : "sin foto del después"
        }.`,
      });
      onCerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  }

  return (
    <DialogRoot
      open
      onOpenChange={({ open }) => {
        if (!open && !guardando) onCerrar();
      }}
      size="cover"
    >
      <DialogContent
        maxW="42rem"
        p="0"
        overflow="hidden"
        display="flex"
        flexDirection="column"
      >
        <DialogHeader
          px={{ base: "4", md: "6" }}
          pt="5"
          pb="4"
          pr="16"
          bg="surface"
          borderBottomWidth="1px"
          borderColor="ink.200"
          flexShrink="0"
        >
          <Flex align="center" gap="3.5">
            <Flex
              align="center"
              justify="center"
              w="11"
              h="11"
              flexShrink={0}
              borderRadius="xl"
              bg="green.500"
              color="white"
            >
              <CheckCircle2 size={22} />
            </Flex>
            <Box minW="0">
              <DialogTitle fontSize="lg" fontWeight="bold" color="ink.900">
                Finalizar sesión
              </DialogTitle>
              <Text color="ink.600" fontSize="sm" mt="0.5" truncate>
                {sesion.paciente.nombre}
                {sesion.tipoServicio ? ` · ${sesion.tipoServicio}` : ""}
              </Text>
            </Box>
          </Flex>
        </DialogHeader>

        <IconButton
          type="button"
          variant="ghost"
          size="sm"
          position="absolute"
          top="4"
          right="4"
          zIndex="1"
          borderRadius="full"
          onClick={onCerrar}
          disabled={guardando}
          aria-label="Cerrar"
        >
          <X size={18} />
        </IconButton>

        <DialogBody
          px={{ base: "4", md: "6" }}
          py="5"
          flex="1"
          minH="0"
          overflowY="auto"
          bg="ink.50"
        >
          <Stack gap="4">
            {error && (
              <Alert status="error" rounded="md">
                {error}
              </Alert>
            )}

            <Text fontSize="sm" color="ink.700">
              Cargá cómo quedó{" "}
              <Text as="span" fontWeight="semibold">
                {sesion.paciente.nombre}
              </Text>{" "}
              para dejar el registro del trabajo. La foto es opcional: podés
              finalizar sin ella.
            </Text>

            {detalle.isPending ? (
              <Grid
                templateColumns={{ base: "1fr", sm: "repeat(2, minmax(0, 1fr))" }}
                gap="4"
                role="status"
                aria-label="Cargando datos de la sesión"
              >
                <Skeleton h="48" borderRadius="lg" />
                <Skeleton h="48" borderRadius="lg" />
              </Grid>
            ) : detalle.isError ? (
              <Alert status="error" rounded="md">
                {mensajeDeError(detalle.error)}
              </Alert>
            ) : (
              <Grid
                templateColumns={{ base: "1fr", sm: "repeat(2, minmax(0, 1fr))" }}
                gap="4"
                alignItems="start"
              >
                <Stack gap="2">
                  <Flex align="center" minH="6">
                    <Text fontSize="sm" fontWeight="medium" color="ink.800">
                      Antes
                    </Text>
                  </Flex>
                  <MarcoImagen
                    url={base.fotoAntesUrl}
                    alt="Foto de antes de la sesión"
                    etiqueta="Antes"
                    textoVacio="No se cargó foto del antes"
                  />
                </Stack>

                <CampoFoto
                  id="grooming-finalizar-foto-despues"
                  etiqueta="Después"
                  ayuda="JPG, PNG, WEBP, GIF, AVIF o BMP · hasta 5 MB"
                  url={fotoActual}
                  onCambiar={(url) => setFoto(url ?? "")}
                />
              </Grid>
            )}
          </Stack>
        </DialogBody>

        <DialogFooter
          px={{ base: "4", md: "6" }}
          py="4"
          borderTopWidth="1px"
          borderColor="ink.200"
          gap="2"
          bg="surface"
          justifyContent="flex-end"
          flexWrap="wrap"
        >
          <Button variant="ghost" onClick={onCerrar} disabled={guardando}>
            Volver
          </Button>
          <Button
            colorPalette="green"
            loading={guardando}
            loadingText="Finalizando…"
            disabled={!completa}
            onClick={() => void finalizar()}
          >
            <Check size={16} />
            {fotoActual ? "Finalizar con foto" : "Finalizar sin foto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}

export function GroomingPage() {
  const { puede } = useAuth();
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState<EstadoGrooming | "">("");
  const [peluqueroId, setPeluqueroId] = useState("");
  const [periodo, setPeriodo] = useState<Periodo>("todas");
  const [sesionSeleccionadaId, setSesionSeleccionadaId] = useState<
    number | null
  >(null);
  const [sesionEditando, setSesionEditando] = useState<GroomingSesion | null>(
    null,
  );
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const [confirmarCancelacion, setConfirmarCancelacion] =
    useState<GroomingSesion | null>(null);
  const [cambiandoId, setCambiandoId] = useState<number | null>(null);
  const [sesionFinalizando, setSesionFinalizando] =
    useState<GroomingSesion | null>(null);

  const { texto, setTexto, busqueda } = useBusquedaDiferida("");
  const rango = useMemo(() => rangoPeriodo(periodo), [periodo]);

  const consulta = useGroomingSesiones({
    busqueda,
    pagina,
    estado: estado || undefined,
    peluqueroId: peluqueroId ? Number(peluqueroId) : undefined,
    desde: rango.desde,
    hasta: rango.hasta,
  });
  const resumen = useGroomingResumen();
  const peluqueros = usePeluquerosGrooming();
  const detalle = useGroomingDetalle(sesionSeleccionadaId ?? undefined);
  const cambiarEstado = useCambiarEstadoGrooming();

  useEffect(
    () => setPagina(1),
    [busqueda, estado, peluqueroId, periodo],
  );

  const puedeEditar = puede("grooming.editar");

  async function cambiarEstadoSesion(
    sesion: GroomingSesion,
    nuevo: EstadoGrooming,
  ) {
    setCambiandoId(sesion.id);
    try {
      await cambiarEstado.mutateAsync({ id: sesion.id, estado: nuevo });
      toaster.success({
        title:
          nuevo === "finalizada"
            ? "Sesión finalizada"
            : nuevo === "en_proceso"
              ? "Atención iniciada"
              : "Estado actualizado",
        description: `${sesion.paciente.nombre} · ${etiquetaEstadoGrooming(nuevo)}.`,
      });
      setConfirmarCancelacion(null);
    } catch (error) {
      toaster.error({
        title: "No se pudo cambiar el estado",
        description: mensajeDeError(error),
      });
    } finally {
      setCambiandoId(null);
    }
  }

  /** Finalizar abre un paso para cargar la foto del después; el resto avanza directo. */
  function solicitarAvance(sesion: GroomingSesion, nuevo: EstadoGrooming) {
    if (nuevo === "finalizada") {
      setSesionFinalizando(sesion);
      return;
    }
    void cambiarEstadoSesion(sesion, nuevo);
  }

  const columnas = useMemo(
    () =>
      columnasGrooming({
        onVer: (registro) => setSesionSeleccionadaId(registro.id),
        onAvanzar: solicitarAvance,
        puedeEditar,
        cambiandoId,
      }),
    // `cambiarEstadoSesion` sólo usa setters y la mutación, estables en la práctica.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puedeEditar, cambiandoId],
  );

  function abrirNueva() {
    setSesionEditando(null);
    setFormularioAbierto(true);
  }

  function editarDetalle() {
    if (!detalle.data) return;
    setSesionEditando(detalle.data);
    setFormularioAbierto(true);
    setSesionSeleccionadaId(null);
  }

  function limpiarFiltros() {
    setTexto("");
    setEstado("");
    setPeluqueroId("");
    setPeriodo("todas");
  }

  /** Las tarjetas de resumen funcionan como atajos de filtro. */
  function filtrarDesdeTarjeta(nuevo: EstadoGrooming, nuevoPeriodo: Periodo = "todas") {
    const yaActiva = estado === nuevo && periodo === nuevoPeriodo;
    setEstado(yaActiva ? "" : nuevo);
    setPeriodo(yaActiva ? "todas" : nuevoPeriodo);
  }

  const datosFicha = detalle.data;
  const resumenDatos = resumen.data;
  const filtrosActivos =
    Boolean(busqueda || estado || peluqueroId) || periodo !== "todas";
  const siguienteFicha = datosFicha ? siguienteEstado(datosFicha.estado) : null;
  const accionFicha = siguienteFicha ? ACCIONES_SIGUIENTE[siguienteFicha] : null;
  const IconoAccionFicha = accionFicha?.icono;
  const fichaEditable =
    datosFicha && !["finalizada", "cancelada"].includes(datosFicha.estado);

  return (
    <>
      <EstilosGrooming />

      <PageHeader
        titulo="Grooming"
        descripcion="Sesiones de peluquería, servicios y seguimiento visual."
        migas={["Clínico", "Grooming"]}
        acciones={
          puede("grooming.crear") ? (
            <Button colorPalette="brand" onClick={abrirNueva}>
              <Plus size={17} /> Nueva sesión
            </Button>
          ) : undefined
        }
      />

      <Grid
        templateColumns={{
          base: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))",
        }}
        gap="3"
        mb="5"
      >
        <TarjetaResumen
          indice={0}
          icono={Clock}
          etiqueta="Pendientes"
          valor={resumenDatos?.pendientes ?? 0}
          formato={String}
          detalle="Esperando atención"
          color="orange"
          cargando={resumen.isPending}
          activa={estado === "pendiente" && periodo === "todas"}
          onClick={() => filtrarDesdeTarjeta("pendiente")}
        />
        <TarjetaResumen
          indice={1}
          icono={Scissors}
          etiqueta="En proceso"
          valor={resumenDatos?.enProceso ?? 0}
          formato={String}
          detalle="Trabajándose ahora"
          color="blue"
          cargando={resumen.isPending}
          activa={estado === "en_proceso" && periodo === "todas"}
          onClick={() => filtrarDesdeTarjeta("en_proceso")}
        />
        <TarjetaResumen
          indice={2}
          icono={CheckCircle2}
          etiqueta="Finalizadas hoy"
          valor={resumenDatos?.finalizadasHoy ?? 0}
          formato={String}
          detalle="Sesiones completadas"
          color="green"
          cargando={resumen.isPending}
          activa={estado === "finalizada" && periodo === "hoy"}
          onClick={() => filtrarDesdeTarjeta("finalizada", "hoy")}
        />
        <TarjetaResumen
          indice={3}
          icono={Banknote}
          etiqueta="Ingresos del mes"
          valor={Number(resumenDatos?.ingresosMes ?? 0)}
          formato={precio}
          detalle="Sesiones finalizadas"
          color="purple"
          cargando={resumen.isPending}
        />
      </Grid>

      <Panel flush>
        <PanelHeader
          titulo="Registro de sesiones"
          descripcion={`${consulta.data?.total ?? 0} ${
            consulta.data?.total === 1
              ? "sesión registrada"
              : "sesiones registradas"
          }`}
          acciones={
            <Flex align="center" gap="2.5" wrap="wrap" justify="flex-end">
              <Box position="relative" w={{ base: "full", md: "16rem" }}>
                <Box
                  position="absolute"
                  left="3"
                  top="50%"
                  transform="translateY(-50%)"
                  color="ink.400"
                  pointerEvents="none"
                  zIndex="1"
                >
                  <Search size={16} />
                </Box>
                <Input
                  value={texto}
                  onChange={(evento) => setTexto(evento.target.value)}
                  placeholder="Buscar paciente o servicio"
                  aria-label="Buscar sesiones de grooming"
                  size="sm"
                  ps="9"
                  pe={texto ? "9" : "3"}
                />
                {texto && (
                  <IconButton
                    type="button"
                    size="2xs"
                    variant="ghost"
                    position="absolute"
                    right="2"
                    top="50%"
                    transform="translateY(-50%)"
                    borderRadius="full"
                    onClick={() => setTexto("")}
                    aria-label="Borrar búsqueda"
                  >
                    <X size={14} />
                  </IconButton>
                )}
              </Box>

              <NativeSelect.Root size="sm" w={{ base: "full", sm: "11rem" }}>
                <NativeSelect.Field
                  value={peluqueroId}
                  onChange={(evento) => setPeluqueroId(evento.target.value)}
                  aria-label="Filtrar por peluquero"
                >
                  <option value="">Todos los peluqueros</option>
                  {(peluqueros.data ?? []).map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {persona.nombre} {persona.apellido}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>

              <NativeSelect.Root size="sm" w={{ base: "full", sm: "10rem" }}>
                <NativeSelect.Field
                  value={periodo}
                  onChange={(evento) =>
                    setPeriodo(evento.target.value as Periodo)
                  }
                  aria-label="Filtrar por período"
                >
                  <option value="todas">Todo el historial</option>
                  <option value="hoy">Hoy</option>
                  <option value="semana">Esta semana</option>
                  <option value="mes">Este mes</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Flex>
          }
        />

        {/* Filtro por estado: el mismo orden que el flujo de trabajo. */}
        <Flex
          gap="2"
          wrap="wrap"
          align="center"
          px={{ base: "4", md: "5" }}
          py="3"
          borderBottomWidth="1px"
          borderColor="ink.200"
          role="group"
          aria-label="Filtrar por estado"
        >
          <ChipEstado
            etiqueta="Todas"
            activo={estado === ""}
            onClick={() => setEstado("")}
          />
          {ESTADOS_GROOMING.map((item) => (
            <ChipEstado
              key={item.valor}
              etiqueta={item.etiqueta}
              paleta={colorEstadoGrooming(item.valor)}
              activo={estado === item.valor}
              onClick={() => setEstado(estado === item.valor ? "" : item.valor)}
            />
          ))}

          {filtrosActivos && (
            <Button
              size="xs"
              variant="ghost"
              ml="auto"
              onClick={limpiarFiltros}
            >
              <X size={14} /> Quitar filtros
            </Button>
          )}
        </Flex>

        {consulta.isPending ? (
          <CargandoTabla />
        ) : consulta.isError ? (
          <Box p="5">
            <Alert status="error" rounded="md">
              <Flex
                align="center"
                justify="space-between"
                gap="3"
                wrap="wrap"
                w="full"
              >
                <Text fontSize="sm">{mensajeDeError(consulta.error)}</Text>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => void consulta.refetch()}
                >
                  Reintentar
                </Button>
              </Flex>
            </Alert>
          </Box>
        ) : consulta.data?.items.length ? (
          <>
            <DataTable
              columns={columnas}
              data={consulta.data.items}
              vacioTitulo="No hay sesiones de grooming"
              vacioDetalle="Cuando registres la primera, aparecerá en esta lista."
              hayBusqueda={filtrosActivos}
              claveFila={(fila) => fila.id}
              onFilaClick={(fila) => setSesionSeleccionadaId(fila.id)}
            />
            <Paginacion
              pagina={pagina}
              totalPaginas={consulta.data.totalPaginas}
              total={consulta.data.total}
              porPagina={GROOMING_POR_PAGINA}
              onCambioPagina={setPagina}
              singular="sesión"
              plural="sesiones"
            />
          </>
        ) : (
          <EmptyState.Root py="12">
            <EmptyState.Content>
              <EmptyState.Indicator color="brand.fg">
                <Scissors />
              </EmptyState.Indicator>
              <VStack textAlign="center" gap="1">
                <EmptyState.Title>
                  {filtrosActivos
                    ? "No encontramos sesiones"
                    : "Todavía no hay sesiones"}
                </EmptyState.Title>
                <EmptyState.Description maxW="26rem">
                  {filtrosActivos
                    ? "Probá con otro período, otro estado o borrá la búsqueda."
                    : "Registrá la primera sesión de peluquería para llevar el seguimiento y sincronizarla con la agenda."}
                </EmptyState.Description>
              </VStack>
              {filtrosActivos ? (
                <Button variant="outline" onClick={limpiarFiltros}>
                  Quitar filtros
                </Button>
              ) : (
                puede("grooming.crear") && (
                  <Button
                    colorPalette="brand"
                    variant="outline"
                    onClick={abrirNueva}
                  >
                    Registrar primera sesión
                  </Button>
                )
              )}
            </EmptyState.Content>
          </EmptyState.Root>
        )}
      </Panel>

      <GroomingForm
        abierto={formularioAbierto}
        sesion={sesionEditando}
        onClose={() => {
          setFormularioAbierto(false);
          setSesionEditando(null);
        }}
        onGuardado={(guardada) => {
          setFormularioAbierto(false);
          setSesionEditando(null);
          setSesionSeleccionadaId(guardada.id);
          setPagina(1);
        }}
      />

      {/* ── Ficha de la sesión ───────────────────────────────────────────── */}
      <DialogRoot
        open={sesionSeleccionadaId !== null}
        onOpenChange={(valor) => {
          if (!valor.open) setSesionSeleccionadaId(null);
        }}
        size="cover"
      >
        <DialogContent
          maxW="46rem"
            p="0"
          overflow="hidden"
          display="flex"
          flexDirection="column"
        >
          <DialogHeader
            px={{ base: "4", md: "6" }}
            py="5"
            pr="16"
            bg="surface"
            borderBottomWidth="1px"
            borderColor="ink.200"
            flexShrink="0"
          >
            <Flex align="center" gap="3.5">
              <Flex
                align="center"
                justify="center"
                w="11"
                h="11"
                flexShrink={0}
                borderRadius="xl"
                bg="purple.600"
                color="white"
              >
                <Scissors size={22} />
              </Flex>
              <Box minW="0">
                <DialogTitle
                  fontSize="lg"
                  fontWeight="bold"
                  color="ink.900"
                  lineHeight="1.25"
                >
                  Sesión de grooming
                </DialogTitle>
                {datosFicha && (
                  <Text color="ink.600" fontSize="sm" mt="0.5" truncate>
                    {datosFicha.paciente.nombre} ·{" "}
                    {fechaHora(datosFicha.fechaInicio)}
                  </Text>
                )}
              </Box>
            </Flex>
          </DialogHeader>

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            position="absolute"
            top="4"
            right="4"
            zIndex="1"
            borderRadius="full"
            onClick={() => setSesionSeleccionadaId(null)}
            aria-label="Cerrar ficha de sesión"
          >
            <X size={18} />
          </IconButton>

          <DialogBody
            px={{ base: "4", md: "6" }}
            py="5"
            flex="1"
            minH="0"
            overflowY="auto"
            bg="ink.50"
          >
            {detalle.isPending ? (
              <Stack gap="4" role="status" aria-label="Cargando ficha">
                <Skeleton h="24" borderRadius="xl" />
                <Skeleton h="40" borderRadius="xl" />
                <Skeleton h="28" borderRadius="xl" />
              </Stack>
            ) : detalle.isError ? (
              <Alert status="error" rounded="md">
                {mensajeDeError(detalle.error)}
              </Alert>
            ) : datosFicha ? (
              <Stack gap="4" key={datosFicha.id}>
                {/* Paciente y flujo de trabajo */}
                <Tarjeta indice={0}>
                  <Flex align="center" gap="4" wrap="wrap">
                    <AvatarMascota
                      nombre={datosFicha.paciente.nombre}
                      fotoUrl={datosFicha.paciente.fotoUrl}
                      size="lg"
                      detalle={[
                        datosFicha.paciente.especie?.nombre,
                        nombreResponsable(datosFicha),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    />
                    <Box flex="1" minW="12rem">
                      <Flex align="center" gap="2" wrap="wrap">
                        <Text
                          fontSize="xl"
                          fontWeight="bold"
                          color="ink.900"
                          lineHeight="1.2"
                        >
                          {datosFicha.paciente.nombre}
                        </Text>
                        {datosFicha.paciente.especie?.nombre && (
                          <Badge colorPalette="brand" variant="subtle">
                            {datosFicha.paciente.especie.nombre}
                          </Badge>
                        )}
                      </Flex>
                      <Text color="ink.600" fontSize="sm" mt="1">
                        Responsable: {nombreResponsable(datosFicha)}
                      </Text>
                    </Box>
                    <EstadoBadge estado={datosFicha.estado} />
                  </Flex>

                  <Box
                    mt="5"
                    pt="5"
                    borderTopWidth="1px"
                    borderColor="ink.100"
                  >
                    <FlujoEstado estado={datosFicha.estado} />
                    <Text
                      fontSize="xs"
                      color="ink.500"
                      textAlign="center"
                      mt="3.5"
                    >
                      {pistaDeEstado(datosFicha.estado)}
                    </Text>
                  </Box>
                </Tarjeta>

                <Tarjeta indice={1}>
                  <TituloTarjeta icono={Scissors}>
                    Servicio realizado
                  </TituloTarjeta>
                  <Grid
                    templateColumns={{ base: "1fr", sm: "1fr 1fr" }}
                    gap="4"
                  >
                    <Dato
                      titulo="Servicio"
                      valor={datosFicha.tipoServicio || "Sin detallar"}
                    />
                    <Dato
                      titulo="Peluquero"
                      valor={nombrePeluquero(datosFicha)}
                    />
                    <Dato
                      titulo="Inicio"
                      valor={fechaHora(datosFicha.fechaInicio)}
                    />
                    <Dato
                      titulo="Fin"
                      valor={
                        datosFicha.fechaFin
                          ? fechaHora(datosFicha.fechaFin)
                          : null
                      }
                    />
                    <Dato titulo="Duración" valor={duracion(datosFicha)} />
                    <Dato titulo="Precio" valor={precio(datosFicha.precio)} />
                    <Dato
                      titulo="Observaciones"
                      valor={datosFicha.observaciones}
                      ancho
                    />
                  </Grid>
                </Tarjeta>

                <Tarjeta indice={2}>
                  <TituloTarjeta icono={Camera}>Antes y después</TituloTarjeta>
                  <SeccionFotos
                    key={datosFicha.id}
                    antes={datosFicha.fotoAntesUrl}
                    despues={datosFicha.fotoDespuesUrl}
                  />
                </Tarjeta>

                <Tarjeta indice={3}>
                  <TituloTarjeta icono={CalendarDays}>
                    Vínculo con la agenda
                  </TituloTarjeta>
                  {datosFicha.cita ? (
                    <Flex
                      align="center"
                      gap="3"
                      p="3"
                      borderWidth="1px"
                      borderColor="purple.emphasized"
                      bg="purple.subtle"
                      borderRadius="lg"
                      wrap="wrap"
                    >
                      <Flex
                        align="center"
                        justify="center"
                        w="9"
                        h="9"
                        flexShrink={0}
                        borderRadius="lg"
                        bg="purple.muted"
                        color="purple.fg"
                      >
                        <CalendarDays size={17} />
                      </Flex>
                      <Box flex="1" minW="10rem">
                        <Text fontSize="sm" fontWeight="semibold" color="ink.900">
                          Cita #{datosFicha.cita.id} ·{" "}
                          {mensajeEstadoCita(datosFicha.cita.estado)}
                        </Text>
                        <Text fontSize="xs" color="ink.600">
                          {horaCita(datosFicha.cita.fechaInicio)} a{" "}
                          {horaCita(datosFicha.cita.fechaFin)} ·{" "}
                          {datosFicha.cita.motivo}
                        </Text>
                      </Box>
                    </Flex>
                  ) : (
                    <Text fontSize="sm" color="ink.500">
                      Esta sesión todavía no tiene una cita vinculada. Se creará
                      automáticamente al guardar.
                    </Text>
                  )}
                </Tarjeta>
              </Stack>
            ) : null}
          </DialogBody>

          {datosFicha && (
            <DialogFooter
              px={{ base: "4", md: "6" }}
              py="4"
              borderTopWidth="1px"
              borderColor="ink.200"
              gap="2"
              bg="surface"
              justifyContent="flex-end"
              flexWrap="wrap"
            >
              <Button
                variant="ghost"
                onClick={() => setSesionSeleccionadaId(null)}
              >
                Cerrar
              </Button>

              {puedeEditar && fichaEditable && (
                <>
                  <Button
                    variant="outline"
                    colorPalette="red"
                    onClick={() => setConfirmarCancelacion(datosFicha)}
                  >
                    <Ban size={16} /> Cancelar sesión
                  </Button>

                  <Button variant="outline" colorPalette="brand" onClick={editarDetalle}>
                    <Pencil size={16} /> Editar
                  </Button>

                  {siguienteFicha && accionFicha && IconoAccionFicha && (
                    <Button
                      colorPalette={accionFicha.paleta}
                      loading={cambiandoId === datosFicha.id}
                      onClick={() => solicitarAvance(datosFicha, siguienteFicha)}
                    >
                      <IconoAccionFicha size={16} /> {accionFicha.largo}
                    </Button>
                  )}
                </>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </DialogRoot>

      {/* ── Finalizar con foto del después ───────────────────────────────── */}
      {sesionFinalizando && (
        <DialogoFinalizar
          key={sesionFinalizando.id}
          sesion={sesionFinalizando}
          onCerrar={() => setSesionFinalizando(null)}
        />
      )}

      {/* ── Confirmación de cancelación ──────────────────────────────────── */}
      <DialogRoot
        open={confirmarCancelacion !== null}
        onOpenChange={(valor) => {
          if (!valor.open && cambiandoId === null) {
            setConfirmarCancelacion(null);
          }
        }}
        size="cover"
      >
        <DialogContent maxW="30rem" p="0" overflow="hidden">
          <DialogHeader px="6" pt="5" pb="4" pr="14">
            <DialogTitle fontSize="lg" fontWeight="bold" color="ink.900">
              Cancelar sesión
            </DialogTitle>
          </DialogHeader>

          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            position="absolute"
            top="3"
            right="3"
            borderRadius="full"
            onClick={() => setConfirmarCancelacion(null)}
            disabled={cambiandoId !== null}
            aria-label="Cerrar confirmación"
          >
            <X size={18} />
          </IconButton>

          <DialogBody px="6" py="4">
            <Text fontSize="sm" color="ink.700">
              ¿Querés cancelar la sesión de{" "}
              <Text as="span" fontWeight="semibold">
                {confirmarCancelacion?.paciente.nombre}
              </Text>
              ? La cita vinculada en la agenda también quedará cancelada.
            </Text>
          </DialogBody>

          <DialogFooter
            px="6"
            py="4"
            borderTopWidth="1px"
            borderColor="ink.200"
            gap="2"
            bg="ink.50"
          >
            <Button
              variant="ghost"
              onClick={() => setConfirmarCancelacion(null)}
              disabled={cambiandoId !== null}
            >
              Volver
            </Button>
            <Button
              colorPalette="red"
              loading={cambiandoId !== null}
              loadingText="Cancelando…"
              onClick={() =>
                confirmarCancelacion &&
                void cambiarEstadoSesion(confirmarCancelacion, "cancelada")
              }
            >
              Cancelar sesión
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </>
  );
}