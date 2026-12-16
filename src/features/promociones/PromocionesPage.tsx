import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  NativeSelect,
  Text,
  chakra,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarClock,
  CalendarX,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable } from "@/components/data/DataTable";
import { FormDialog } from "@/components/data/FormDialog";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel } from "@/components/layout/PageHeader";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import {
  errorDeCampo,
  mensajeDeError,
  useDialogo,
} from "@/features/clients/clients.service";
import { formatFechaCalendario, formatMoneda } from "@/lib/formato";
import { ApiError } from "@/services/api";
import { PromocionForm } from "./PromocionForm";
import {
  PROMOCIONES_POR_PAGINA,
  type EstadoPromocion,
  type Promocion,
  type PromocionPayload,
  useActualizarPromocion,
  useCrearPromocion,
  useDesactivarPromocion,
  usePromocionDetalle,
  usePromocionResumen,
  usePromociones,
  useReactivarPromocion,
} from "./promociones.service";

const ESTADOS: Record<
  EstadoPromocion,
  { etiqueta: string; paleta: "success" | "orange" | "red" | "gray" }
> = {
  activa: { etiqueta: "Activa", paleta: "success" },
  programada: { etiqueta: "Programada", paleta: "orange" },
  vencida: { etiqueta: "Vencida", paleta: "red" },
  inactiva: { etiqueta: "Inactiva", paleta: "gray" },
};

function TarjetaResumen({
  icono: Icono,
  etiqueta,
  valor,
  detalle,
  color = "brand",
}: {
  icono: typeof Sparkles;
  etiqueta: string;
  valor: string | number;
  detalle: string;
  color?: "brand" | "success" | "orange" | "red" | "gray";
}) {
  return (
    <Box
      bg="surface"
      borderWidth="1px"
      borderColor="ink.200"
      borderRadius="xl"
      p={{ base: "4", md: "5" }}
      boxShadow="sm"
    >
      <Flex align="flex-start" justify="space-between" gap="3">
        <Box minW="0">
          <Text
            fontSize="2xs"
            fontWeight="semibold"
            color="ink.500"
            textTransform="uppercase"
            letterSpacing="0.05em"
          >
            {etiqueta}
          </Text>
          <Text
            fontSize={{ base: "xl", md: "2xl" }}
            fontWeight="bold"
            color="ink.900"
            lineHeight="1.2"
            mt="1.5"
            fontVariantNumeric="tabular-nums"
          >
            {valor}
          </Text>
          <Text fontSize="xs" color="ink.500" mt="1">
            {detalle}
          </Text>
        </Box>
        <Flex
          align="center"
          justify="center"
          w="10"
          h="10"
          flexShrink={0}
          borderRadius="lg"
          bg={`${color}.subtle`}
          color={`${color}.600`}
        >
          <Icono size={20} />
        </Flex>
      </Flex>
    </Box>
  );
}

function vigenciaTexto(promocion: Promocion): string {
  const desde = formatFechaCalendario(promocion.vigenteDesde);
  if (!promocion.vigenteHasta) return `Desde ${desde}`;
  return `${desde} → ${formatFechaCalendario(promocion.vigenteHasta)}`;
}

