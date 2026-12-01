import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Input,
  NativeSelect,
  Stack,
  Text,
  Textarea,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Eye,
  MessageSquarePlus,
  Send,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";

import { CampoBusqueda } from "@/components/data/CampoBusqueda";
import { DataTable } from "@/components/data/DataTable";
import { FormDialog } from "@/components/data/FormDialog";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { toaster } from "@/components/ui/toaster";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatFechaHora } from "@/lib/formato";
import {
  SUGERENCIAS_POR_PAGINA,
  useCrearSugerencia,
  useMisSugerencias,
  type Sugerencia,
  type TipoSugerencia,
} from "./sugerencias.service";
import { ESTADO_META, TIPO_META, TIPOS } from "./sugerencias.utils";

/**
 * Sugerencias y mejoras del sistema.
 *
 * El usuario deja un mensaje libre y ve el historial de lo que envió, con la
 * respuesta del equipo de VetSirio cuando existe. El mensaje no se publica en
 * la veterinaria: lo lee únicamente el SuperAdmin desde el Panel global.
 */
export function SugerenciasPage() {
  return (
    <Box>
      <PageHeader
        titulo="Sugerencias"
        descripcion="Contanos qué mejorarías de VetSirio. Tu mensaje lo lee directamente el equipo de la plataforma."
        migas={["Inicio", "Sugerencias"]}
      />

      <Grid
        templateColumns={{ base: "1fr", xl: "minmax(0, 26rem) minmax(0, 1fr)" }}
        gap="5"
        alignItems="start"
      >
        <Panel>
          <FormularioSugerencia />
        </Panel>

        <HistorialSugerencias />
      </Grid>
    </Box>
  );
}

