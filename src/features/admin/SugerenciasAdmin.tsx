import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  NativeSelect,
  Stack,
  Text,
  Textarea,
  chakra,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Archive,
  Eye,
  MessageSquarePlus,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { CampoBusqueda } from "@/components/data/CampoBusqueda";
import { DataTable } from "@/components/data/DataTable";
import { FormDialog } from "@/components/data/FormDialog";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { Alert } from "@/components/ui/alert";
import { toaster } from "@/components/ui/toaster";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatFechaHora } from "@/lib/formato";
import {
  ESTADO_META,
  ESTADOS_FILTRO,
  TIPO_META,
} from "@/features/sugerencias/sugerencias.utils";
import type { EstadoSugerencia } from "@/features/sugerencias/sugerencias.service";
import {
  SUGERENCIAS_ADMIN_POR_PAGINA,
  useActualizarSugerencia,
  useSugerenciasAdmin,
  type SugerenciaAdmin,
} from "./admin-sugerencias.service";

/**
 * Bandeja de sugerencias del Panel global.
 *
 * `veterinaria` llega desde la columna de alerta de Solicitudes o de Prueba
 * gratuita: al hacer clic en la fila, la bandeja se abre ya acotada a esa
 * veterinaria. Sin filtro, muestra el historial completo de la plataforma.
 */
