import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Grid,
  IconButton,
  Input,
  NativeSelect,
  Progress,
  Stat,
  Tabs,
  Text,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";

import { DataTable } from "@/components/data/DataTable";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel } from "@/components/layout/PageHeader";
import { useAuth } from "@/features/auth/auth.store";
import { formatMoneda } from "@/lib/formato";
import type {
  EstadoHospedaje,
  Hospedaje,
  TipoHospedaje,
} from "@/types/dominio";
import { HospedajeDetalle } from "./HospedajeDetalle";
import { HospedajeForm } from "./HospedajeForm";
import { AvatarMascota } from "@/components/data/FotoMascota";
import {
  ESTADOS_HOSPEDAJE,
  HOSPEDAJE_POR_PAGINA,
  TIPOS_HOSPEDAJE,
  colorEstadoHospedaje,
  etiquetaEstadoHospedaje,
  etiquetaTipoHospedaje,
  useHospedajeResumen,
  useHospedajes,
  type HospedajeFiltros,
} from "./hospedaje.service";
import {
  fechaCalendario,
  fechaHora,
  nombreResponsable,
  textoEstadia,
} from "./hospedaje.utils";

type Vista = "activos" | "todos" | EstadoHospedaje;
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

const MS_DIA = 86_400_000;

/**
 * Avance de la estadía respecto del alta prevista.
 *
 * Sólo tiene sentido mientras el paciente sigue internado: una estadía ya
 * cerrada no avanza. `vencida` marca las que pasaron la fecha prevista sin alta.
 */
function progresoEstadia(hospedaje: Hospedaje) {
  const activo =
    hospedaje.estado === "internado" || hospedaje.estado === "observacion";
  if (!activo || !hospedaje.altaPrevista) return null;

  const ingreso = new Date(hospedaje.fechaIngreso).getTime();
  const alta = new Date(hospedaje.altaPrevista).getTime();
  if (Number.isNaN(ingreso) || Number.isNaN(alta)) return null;

  const total = Math.max(1, Math.ceil((alta - ingreso) / MS_DIA));
  const transcurridos = Number(hospedaje.diasHospedado) || 0;

  return {
    porcentaje: Math.min(100, Math.max(0, (transcurridos / total) * 100)),
    vencida: alta + MS_DIA < Date.now(),
  };
}