export function PromocionesPage() {
  const { puede } = useAuth();
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState<EstadoPromocion | "">("");
  const { texto, setTexto, busqueda } = useBusquedaDiferida();
  const dialogo = useDialogo();

  const filtros = {
    busqueda,
    pagina,
    ...(estado ? { estado } : {}),
  };

  const consulta = usePromociones(filtros);
  const resumen = usePromocionResumen();
  const detalle = usePromocionDetalle(
    dialogo.editando ? (dialogo.id ?? undefined) : undefined,
  );
  const crear = useCrearPromocion();
  const actualizar = useActualizarPromocion();
  const desactivar = useDesactivarPromocion();
  const reactivar = useReactivarPromocion();

  const promocionEnListado = useMemo<Promocion | null>(() => {
    if (!dialogo.editando) return null;
    return consulta.data?.items.find((item) => item.id === dialogo.id) ?? null;
  }, [dialogo.editando, dialogo.id, consulta.data]);

  const promocionEditando = detalle.data ?? promocionEnListado;
  const guardando = crear.isPending || actualizar.isPending;
  const errorMutation = crear.error ?? actualizar.error;

  const columnas = useMemo<ColumnDef<Promocion>[]>(
    () => [
      {
        accessorKey: "codigo",
        header: "Código",
        cell: ({ row }) => (
          <chakra.span fontSize="sm" color="ink.600" fontFamily="mono">
            {row.original.codigo}
          </chakra.span>
        ),
      },
      {
        accessorKey: "nombre",
        header: "Promoción",
        cell: ({ row }) => (
          <Box>
            <chakra.span fontWeight="semibold" color="ink.900">
              {row.original.nombre}
            </chakra.span>
            {row.original.descripcion && (
              <chakra.span display="block" fontSize="xs" color="ink.500">
                {row.original.descripcion}
              </chakra.span>
            )}
          </Box>
        ),
      },
      {
        accessorKey: "componentes",
        header: "Componentes",
        cell: ({ row }) => (
          <Badge colorPalette="brand" variant="subtle" size="sm">
            {row.original.componentes}{" "}
            {row.original.componentes === 1 ? "ítem" : "ítems"}
          </Badge>
        ),
      },
      {
        accessorKey: "precio",
        header: "Precio",
        cell: ({ row }) => (
          <chakra.span fontWeight="medium" color="ink.900">
            {formatMoneda(Number(row.original.precio))}
          </chakra.span>
        ),
      },
      {
        accessorKey: "vigenteDesde",
        header: "Vigencia",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {vigenciaTexto(row.original)}
          </Text>
        ),
      },
      {
        accessorKey: "estado",
        header: "Estado",
        cell: ({ row }) => {
          const config = ESTADOS[row.original.estado];
          return (
            <Badge colorPalette={config.paleta} variant="solid" size="sm">
              {config.etiqueta}
            </Badge>
          );
        },
      },
      {
        id: "acciones",
        header: "",
        meta: { align: "right" },
        enableSorting: false,
        cell: ({ row }) => (
          <Flex justify="flex-end" gap="1">
            {puede("promociones.editar") && (
              <chakra.button
                type="button"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  dialogo.abrirEditar(row.original.id);
                }}
                p="1.5"
                borderRadius="md"
                color="ink.500"
                _hover={{ bg: "ink.100", color: "brand.fg" }}
                aria-label={`Editar ${row.original.nombre}`}
                title="Editar"
              >
                <Pencil size={16} />
              </chakra.button>
            )}
            {(row.original.activo
              ? puede("promociones.eliminar")
              : puede("promociones.editar")) && (
              <chakra.button
                type="button"
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  void alternarEstado(row.original);
                }}
                p="1.5"
                borderRadius="md"
                color="ink.500"
                _hover={{
                  bg: row.original.activo ? "danger.subtle" : "success.subtle",
                  color: row.original.activo ? "danger.600" : "success.600",
                }}
                aria-label={
                  row.original.activo ? "Desactivar promoción" : "Reactivar promoción"
                }
                title={row.original.activo ? "Desactivar" : "Reactivar"}
              >
                {row.original.activo ? <Trash2 size={16} /> : <RotateCcw size={16} />}
              </chakra.button>
            )}
          </Flex>
        ),
      },
    ],
    [puede, dialogo],
  );

  async function alternarEstado(promocion: Promocion) {
    try {
      const respuesta = promocion.activo
        ? await desactivar.mutateAsync(promocion.id)
        : await reactivar.mutateAsync(promocion.id);
      toaster.success({
        title: promocion.activo ? "Promoción desactivada" : "Promoción reactivada",
        description: respuesta.mensaje,
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo cambiar el estado",
        description: mensajeDeError(error),
      });
    }
  }

  function alGuardar(datos: PromocionPayload) {
    const esEdicion = dialogo.modo === "editar";
    const mutacion =
      dialogo.modo === "editar"
        ? actualizar.mutateAsync({ id: dialogo.id!, datos })
        : crear.mutateAsync(datos);

    mutacion
      .then(() => {
        toaster.success({
          title: esEdicion ? "Promoción actualizada" : "Promoción creada",
          description: datos.nombre,
        });
        dialogo.cerrar();
        if (!esEdicion) setPagina(1);
      })
      .catch(() => {
        // El error se muestra dentro del formulario.
      });
  }

  const accionesListado = (
    <Flex w="full" gap="3" align={{ base: "stretch", md: "center" }} wrap="wrap">
      <Flex position="relative" flex="1" minW={{ base: "full", md: "20rem" }}>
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
        <chakra.input
          value={texto}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setTexto(e.target.value);
            setPagina(1);
          }}
          placeholder="Buscar por nombre, código o descripción…"
          pl="9"
          h="10"
          w="full"
          bg="surface"
          borderWidth="1px"
          borderColor="ink.200"
          borderRadius="md"
          fontSize="sm"
          _hover={{ borderColor: "ink.300" }}
          _focusVisible={{
            borderColor: "brand.500",
            boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
          }}
        />
      </Flex>

      <NativeSelect.Root w={{ base: "full", md: "14rem" }}>
        <NativeSelect.Field
          value={estado}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
            setEstado(e.target.value as EstadoPromocion | "");
            setPagina(1);
          }}
        >
          <option value="">Todas las vigentes</option>
          <option value="activa">Activas</option>
          <option value="programada">Programadas</option>
          <option value="vencida">Vencidas</option>
          <option value="inactiva">Inactivas</option>
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Flex>
  );

  const erroresServidor = {
    codigo: errorDeCampo(errorMutation, "codigo"),
    nombre: errorDeCampo(errorMutation, "nombre"),
    descripcion: errorDeCampo(errorMutation, "descripcion"),
    precio: errorDeCampo(errorMutation, "precio"),
    porcentajeIva: errorDeCampo(errorMutation, "porcentajeIva"),
    vigenteDesde: errorDeCampo(errorMutation, "vigenteDesde"),
    vigenteHasta: errorDeCampo(errorMutation, "vigenteHasta"),
    items: errorDeCampo(errorMutation, "items"),
  };
  const detallesServidor = obtenerDetallesError(errorMutation, erroresServidor);

  return (
    <Box>
      <PageHeader
        titulo="Promociones"
        descripcion="Combos con SKU propio que se venden como un solo ítem."
        migas={["Comercial", "Promociones"]}
        acciones={
          puede("promociones.crear") ? (
            <Button colorPalette="brand" onClick={dialogo.abrirCrear}>
              <Plus size={17} /> Nueva promoción
            </Button>
          ) : undefined
        }
      />

      <Grid
        templateColumns={{
          base: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          xl: "repeat(4, minmax(0, 1fr))",
        }}
        gap="3"
        mb="5"
      >
        <TarjetaResumen
          icono={Sparkles}
          etiqueta="Activas"
          valor={resumen.data ? resumen.data.activas : "—"}
          detalle="Se pueden vender hoy"
          color="success"
        />
        <TarjetaResumen
          icono={CalendarClock}
          etiqueta="Programadas"
          valor={resumen.data ? resumen.data.programadas : "—"}
          detalle="Empiezan más adelante"
          color="orange"
        />
        <TarjetaResumen
          icono={CalendarX}
          etiqueta="Vencidas"
          valor={resumen.data ? resumen.data.vencidas : "—"}
          detalle="Fuera de vigencia"
          color="red"
        />
        <TarjetaResumen
          icono={Power}
          etiqueta="Inactivas"
          valor={resumen.data ? resumen.data.inactivas : "—"}
          detalle={`${resumen.data?.total ?? 0} promociones en total`}
          color="gray"
        />
      </Grid>

      <Panel flush>
        <DataTable
          data={consulta.data?.items ?? []}
          columns={columnas}
          cargando={consulta.isLoading || consulta.isFetching}
          claveFila={(fila) => fila.id}
          hayBusqueda={Boolean(busqueda) || Boolean(estado)}
          vacioTitulo="Todavía no hay promociones"
          vacioDetalle="Armá un combo con su propio código y precio para venderlo como un solo ítem."
          onFilaClick={(fila) =>
            puede("promociones.editar") ? dialogo.abrirEditar(fila.id) : undefined
          }
          acciones={accionesListado}
        />

        {consulta.data && (
          <Paginacion
            pagina={pagina}
            totalPaginas={consulta.data.totalPaginas}
            total={consulta.data.total}
            porPagina={PROMOCIONES_POR_PAGINA}
            onCambioPagina={setPagina}
            singular="promoción"
            plural="promociones"
          />
        )}
      </Panel>

      <FormDialog
        abierto={dialogo.abierto}
        onClose={dialogo.cerrar}
        titulo={dialogo.editando ? "Editar promoción" : "Nueva promoción"}
        descripcion={
          dialogo.editando
            ? "Modificá los datos y los componentes del combo."
            : "Registrá un combo con su código, precio y componentes."
        }
        textoConfirmar={dialogo.editando ? "Guardar cambios" : "Registrar"}
        guardando={guardando}
        onConfirmar={() => {
          document
            .querySelector<HTMLFormElement>("#promocion-form")
            ?.requestSubmit();
        }}
        bloquearCierre={guardando}
        ancho="xl"
      >
        {dialogo.editando && detalle.isLoading ? (
          <Flex align="center" justify="center" gap="3" py="10">
            <Text fontSize="sm" color="ink.500">
              Cargando datos de la promoción…
            </Text>
          </Flex>
        ) : dialogo.editando && detalle.isError ? (
          <Text role="alert" color="danger.600" fontSize="sm">
            No se pudo cargar la promoción: {mensajeDeError(detalle.error)}
          </Text>
        ) : (
          <PromocionForm
            key={dialogo.id ?? "nueva"}
            promocion={promocionEditando}
            onGuardar={alGuardar}
            errorGeneral={
              crear.isError || actualizar.isError
                ? mensajeDeError(crear.error ?? actualizar.error)
                : null
            }
            erroresServidor={erroresServidor}
            detallesServidor={detallesServidor}
          />
        )}
      </FormDialog>
    </Box>
  );
}

function obtenerDetallesError(
  error: unknown,
  erroresCampos: Partial<Record<string, string | undefined>>,
): string[] | undefined {
  if (!(error instanceof ApiError) || !error.errors) return undefined;
  const erroresMostrados = new Set(
    Object.values(erroresCampos).filter((valor): valor is string => Boolean(valor)),
  );
  const detalles = Object.values(error.errors)
    .flat()
    .filter((detalle) => !erroresMostrados.has(detalle));
  return detalles.length ? detalles : undefined;
}