export function SugerenciasAdmin({
  veterinaria,
  onQuitarFiltro,
}: {
  veterinaria: { id: number; nombre: string } | null;
  onQuitarFiltro: () => void;
}) {
  const [estado, setEstado] = useState<EstadoSugerencia | "todas">("todas");
  const [pagina, setPagina] = useState(1);
  const { texto, setTexto, busqueda } = useBusquedaDiferida();

  const consulta = useSugerenciasAdmin({
    estado,
    busqueda,
    pagina,
    veterinariaId: veterinaria?.id ?? null,
  });

  const marcarLeida = useActualizarSugerencia();
  const actualizar = useActualizarSugerencia();

  const [seleccionada, setSeleccionada] = useState<SugerenciaAdmin | null>(null);
  const [respuesta, setRespuesta] = useState("");
  const [error, setError] = useState<string | null>(null);

  const abrir = useCallback(
    (sugerencia: SugerenciaAdmin) => {
      setSeleccionada(sugerencia);
      setRespuesta(sugerencia.respuesta ?? "");
      setError(null);
      actualizar.reset();

      // Abrir el mensaje ya lo da por leído: la alerta de la fila tiene que
      // apagarse sin obligar al SuperAdmin a un clic extra.
      if (sugerencia.estado === "nueva") {
        marcarLeida.mutate(
          { id: sugerencia.id, estado: "leida" },
          {
            onSuccess: () => {
              setSeleccionada((actual) =>
                actual && actual.id === sugerencia.id
                  ? {
                      ...actual,
                      estado: "leida",
                      leidaEn: new Date().toISOString(),
                    }
                  : actual,
              );
            },
          },
        );
      }
    },
    [actualizar, marcarLeida],
  );

  const cerrar = () => {
    if (actualizar.isPending) return;
    setSeleccionada(null);
    setError(null);
    actualizar.reset();
  };

  const respuestaValida = respuesta.trim().length >= 5;

  const responder = () => {
    if (!seleccionada || !respuestaValida) return;

    actualizar.mutate(
      { id: seleccionada.id, respuesta: respuesta.trim() },
      {
        onSuccess: ({ mensaje }) => {
          toaster.success({
            title: "Respuesta enviada",
            description: mensaje,
          });
          setSeleccionada(null);
          setRespuesta("");
          setError(null);
        },
        onError: (errorRespuesta) =>
          setError(mensajeDeError(errorRespuesta)),
      },
    );
  };

  const archivar = () => {
    if (!seleccionada) return;

    actualizar.mutate(
      { id: seleccionada.id, estado: "archivada" },
      {
        onSuccess: ({ mensaje }) => {
          toaster.success({
            title: "Sugerencia archivada",
            description: mensaje,
          });
          setSeleccionada(null);
          setError(null);
        },
        onError: (errorArchivo) => setError(mensajeDeError(errorArchivo)),
      },
    );
  };

  const columnas = useMemo<ColumnDef<SugerenciaAdmin, unknown>[]>(
    () => [
      {
        id: "veterinaria",
        header: "Veterinaria",
        enableSorting: false,
        cell: ({ row }) => (
          <Box minW="0">
            <Text fontWeight="semibold" color="ink.900" fontSize="sm" truncate>
              {row.original.veterinaria.nombreComercial}
            </Text>
            <Text fontSize="xs" color="ink.500" truncate>
              RUC {row.original.veterinaria.ruc}
            </Text>
          </Box>
        ),
      },
      {
        id: "mensaje",
        header: "Mensaje",
        enableSorting: false,
        cell: ({ row }) => (
          <Box minW="0" maxW="26rem">
            <Text fontWeight="semibold" color="ink.900" fontSize="sm" truncate>
              {row.original.asunto}
            </Text>
            <Text fontSize="xs" color="ink.500" lineClamp={2} mt="0.5">
              {row.original.mensaje}
            </Text>
            <Text fontSize="xs" color="ink.400" mt="1" truncate>
              {row.original.autor.nombre} {row.original.autor.apellido} ·{" "}
              {row.original.autor.email}
            </Text>
          </Box>
        ),
      },
      {
        id: "tipo",
        header: "Tipo",
        enableSorting: false,
        cell: ({ row }) => {
          const meta = TIPO_META[row.original.tipo];

          return (
            <Badge colorPalette={meta.color} variant="subtle" size="sm">
              {meta.etiqueta}
            </Badge>
          );
        },
      },
      {
        id: "estado",
        header: "Estado",
        enableSorting: false,
        cell: ({ row }) => {
          const meta = ESTADO_META[row.original.estado];

          return (
            <Badge colorPalette={meta.color} variant="subtle" size="sm">
              {meta.etiqueta}
            </Badge>
          );
        },
      },
      {
        id: "creadoEn",
        header: "Recibida",
        enableSorting: false,
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {formatFechaHora(row.original.creadoEn)}
          </Text>
        ),
      },
      {
        id: "acciones",
        header: "",
        enableSorting: false,
        meta: { align: "right" },
        cell: ({ row }) => (
          <Flex justify="flex-end">
            <Button
              size="xs"
              variant="subtle"
              colorPalette="brand"
              onClick={(evento) => {
                evento.stopPropagation();
                abrir(row.original);
              }}
            >
              <Eye size={14} /> Abrir
            </Button>
          </Flex>
        ),
      },
    ],
    // `abrir` sólo depende de las mutaciones de la bandeja y de setters.
    [abrir],
  );

  const accionesListado = (
    <Flex w="full" gap="3" align="center" wrap="wrap">
      <CampoBusqueda
        valor={texto}
        onChange={(valor) => {
          setTexto(valor);
          setPagina(1);
        }}
        placeholder="Buscar por veterinaria, asunto, autor o mensaje…"
      />

      <NativeSelect.Root size="sm" w={{ base: "full", sm: "11rem" }}>
        <NativeSelect.Field
          value={estado}
          onChange={(evento) => {
            setEstado(evento.target.value as EstadoSugerencia | "todas");
            setPagina(1);
          }}
          aria-label="Filtrar sugerencias por estado"
        >
          {ESTADOS_FILTRO.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>

      {veterinaria && (
        <Button size="sm" variant="outline" onClick={onQuitarFiltro}>
          <X size={14} /> {veterinaria.nombre}
        </Button>
      )}
    </Flex>
  );

  return (
    <Stack gap="4">
      <Box>
        <Flex align="center" gap="2" mb="1">
          <MessageSquarePlus
            size={18}
            color="var(--chakra-colors-brand-600)"
          />
          <Text fontWeight="semibold" color="ink.900">
            Sugerencias y mejoras
          </Text>
        </Flex>
        <Text fontSize="sm" color="ink.600">
          Mensajes que los usuarios envían desde "Sugerencias". Responder genera
          una notificación para el autor; archivar sólo limpia la bandeja.
        </Text>
      </Box>

      {consulta.isError && (
        <Alert
          status="error"
          rounded="md"
          title="No pudimos cargar las sugerencias"
        >
          {mensajeDeError(consulta.error)}
        </Alert>
      )}

      <DataTable
        data={consulta.data?.items ?? []}
        columns={columnas}
        cargando={consulta.isLoading}
        claveFila={(sugerencia) => sugerencia.id}
        hayBusqueda={busqueda.length > 0}
        vacioTitulo={
          veterinaria
            ? "Esta veterinaria no tiene sugerencias"
            : "Todavía no hay sugerencias"
        }
        vacioDetalle={
          veterinaria
            ? "Cuando alguien de esa veterinaria envíe un mensaje, va a aparecer acá."
            : "Cuando un usuario envíe una sugerencia desde el menú, la vas a ver en esta bandeja."
        }
        acciones={accionesListado}
        onFilaClick={abrir}
        compacta
      />

      {consulta.data && (
        <Paginacion
          pagina={consulta.data.pagina}
          totalPaginas={consulta.data.totalPaginas}
          total={consulta.data.total}
          porPagina={SUGERENCIAS_ADMIN_POR_PAGINA}
          onCambioPagina={setPagina}
          singular="sugerencia"
          plural="sugerencias"
        />
      )}

      <FormDialog
        abierto={Boolean(seleccionada)}
        onClose={cerrar}
        titulo={seleccionada?.asunto ?? "Sugerencia"}
        descripcion={
          seleccionada
            ? `${seleccionada.veterinaria.nombreComercial} · ${seleccionada.autor.nombre} ${seleccionada.autor.apellido} · ${formatFechaHora(seleccionada.creadoEn)}`
            : undefined
        }
        ancho="lg"
        textoConfirmar="Enviar respuesta"
        guardando={actualizar.isPending}
        bloquearCierre={actualizar.isPending}
        confirmarDeshabilitado={!respuestaValida}
        onConfirmar={responder}
        acciones={
          seleccionada && seleccionada.estado !== "archivada" ? (
            <Button
              variant="ghost"
              colorPalette="gray"
              onClick={archivar}
              disabled={actualizar.isPending}
            >
              <Archive size={15} /> Archivar
            </Button>
          ) : undefined
        }
      >
        {seleccionada && (
          <Stack gap="4">
            <Flex gap="2" wrap="wrap">
              <Badge
                colorPalette={TIPO_META[seleccionada.tipo].color}
                variant="subtle"
                size="sm"
              >
                {TIPO_META[seleccionada.tipo].etiqueta}
              </Badge>
              <Badge
                colorPalette={ESTADO_META[seleccionada.estado].color}
                variant="subtle"
                size="sm"
              >
                {ESTADO_META[seleccionada.estado].etiqueta}
              </Badge>
              <Text fontSize="xs" color="ink.500">
                {seleccionada.autor.email}
              </Text>
            </Flex>

            <Box
              borderWidth="1px"
              borderColor="ink.200"
              borderRadius="md"
              p="4"
              bg="ink.50"
            >
              <Text fontSize="sm" color="ink.800" whiteSpace="pre-wrap">
                {seleccionada.mensaje}
              </Text>
            </Box>

            {seleccionada.respuesta && (
              <Box
                borderWidth="1px"
                borderColor="brand.emphasized"
                borderLeftWidth="3px"
                borderLeftColor="brand.500"
                borderRadius="md"
                p="4"
                bg="brand.subtle"
              >
                <Text
                  fontSize="xs"
                  color="brand.fg"
                  fontWeight="semibold"
                  mb="1"
                >
                  Respuesta enviada
                  {seleccionada.respondidaPorUsuario
                    ? ` por ${seleccionada.respondidaPorUsuario.nombre} ${seleccionada.respondidaPorUsuario.apellido}`
                    : ""}
                </Text>
                <Text fontSize="sm" color="ink.800" whiteSpace="pre-wrap">
                  {seleccionada.respuesta}
                </Text>
                {seleccionada.respondidaEn && (
                  <Text fontSize="xs" color="ink.500" mt="2">
                    {formatFechaHora(seleccionada.respondidaEn)}
                  </Text>
                )}
              </Box>
            )}

            <Field.Root invalid={respuesta.length > 0 && !respuestaValida}>
              <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
                Responder al cliente
              </Field.Label>
              <Textarea
                value={respuesta}
                onChange={(evento) => setRespuesta(evento.target.value)}
                placeholder="Escribí una respuesta para quien envió el mensaje…"
                rows={4}
                resize="vertical"
                maxLength={4000}
              />
              <Field.HelperText fontSize="xs" color="ink.500">
                Mínimo 5 caracteres. La respuesta le llega al autor como
                notificación y queda visible en su historial.
              </Field.HelperText>
              {respuesta.length > 0 && !respuestaValida && (
                <Field.ErrorText fontSize="xs" mt="0.5">
                  La respuesta debe tener al menos 5 caracteres.
                </Field.ErrorText>
              )}
            </Field.Root>

            {error && (
              <Alert status="error" title="No pudimos actualizar la sugerencia">
                {error}
              </Alert>
            )}
          </Stack>
        )}
      </FormDialog>
    </Stack>
  );
}

