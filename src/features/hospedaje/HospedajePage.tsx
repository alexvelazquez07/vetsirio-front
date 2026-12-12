import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  IconButton,
  Input,
  NativeSelect,
  Text,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Activity,
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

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
import {
  AvatarMascota,
  VisorFotoMascota,
  type FotoPaciente,
} from "./HospedajePartes";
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
  const [fotoAmpliada, setFotoAmpliada] = useState<FotoPaciente | null>(null);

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
                onAmpliar={() =>
                  setFotoAmpliada({
                    nombre: paciente.nombre,
                    fotoUrl: paciente.fotoUrl,
                    detalle: [
                      paciente.especie?.nombre,
                      nombreResponsable(paciente),
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  })
                }
              />
              <Box minW={0}>
                <Flex align="center" gap="1.5">
                  <Text fontWeight="semibold" color="ink.900" fontSize="sm" truncate>
                    {paciente.nombre}
                  </Text>
                  {(row.original.requiereAislamiento || paciente.alergias) && (
                    <AlertTriangle
                      size={13}
                      color="var(--chakra-colors-orange-500)"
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
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {[row.original.sector, row.original.jaula]
              .filter(Boolean)
              .join(" · ") || "Sin asignar"}
          </Text>
        ),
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
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {row.original.altaPrevista
              ? fechaCalendario(row.original.altaPrevista)
              : "Sin fecha"}
          </Text>
        ),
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
          color="blue"
        />
        <TarjetaResumen
          icono={Stethoscope}
          etiqueta="En observación"
          valor={resumen.data?.enObservacion ?? 0}
          color="orange"
        />
        <TarjetaResumen
          icono={Activity}
          etiqueta="Controles hoy"
          valor={resumen.data?.cuidadosHoy ?? 0}
          color="brand"
        />
        <TarjetaResumen
          icono={CheckCircle2}
          etiqueta="Altas hoy"
          valor={resumen.data?.altasHoy ?? 0}
          color="green"
        />
        <TarjetaResumen
          icono={Wallet}
          etiqueta="Estimado activo"
          valor={formatMoneda(resumen.data?.totalEstimadoActivos ?? 0)}
          color="gray"
          compacto
        />
      </Grid>

      <Panel flush>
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
              ? { bg: "orange.50" }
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
                    value={vista}
                    onChange={(evento) => {
                      setVista(evento.target.value as Vista);
                      setPagina(1);
                    }}
                    aria-label="Estado"
                  >
                    <option value="activos">Activos</option>
                    <option value="todos">Todos</option>
                    {ESTADOS_HOSPEDAJE.map((estado) => (
                      <option key={estado.valor} value={estado.valor}>
                        {estado.etiqueta}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>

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

      <VisorFotoMascota
        paciente={fotoAmpliada}
        onCerrar={() => setFotoAmpliada(null)}
      />
    </Box>
  );
}

const ESTILOS_TARJETA = {
  blue: { bg: "blue.50", fg: "blue.600" },
  orange: { bg: "orange.50", fg: "orange.600" },
  green: { bg: "green.50", fg: "green.600" },
  brand: { bg: "brand.subtle", fg: "brand.fg" },
  gray: { bg: "gray.100", fg: "gray.600" },
} as const;

function TarjetaResumen({
  icono: Icono,
  etiqueta,
  valor,
  color,
  compacto,
}: {
  icono: typeof Activity;
  etiqueta: string;
  valor: string | number;
  color: keyof typeof ESTILOS_TARJETA;
  compacto?: boolean;
}) {
  const estilo = ESTILOS_TARJETA[color];

  return (
    <Panel padding="3.5">
      <Flex align="center" gap="3">
        <Flex
          align="center"
          justify="center"
          w="9"
          h="9"
          flexShrink={0}
          borderRadius="lg"
          bg={estilo.bg}
          color={estilo.fg}
        >
          <Icono size={17} />
        </Flex>
        <Box minW={0}>
          <Text
            fontSize="2xs"
            color="ink.500"
            textTransform="uppercase"
            letterSpacing="0.04em"
          >
            {etiqueta}
          </Text>
          <Text
            fontSize={compacto ? "sm" : "lg"}
            fontWeight="bold"
            color="ink.900"
            truncate
          >
            {valor}
          </Text>
        </Box>
      </Flex>
    </Panel>
  );
}