export function HospedajePage() {
  const { puede } = useAuth();
  const { texto, setTexto, busqueda } = useBusquedaDiferida();
  const [pagina, setPagina] = useState(1);
  const [vista, setVista] = useState<Vista>("activos");
  const [tipo, setTipo] = useState<"" | TipoHospedaje>("");
  const [periodo, setPeriodo] = useState<Periodo>("todas");

  const [formAbierto, setFormAbierto] = useState(false);
  const [editando, setEditando] = useState<Hospedaje | null>(null);
  const [detalleId, setDetalleId] = useState<number | null>(null);

  const filtros: HospedajeFiltros = {
    busqueda,
    pagina,
    ...(vista === "activos"
      ? { soloActivos: true }
      : vista !== "todos"
        ? { estado: vista }
        : {}),
    ...(tipo ? { tipo } : {}),
    ...rangoPeriodo(periodo),
  };

  const consulta = useHospedajes(filtros);
  const resumen = useHospedajeResumen();
  const datos = consulta.data;

  const columnas = useMemo<ColumnDef<Hospedaje, unknown>[]>(
    () => [
      {
        id: "paciente",
        accessorFn: (fila) => fila.paciente.nombre,
        header: "Paciente",
        cell: ({ row }) => {
          const { paciente } = row.original;
          return (
            <Flex align="center" gap="2.5" minW={0}>
              <AvatarMascota
                nombre={paciente.nombre}
                fotoUrl={paciente.fotoUrl}
                size="md"
                detalle={[
                  paciente.especie?.nombre,
                  nombreResponsable(paciente),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              />
              <Box minW={0}>
                <Flex align="center" gap="1.5">
                  <Text fontWeight="semibold" color="ink.900" fontSize="sm" truncate>
                    {paciente.nombre}
                  </Text>
                  {(row.original.requiereAislamiento || paciente.alergias) && (
                    <AlertTriangle
                      size={13}
                      color="var(--chakra-colors-warning-fg)"
                      aria-label="Requiere atención especial"
                    />
                  )}
                </Flex>
                <Text fontSize="xs" color="ink.500" truncate>
                  {paciente.especie?.nombre ?? "Especie sin registrar"} ·{" "}
                  {nombreResponsable(paciente)}
                </Text>
              </Box>
            </Flex>
          );
        },
      },
      {
        accessorKey: "estado",
        header: "Estado",
        cell: ({ row }) => (
          <Flex direction="column" gap="1" align="flex-start">
            <Badge colorPalette={colorEstadoHospedaje(row.original.estado)}>
              {etiquetaEstadoHospedaje(row.original.estado)}
            </Badge>
            <Text fontSize="xs" color="ink.500">
              {etiquetaTipoHospedaje(row.original.tipo)}
            </Text>
          </Flex>
        ),
      },
      {
        id: "ubicacion",
        accessorFn: (fila) =>
          [fila.sector, fila.jaula].filter(Boolean).join(" "),
        header: "Ubicación",
        cell: ({ row }) => {
          const ubicacion = [row.original.sector, row.original.jaula]
            .filter(Boolean)
            .join(" · ");
          return (
            <Flex align="center" gap="1.5" color={ubicacion ? "ink.700" : "ink.400"}>
              <MapPin size={14} />
              <Text fontSize="sm">{ubicacion || "Sin asignar"}</Text>
            </Flex>
          );
        },
      },
      {
        accessorKey: "fechaIngreso",
        header: "Ingreso",
        cell: ({ row }) => (
          <Box>
            <Text fontSize="sm" color="ink.800">
              {fechaHora(row.original.fechaIngreso)}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {textoEstadia(row.original.diasHospedado)} de estadía
            </Text>
          </Box>
        ),
      },
      {
        accessorKey: "altaPrevista",
        header: "Alta prevista",
        cell: ({ row }) => {
          const avance = progresoEstadia(row.original);
          return (
            <Box minW="8.5rem">
              <Text fontSize="sm" color="ink.700">
                {row.original.altaPrevista
                  ? fechaCalendario(row.original.altaPrevista)
                  : "Sin fecha"}
              </Text>
              {avance && (
                <Progress.Root
                  value={avance.porcentaje}
                  size="xs"
                  mt="1.5"
                  colorPalette={avance.vencida ? "orange" : "brand"}
                  aria-label="Avance de la estadía"
                >
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>
              )}
              {avance?.vencida && (
                <Badge colorPalette="orange" variant="subtle" size="xs" mt="1">
                  Alta vencida
                </Badge>
              )}
            </Box>
          );
        },
      },
      {
        id: "responsable",
        accessorFn: (fila) =>
          fila.veterinario
            ? `${fila.veterinario.nombre} ${fila.veterinario.apellido}`
            : "",
        header: "Responsable",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {row.original.veterinario
              ? `${row.original.veterinario.nombre} ${row.original.veterinario.apellido}`
              : "Sin asignar"}
          </Text>
        ),
      },
      {
        id: "acciones",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <Flex justify="flex-end" gap="1">
            <IconButton
              size="sm"
              variant="ghost"
              aria-label={`Ver ${row.original.paciente.nombre}`}
              onClick={(evento) => {
                evento.stopPropagation();
                setDetalleId(row.original.id);
              }}
            >
              <Eye size={16} />
            </IconButton>
            {puede("hospedaje.editar") &&
              (row.original.estado === "internado" ||
                row.original.estado === "observacion") && (
                <IconButton
                  size="sm"
                  variant="ghost"
                  aria-label={`Editar ${row.original.paciente.nombre}`}
                  onClick={(evento) => {
                    evento.stopPropagation();
                    abrirEditar(row.original);
                  }}
                >
                  <Pencil size={15} />
                </IconButton>
              )}
          </Flex>
        ),
      },
    ],
    [puede],
  );

  function abrirCrear() {
    setEditando(null);
    setFormAbierto(true);
  }

  function abrirEditar(hospedaje: Hospedaje) {
    setDetalleId(null);
    setEditando(hospedaje);
    setFormAbierto(true);
  }

  /** Las tarjetas de resumen funcionan como atajos de filtro. */
  function filtrarDesdeTarjeta(nuevaVista: Vista, nuevoPeriodo: Periodo = "todas") {
    const yaActiva = vista === nuevaVista && periodo === nuevoPeriodo;
    setVista(yaActiva ? "activos" : nuevaVista);
    setPeriodo(yaActiva ? "todas" : nuevoPeriodo);
    setPagina(1);
  }

  const hayFiltros =
    busqueda.trim().length > 0 ||
    vista !== "activos" ||
    tipo !== "" ||
    periodo !== "todas";

  return (
    <Box>
      <PageHeader
        titulo="Hospedaje"
        descripcion="Internaciones, postoperatorios y estadías por viaje en un solo lugar."
        migas={["Clínico", "Hospedaje"]}
        acciones={
          puede("hospedaje.crear") ? (
            <Button colorPalette="brand" onClick={abrirCrear}>
              <Plus size={16} /> Nuevo ingreso
            </Button>
          ) : null
        }
      />

      <Grid
        templateColumns={{
          base: "repeat(2, minmax(0, 1fr))",
          md: "repeat(3, minmax(0, 1fr))",
          xl: "repeat(5, minmax(0, 1fr))",
        }}
        gap="3"
        mb="4"
      >
        <TarjetaResumen
          icono={BedDouble}
          etiqueta="Internados"
          valor={resumen.data?.internados ?? 0}
          tono="info"
          activa={vista === "internado" && periodo === "todas"}
          onClick={() => filtrarDesdeTarjeta("internado")}
        />
        <TarjetaResumen
          icono={Stethoscope}
          etiqueta="En observación"
          valor={resumen.data?.enObservacion ?? 0}
          tono="warning"
          activa={vista === "observacion" && periodo === "todas"}
          onClick={() => filtrarDesdeTarjeta("observacion")}
        />
        <TarjetaResumen
          icono={Activity}
          etiqueta="Controles hoy"
          valor={resumen.data?.cuidadosHoy ?? 0}
          tono="brand"
        />
        <TarjetaResumen
          icono={CheckCircle2}
          etiqueta="Altas hoy"
          valor={resumen.data?.altasHoy ?? 0}
          tono="success"
          activa={vista === "alta" && periodo === "hoy"}
          onClick={() => filtrarDesdeTarjeta("alta", "hoy")}
        />
        <TarjetaResumen
          icono={Wallet}
          etiqueta="Estimado activo"
          valor={formatMoneda(resumen.data?.totalEstimadoActivos ?? 0)}
          tono="neutro"
          compacto
        />
      </Grid>

      <Panel flush>
        {/* Estado de la estadía: el orden sigue el recorrido del paciente. */}
        <Box
          px={{ base: "4", md: "5" }}
          borderBottomWidth="1px"
          borderColor="ink.200"
          overflowX="auto"
        >
          <Tabs.Root
            value={vista}
            onValueChange={({ value }) => {
              setVista(value as Vista);
              setPagina(1);
            }}
            variant="line"
            size="md"
          >
            <Tabs.List borderBottomWidth="0">
              <Tabs.Trigger value="activos">Activos</Tabs.Trigger>
              <Tabs.Trigger value="todos">Todos</Tabs.Trigger>
              {ESTADOS_HOSPEDAJE.map((estado) => (
                <Tabs.Trigger key={estado.valor} value={estado.valor}>
                  {estado.etiqueta}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
          </Tabs.Root>
        </Box>

        <DataTable
          data={datos?.items ?? []}
          columns={columnas}
          cargando={consulta.isPending}
          hayBusqueda={hayFiltros}
          vacioTitulo="Todavía no hay hospedajes registrados"
          vacioDetalle="Cuando registres el primer ingreso, va a aparecer en esta lista."
          claveFila={(hospedaje) => hospedaje.id}
          onFilaClick={(hospedaje) => setDetalleId(hospedaje.id)}
          estiloFila={(hospedaje) =>
            hospedaje.requiereAislamiento
              ? { bg: "warning.subtle" }
              : undefined
          }
          acciones={
            <>
              <Flex align="center" gap="2" flex="1" minW="14rem">
                <Box position="relative" w="full">
                  <Input
                    value={texto}
                    onChange={(evento) => {
                      setTexto(evento.target.value);
                      setPagina(1);
                    }}
                    placeholder="Buscar paciente, responsable, jaula o motivo..."
                    aria-label="Buscar hospedajes"
                    ps="9"
                  />
                  <Box
                    position="absolute"
                    left="3"
                    top="50%"
                    transform="translateY(-50%)"
                    color="ink.400"
                    pointerEvents="none"
                  >
                    <Search size={16} />
                  </Box>
                </Box>
              </Flex>

              <Flex gap="2" wrap="wrap">
                <NativeSelect.Root size="sm" w="auto" minW="9rem">
                  <NativeSelect.Field
                    value={tipo}
                    onChange={(evento) => {
                      setTipo(evento.target.value as "" | TipoHospedaje);
                      setPagina(1);
                    }}
                    aria-label="Tipo de estadía"
                  >
                    <option value="">Todo tipo</option>
                    {TIPOS_HOSPEDAJE.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>

                <NativeSelect.Root size="sm" w="auto" minW="8rem">
                  <NativeSelect.Field
                    value={periodo}
                    onChange={(evento) => {
                      setPeriodo(evento.target.value as Periodo);
                      setPagina(1);
                    }}
                    aria-label="Período"
                  >
                    <option value="todas">Todo el tiempo</option>
                    <option value="hoy">Hoy</option>
                    <option value="semana">Esta semana</option>
                    <option value="mes">Este mes</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Flex>
            </>
          }
        />

        {datos && (
          <Paginacion
            pagina={datos.pagina}
            totalPaginas={datos.totalPaginas}
            total={datos.total}
            porPagina={HOSPEDAJE_POR_PAGINA}
            onCambioPagina={setPagina}
            singular="hospedaje"
            plural="hospedajes"
          />
        )}
      </Panel>

      <HospedajeForm
        abierto={formAbierto}
        hospedaje={editando}
        onClose={() => {
          setFormAbierto(false);
          setEditando(null);
        }}
        onGuardado={(guardado) => {
          setFormAbierto(false);
          setEditando(null);
          setDetalleId(guardado.id);
        }}
      />

      <HospedajeDetalle
        hospedajeId={detalleId}
        onClose={() => setDetalleId(null)}
        onEditar={abrirEditar}
      />
    </Box>
  );
}

const ESTILOS_TARJETA = {
  info: { bg: "info.subtle", fg: "info.fg" },
  warning: { bg: "warning.subtle", fg: "warning.fg" },
  success: { bg: "success.subtle", fg: "success.fg" },
  brand: { bg: "brand.subtle", fg: "brand.fg" },
  neutro: { bg: "ink.100", fg: "ink.600" },
} as const;

/**
 * Indicador del resumen: una `Card` con un `Stat`. Si recibe `onClick` actúa
 * como atajo de filtro y se puede activar con teclado.
 */
function TarjetaResumen({
  icono: Icono,
  etiqueta,
  valor,
  tono,
  compacto,
  activa = false,
  onClick,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string | number;
  tono: keyof typeof ESTILOS_TARJETA;
  compacto?: boolean;
  activa?: boolean;
  onClick?: () => void;
}) {
  const estilo = ESTILOS_TARJETA[tono];

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    if (!onClick) return;
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      onClick();
    }
  }

  return (
    <Card.Root
      variant="outline"
      size="sm"
      bg="surface"
      borderColor={activa ? `${estilo.fg}` : "ink.200"}
      boxShadow={
        activa
          ? "0 0 0 3px color-mix(in srgb, var(--chakra-colors-brand-500) 18%, transparent)"
          : undefined
      }
      cursor={onClick ? "pointer" : "default"}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? activa : undefined}
      onClick={onClick}
      onKeyDown={alTeclear}
      transition="transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease"
      _hover={onClick ? { transform: "translateY(-2px)", boxShadow: "md" } : undefined}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}
    >
      <Card.Body>
        <Flex align="center" gap="3">
          <Flex
            align="center"
            justify="center"
            w="10"
            h="10"
            flexShrink={0}
            borderRadius="lg"
            bg={estilo.bg}
            color={estilo.fg}
          >
            <Icono size={18} />
          </Flex>
          <Stat.Root minW={0} gap="0">
            <Stat.Label
              fontSize="2xs"
              color="ink.500"
              textTransform="uppercase"
              letterSpacing="0.04em"
            >
              {etiqueta}
            </Stat.Label>
            <Stat.ValueText
              fontSize={compacto ? "sm" : "xl"}
              fontWeight="bold"
              color="ink.900"
              fontVariantNumeric="tabular-nums"
              truncate
            >
              {valor}
            </Stat.ValueText>
            {onClick && (
              <Stat.HelpText fontSize="2xs" color="ink.500">
                {activa ? "Filtro aplicado" : "Tocá para filtrar"}
              </Stat.HelpText>
            )}
          </Stat.Root>
        </Flex>
      </Card.Body>
    </Card.Root>
  );
}