/**
 * Alerta compacta para la columna de Solicitudes y Prueba gratuita.
 *
 * Sin mensajes nuevos no dibuja nada: una fila llena de "0" es ruido. Con
 * mensajes nuevos es un botón que abre la bandeja ya filtrada por esa
 * veterinaria.
 */
export function AlertaSugerencias({
  nuevas,
  onClick,
}: {
  nuevas: number;
  onClick: () => void;
}) {
  if (nuevas <= 0) {
    return (
      <Text fontSize="xs" color="ink.400">
        —
      </Text>
    );
  }

  return (
    <chakra.button
      type="button"
      onClick={(evento: React.MouseEvent) => {
        evento.stopPropagation();
        onClick();
      }}
      display="inline-flex"
      alignItems="center"
      gap="1.5"
      px="2.5"
      py="1"
      borderRadius="full"
      bg="warning.subtle"
      color="warning.fg"
      borderWidth="1px"
      borderColor="warning.emphasized"
      fontSize="xs"
      fontWeight="semibold"
      transition="background 0.15s ease, border-color 0.15s ease"
      _hover={{ bg: "warning.muted", borderColor: "warning.emphasized" }}
      aria-label={`${nuevas} sugerencia${nuevas === 1 ? "" : "s"} nueva${
        nuevas === 1 ? "" : "s"
      }`}
    >
      <MessageSquarePlus size={13} />
      {nuevas} nueva{nuevas === 1 ? "" : "s"}
    </chakra.button>
  );
}