function FormularioSugerencia() {
  const crear = useCrearSugerencia();

  const [tipo, setTipo] = useState<TipoSugerencia>("sugerencia");
  const [asunto, setAsunto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [intento, setIntento] = useState(false);

  const asuntoLimpio = asunto.trim();
  const mensajeLimpio = mensaje.trim();

  const asuntoValido = asuntoLimpio.length >= 4 && asuntoLimpio.length <= 150;
  const mensajeValido =
    mensajeLimpio.length >= 10 && mensajeLimpio.length <= 4000;
  const valido = asuntoValido && mensajeValido;

  const enviar = () => {
    setIntento(true);

    if (!valido) return;

    crear.mutate(
      { tipo, asunto: asuntoLimpio, mensaje: mensajeLimpio },
      {
        onSuccess: ({ mensaje: respuesta }) => {
          toaster.success({
            title: "Sugerencia enviada",
            description: respuesta,
          });
          setTipo("sugerencia");
          setAsunto("");
          setMensaje("");
          setIntento(false);
        },
        onError: (error) => {
          toaster.error({
            title: "No pudimos enviar tu sugerencia",
            description: mensajeDeError(error),
          });
        },
      },
    );
  };

  return (
    <Stack gap="4">
      <Flex align="center" gap="2">
        <MessageSquarePlus size={18} color="var(--chakra-colors-brand-600)" />
        <Text fontWeight="semibold" color="ink.900">
          Contanos tu idea
        </Text>
      </Flex>
      <Text fontSize="sm" color="ink.600">
        Podés pedir una mejora, reportar algo que no funciona o dejar cualquier
        comentario. Cuanto más concreto, más fácil es resolverlo.
      </Text>

      <Field.Root required>
        <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
          Tipo de mensaje
        </Field.Label>
        <NativeSelect.Root size="sm">
          <NativeSelect.Field
            value={tipo}
            onChange={(evento) =>
              setTipo(evento.target.value as TipoSugerencia)
            }
            aria-label="Tipo de mensaje"
          >
            {TIPOS.map((opcion) => (
              <option key={opcion.valor} value={opcion.valor}>
                {opcion.etiqueta}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Field.Root>

      <Field.Root required invalid={intento && !asuntoValido}>
        <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
          Asunto
          <Field.RequiredIndicator />
        </Field.Label>
        <Input
          value={asunto}
          onChange={(evento) => setAsunto(evento.target.value)}
          placeholder="Ej.: Poder buscar pacientes por dueño"
          maxLength={150}
        />
        <Field.HelperText fontSize="xs" color="ink.500">
          Entre 4 y 150 caracteres.
        </Field.HelperText>
        {intento && !asuntoValido && (
          <Field.ErrorText fontSize="xs" mt="0.5">
            Escribí un asunto de al menos 4 caracteres.
          </Field.ErrorText>
        )}
      </Field.Root>

      <Field.Root required invalid={intento && !mensajeValido}>
        <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
          Mensaje
          <Field.RequiredIndicator />
        </Field.Label>
        <Textarea
          value={mensaje}
          onChange={(evento) => setMensaje(evento.target.value)}
          placeholder="Describí tu sugerencia, qué problema viste y qué esperabas que pasara…"
          rows={6}
          resize="vertical"
          maxLength={4000}
        />
        <Field.HelperText fontSize="xs" color="ink.500">
          Mínimo 10 caracteres. No incluyas datos sensibles de clientes.
        </Field.HelperText>
        {intento && !mensajeValido && (
          <Field.ErrorText fontSize="xs" mt="0.5">
            Contanos un poco más: al menos 10 caracteres.
          </Field.ErrorText>
        )}
      </Field.Root>

      <Button
        colorPalette="brand"
        onClick={enviar}
        loading={crear.isPending}
        loadingText="Enviando…"
        alignSelf="flex-start"
      >
        <Send size={16} /> Enviar sugerencia
      </Button>

      <Alert status="info" title="Sólo lo ve el equipo de VetSirio">
        Tu mensaje no se comparte con el resto de la veterinaria. Si el equipo
        te responde, vas a verlo en el historial y en la campanita.
      </Alert>
    </Stack>
  );
}

function HistorialSugerencias() {
  const [pagina, setPagina] = useState(1);
  const { texto, setTexto, busqueda } = useBusquedaDiferida();
  const consulta = useMisSugerencias({ busqueda, pagina });

  const [seleccionada, setSeleccionada] = useState<Sugerencia | null>(null);

  const columnas = useMemo<ColumnDef<Sugerencia, unknown>[]>(
    () => [
      {
        id: "asunto",
        header: "Asunto",
        enableSorting: false,
        cell: ({ row }) => (
          <Box minW="0">
            <Text fontWeight="semibold" color="ink.900" fontSize="sm" truncate>
              {row.original.asunto}
            </Text>
            <Badge
              colorPalette={TIPO_META[row.original.tipo].color}
              variant="subtle"
              size="sm"
              mt="1"
            >
              {TIPO_META[row.original.tipo].etiqueta}
            </Badge>
          </Box>
        ),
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
        header: "Enviada",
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
                setSeleccionada(row.original);
              }}
            >
              <Eye size={14} /> Ver
            </Button>
          </Flex>
        ),
      },
    ],
    [],
  );

  const accionesListado = (
    <CampoBusqueda
      valor={texto}
      onChange={(valor) => {
        setTexto(valor);
        setPagina(1);
      }}
      placeholder="Buscar en tus mensajes…"
    />
  );

  return (
    <Panel flush>
      <Box px={{ base: "4", md: "5" }} pt="4" pb="1">
        <Flex align="center" gap="2">
          <Sparkles size={18} color="var(--chakra-colors-brand-600)" />
          <Text fontWeight="semibold" color="ink.900">
            Tus mensajes
          </Text>
        </Flex>
        <Text fontSize="sm" color="ink.600" mt="1">
          Historial de lo que enviaste y las respuestas del equipo.
        </Text>
      </Box>

      {consulta.isError && (
        <Alert
          status="error"
          rounded="md"
          title="No pudimos cargar tus mensajes"
          m="4"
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
        vacioTitulo="Todavía no enviaste sugerencias"
        vacioDetalle="Cuando mandes la primera, vas a poder seguir acá su estado y la respuesta del equipo."
        acciones={accionesListado}
        onFilaClick={setSeleccionada}
      />

      {consulta.data && (
        <Paginacion
          pagina={consulta.data.pagina}
          totalPaginas={consulta.data.totalPaginas}
          total={consulta.data.total}
          porPagina={SUGERENCIAS_POR_PAGINA}
          onCambioPagina={setPagina}
          singular="mensaje"
          plural="mensajes"
        />
      )}

      <FormDialog
        abierto={Boolean(seleccionada)}
        onClose={() => setSeleccionada(null)}
        titulo={seleccionada?.asunto ?? "Sugerencia"}
        descripcion={
          seleccionada
            ? `Enviada el ${formatFechaHora(seleccionada.creadoEn)}`
            : undefined
        }
        ancho="lg"
        textoCancelar="Cerrar"
        ocultarConfirmar
      >
        {seleccionada && <DetalleSugerencia sugerencia={seleccionada} />}
      </FormDialog>
    </Panel>
  );
}

function DetalleSugerencia({ sugerencia }: { sugerencia: Sugerencia }) {
  const tipo = TIPO_META[sugerencia.tipo];
  const estado = ESTADO_META[sugerencia.estado];

  return (
    <Stack gap="4">
      <Flex gap="2" wrap="wrap">
        <Badge colorPalette={tipo.color} variant="subtle" size="sm">
          {tipo.etiqueta}
        </Badge>
        <Badge colorPalette={estado.color} variant="subtle" size="sm">
          {estado.etiqueta}
        </Badge>
      </Flex>

      <Box
        borderWidth="1px"
        borderColor="ink.200"
        borderRadius="md"
        p="4"
        bg="ink.50"
      >
        <Text fontSize="sm" color="ink.800" whiteSpace="pre-wrap">
          {sugerencia.mensaje}
        </Text>
      </Box>

      {sugerencia.respuesta ? (
        <Box
          borderWidth="1px"
          borderColor="brand.emphasized"
          borderLeftWidth="3px"
          borderLeftColor="brand.500"
          borderRadius="md"
          p="4"
          bg="brand.subtle"
        >
          <Text fontSize="xs" color="brand.fg" fontWeight="semibold" mb="1">
            Respuesta del equipo
          </Text>
          <Text fontSize="sm" color="ink.800" whiteSpace="pre-wrap">
            {sugerencia.respuesta}
          </Text>
          {sugerencia.respondidaEn && (
            <Text fontSize="xs" color="ink.500" mt="2">
              Respondida el {formatFechaHora(sugerencia.respondidaEn)}
            </Text>
          )}
        </Box>
      ) : (
        <Alert status="info" title="Todavía sin respuesta">
          El equipo de VetSirio revisa las sugerencias y te responde por acá.
          También te va a llegar una notificación.
        </Alert>
      )}
    </Stack>
  );
}
