import {
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  DataList,
  EmptyState,
  Flex,
  Grid,
  HStack,
  IconButton,
  Input,
  Menu,
  Portal,
  SegmentGroup,
  Skeleton,
  Stack,
  Text,
  VStack,
  chakra,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  FileDown,
  FileSpreadsheet,
  Hash,
  LayoutGrid,
  Mail,
  MapPin,
  Pencil,
  PawPrint,
  Phone,
  RotateCcw,
  Search,
  Table2,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable } from "@/components/data/DataTable";
import { FormDialog } from "@/components/data/FormDialog";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel } from "@/components/layout/PageHeader";
import {
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import {
  mensajeDeError,
  POR_PAGINA,
  useActualizarCliente,
  useClientes,
  useCrearCliente,
  useDesactivarCliente,
  useDialogo,
  obtenerClientesParaExportar,
  useReactivarCliente,
} from "./clients.service";
import {
  descargarClientesExcel,
  descargarClientesPdf,
} from "./clientes.export";
import { ClienteForm, type ClienteFormValues } from "./ClienteForm";
import type { Cliente } from "@/types/dominio";

/* ───────────────────────────────── Utilidades ───────────────────────────────── */

type Vista = "tabla" | "tarjetas";

interface DocumentoVisible {
  etiqueta: string;
  valor: string;
}

/**
 * Documentos que se muestran del cliente. Una persona puede tener cédula y RUC
 * a la vez, así que se listan todos los cargados.
 *
 * Los clientes dados de alta desde la agenda no tienen documento: guardan un
 * identificador provisional. Mostrarlo como "Cédula TMP…" confundiría a
 * recepción, así que en ese caso no se lista nada y la UI avisa que falta.
 */
function documentosCliente(cliente: Cliente): DocumentoVisible[] {
  if (cliente.tipoDocumento === "temporal") return [];

  const documentos: DocumentoVisible[] = [];
  if (cliente.cedula) documentos.push({ etiqueta: "C.I.", valor: cliente.cedula });
  if (cliente.ruc) documentos.push({ etiqueta: "RUC", valor: cliente.ruc });
  if (cliente.pasaporte)
    documentos.push({ etiqueta: "Pasaporte", valor: cliente.pasaporte });

  // Compatibilidad con registros que sólo traen tipo + documento.
  if (documentos.length === 0 && cliente.documento) {
    const etiqueta =
      cliente.tipoDocumento === "ruc"
        ? "RUC"
        : cliente.tipoDocumento === "pasaporte"
          ? "Pasaporte"
          : "C.I.";
    documentos.push({ etiqueta, valor: cliente.documento });
  }

  return documentos;
}

const iconoSuave = "var(--chakra-colors-ink-400)";

/* ───────────────────────────── Componentes de apoyo ───────────────────────────── */

function EstadoBadge({ activo }: { activo: boolean }) {
  return (
    <Badge
      colorPalette={activo ? "success" : "gray"}
      variant="subtle"
      size="sm"
      flexShrink={0}
    >
      <Box boxSize="1.5" borderRadius="full" bg="currentColor" aria-hidden="true" />
      {activo ? "Activo" : "Inactivo"}
    </Badge>
  );
}

function DocumentosTexto({ cliente }: { cliente: Cliente }) {
  const documentos = documentosCliente(cliente);

  if (documentos.length === 0) {
    return (
      <Badge colorPalette="orange" variant="subtle" size="sm">
        Sin documento
      </Badge>
    );
  }

  return (
    <Stack gap="0.5">
      {documentos.map((documento) => (
        <Text
          key={documento.etiqueta}
          fontSize="sm"
          color="ink.700"
          fontVariantNumeric="tabular-nums"
        >
          <chakra.span color="ink.500" fontSize="xs" me="1.5">
            {documento.etiqueta}
          </chakra.span>
          {documento.valor}
        </Text>
      ))}
    </Stack>
  );
}

/** Acciones visibles por cliente (tabla y tarjetas comparten las mismas). */
function AccionesCliente({
  cliente,
  puedeEditar,
  puedeCambiarEstado,
  onEditar,
  onCambiarEstado,
}: {
  cliente: Cliente;
  puedeEditar: boolean;
  puedeCambiarEstado: boolean;
  onEditar: () => void;
  onCambiarEstado: () => void;
}) {
  if (!puedeEditar && !puedeCambiarEstado) return null;

  return (
    <HStack gap="1" justify="flex-end">
      {puedeEditar && (
        <IconButton
          variant="ghost"
          size="sm"
          color="ink.500"
          _hover={{ bg: "brand.subtle", color: "brand.fg" }}
          aria-label={`Editar ${cliente.nombreCompleto}`}
          title="Editar"
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            onEditar();
          }}
        >
          <Pencil size={17} />
        </IconButton>
      )}

      {puedeCambiarEstado && (
        <IconButton
          variant="ghost"
          size="sm"
          color="ink.500"
          _hover={{
            bg: cliente.activo ? "danger.subtle" : "success.subtle",
            color: cliente.activo ? "danger.fg" : "success.fg",
          }}
          aria-label={
            cliente.activo
              ? `Desactivar ${cliente.nombreCompleto}`
              : `Reactivar ${cliente.nombreCompleto}`
          }
          title={cliente.activo ? "Desactivar" : "Reactivar"}
          onClick={(e: React.MouseEvent) => {
            e.stopPropagation();
            onCambiarEstado();
          }}
        >
          {cliente.activo ? <Trash2 size={17} /> : <RotateCcw size={17} />}
        </IconButton>
      )}
    </HStack>
  );
}

function MascotasBadge({ cantidad }: { cantidad: number }) {
  return (
    <Badge colorPalette={cantidad > 0 ? "brand" : "gray"} variant="subtle" size="sm">
      <PawPrint size={12} />
      {cantidad}
    </Badge>
  );
}

function TarjetaCliente({
  cliente,
  puedeEditar,
  puedeCambiarEstado,
  onEditar,
  onCambiarEstado,
}: {
  cliente: Cliente;
  puedeEditar: boolean;
  puedeCambiarEstado: boolean;
  onEditar: () => void;
  onCambiarEstado: () => void;
}) {
  const documentos = documentosCliente(cliente);
  const ubicacion = [cliente.ciudad, cliente.barrio].filter(Boolean).join(", ");

  return (
    <Card.Root
      variant="outline"
      size="sm"
      bg={cliente.activo ? "surface" : "ink.50"}
      borderColor="ink.200"
      borderRadius="xl"
      transition="border-color 0.15s ease, box-shadow 0.15s ease"
      _hover={{ borderColor: "brand.300", boxShadow: "sm" }}
    >
      <Card.Body gap="4">
        <Flex align="flex-start" justify="space-between" gap="3">
          <Flex align="center" gap="3" minW="0" flex="1">
            <Avatar.Root
              size="md"
              colorPalette={cliente.activo ? "brand" : "gray"}
              flexShrink={0}
            >
              <Avatar.Fallback name={cliente.nombreCompleto} />
            </Avatar.Root>

            <Box minW="0" flex="1">
              <chakra.button
                type="button"
                display="block"
                maxW="full"
                textAlign="left"
                fontWeight="semibold"
                color="ink.900"
                lineHeight="1.4"
                truncate
                onClick={onEditar}
                disabled={!puedeEditar}
                cursor={puedeEditar ? "pointer" : "default"}
                _hover={puedeEditar ? { color: "brand.fg" } : undefined}
              >
                {cliente.nombreCompleto}
              </chakra.button>
              {cliente.razonSocial && (
                <Text fontSize="xs" color="ink.500" truncate>
                  {cliente.razonSocial}
                </Text>
              )}
            </Box>
          </Flex>

          <EstadoBadge activo={cliente.activo} />
        </Flex>

        <DataList.Root orientation="horizontal" size="sm" gap="2.5">
          <DataList.Item>
            <DataList.ItemLabel display="flex" alignItems="center" gap="1.5" minW="7rem">
              <Hash size={14} color={iconoSuave} />
              Documento
            </DataList.ItemLabel>
            <DataList.ItemValue>
              {documentos.length ? (
                <Stack gap="0.5">
                  {documentos.map((documento) => (
                    <chakra.span
                      key={documento.etiqueta}
                      fontVariantNumeric="tabular-nums"
                    >
                      {documento.etiqueta} {documento.valor}
                    </chakra.span>
                  ))}
                </Stack>
              ) : (
                <chakra.span color="orange.600">Sin documento</chakra.span>
              )}
            </DataList.ItemValue>
          </DataList.Item>

          <DataList.Item>
            <DataList.ItemLabel display="flex" alignItems="center" gap="1.5" minW="7rem">
              <Phone size={14} color={iconoSuave} />
              Teléfono
            </DataList.ItemLabel>
            <DataList.ItemValue fontVariantNumeric="tabular-nums">
              {cliente.telefono ?? cliente.whatsapp ?? "—"}
            </DataList.ItemValue>
          </DataList.Item>

          <DataList.Item>
            <DataList.ItemLabel display="flex" alignItems="center" gap="1.5" minW="7rem">
              <Mail size={14} color={iconoSuave} />
              Correo
            </DataList.ItemLabel>
            <DataList.ItemValue minW="0" wordBreak="break-all">
              {cliente.email ?? "—"}
            </DataList.ItemValue>
          </DataList.Item>

          <DataList.Item>
            <DataList.ItemLabel display="flex" alignItems="center" gap="1.5" minW="7rem">
              <MapPin size={14} color={iconoSuave} />
              Ubicación
            </DataList.ItemLabel>
            <DataList.ItemValue>{ubicacion || "—"}</DataList.ItemValue>
          </DataList.Item>
        </DataList.Root>
      </Card.Body>

      <Card.Footer
        justifyContent="space-between"
        alignItems="center"
        borderTopWidth="1px"
        borderColor="ink.100"
        pt="3"
      >
        <HStack gap="2">
          <MascotasBadge cantidad={cliente._count?.pacientes ?? 0} />
          <Text fontSize="xs" color="ink.500">
            {(cliente._count?.pacientes ?? 0) === 1 ? "mascota" : "mascotas"}
          </Text>
        </HStack>

        <AccionesCliente
          cliente={cliente}
          puedeEditar={puedeEditar}
          puedeCambiarEstado={puedeCambiarEstado}
          onEditar={onEditar}
          onCambiarEstado={onCambiarEstado}
        />
      </Card.Footer>
    </Card.Root>
  );
}

function TarjetaEsqueleto() {
  return (
    <Card.Root variant="outline" size="sm" borderColor="ink.200" borderRadius="xl">
      <Card.Body gap="4">
        <Flex align="center" gap="3">
          <Skeleton boxSize="10" borderRadius="full" />
          <Stack gap="2" flex="1">
            <Skeleton h="4" w="60%" />
            <Skeleton h="3" w="35%" />
          </Stack>
        </Flex>
        <Stack gap="2.5">
          <Skeleton h="3.5" />
          <Skeleton h="3.5" w="80%" />
          <Skeleton h="3.5" w="65%" />
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}

function SinClientes({
  hayBusqueda,
  onCrear,
}: {
  hayBusqueda: boolean;
  onCrear?: () => void;
}) {
  return (
    <EmptyState.Root py="16">
      <EmptyState.Content>
        <EmptyState.Indicator>
          <Users />
        </EmptyState.Indicator>
        <VStack textAlign="center">
          <EmptyState.Title>
            {hayBusqueda ? "Sin resultados" : "Todavía no hay clientes"}
          </EmptyState.Title>
          <EmptyState.Description>
            {hayBusqueda
              ? "Probá con otro nombre, documento o teléfono."
              : "Registrá al primer dueño de mascota para empezar a agendar consultas."}
          </EmptyState.Description>
        </VStack>
        {!hayBusqueda && onCrear && (
          <Button colorPalette="brand" size="sm" onClick={onCrear}>
            <UserPlus size={16} />
            Nuevo cliente
          </Button>
        )}
      </EmptyState.Content>
    </EmptyState.Root>
  );
}

/* ─────────────────────────────────── Página ─────────────────────────────────── */

export function ClientesPage() {
  const { puede } = useAuth();

  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState<"excel" | "pdf" | null>(null);
  const [clienteCambioEstado, setClienteCambioEstado] =
    useState<Cliente | null>(null);
  const [vista, setVista] = useState<Vista>("tabla");
  const { texto, setTexto, busqueda } = useBusquedaDiferida();

  const dialogo = useDialogo();

  const consulta = useClientes({ busqueda, pagina, incluirInactivos: true });
  const crear = useCrearCliente();
  const actualizar = useActualizarCliente();
  const desactivar = useDesactivarCliente();
  const reactivar = useReactivarCliente();

  const puedeCrear = puede("clientes.crear");
  const puedeEditar = puede("clientes.editar");
  const puedeCambiarEstado = puede("clientes.eliminar");
  const cambiandoEstado = desactivar.isPending || reactivar.isPending;

  const clienteEditando = useMemo<Cliente | null>(() => {
    if (!dialogo.editando) return null;
    return consulta.data?.items.find((item) => item.id === dialogo.id) ?? null;
  }, [dialogo.editando, dialogo.id, consulta.data]);

  function alGuardar(valores: ClienteFormValues) {
    const datos = {
      ...valores,
      // Los tres documentos van limpios. El backend también los normaliza,
      // pero mandarlos ya limpios evita que dos RUC que sólo difieren en los
      // guiones se traten como distintos en el mensaje de duplicado.
      cedula: valores.cedula.trim() || undefined,
      ruc: valores.ruc.trim() || undefined,
      pasaporte: valores.pasaporte.trim() || undefined,
      email: valores.email.trim() || undefined,
      telefono: valores.telefono || undefined,
      whatsapp: valores.whatsapp || undefined,
      direccion: valores.direccion || undefined,
      departamento: valores.departamento || undefined,
      ciudad: valores.ciudad || undefined,
      barrio: valores.barrio || undefined,
      notas: valores.notas || undefined,
      nombres: valores.nombres || undefined,
      apellidos: valores.apellidos || undefined,
      razonSocial: valores.razonSocial || undefined,
    };

    const esEdicion = dialogo.editando && dialogo.id !== null;

    const mutacion = esEdicion
      ? actualizar.mutateAsync({ id: dialogo.id as number, datos })
      : crear.mutateAsync(datos);

    mutacion
      .then((cliente) => {
        toaster.success({
          title: esEdicion ? "Cliente actualizado" : "Cliente registrado",
          description: cliente.nombreCompleto,
        });

        dialogo.cerrar();
        if (!esEdicion) setPagina(1);
      })
      .catch((error) => {
        // El error se muestra adentro del diálogo; acá sólo se evita que
        // quede flotando como un toast que tapa el formulario.
        console.error(mensajeDeError(error));
      });
  }

  async function confirmarCambioEstado() {
    if (!clienteCambioEstado) return;

    try {
      const respuesta = clienteCambioEstado.activo
        ? await desactivar.mutateAsync(clienteCambioEstado.id)
        : await reactivar.mutateAsync(clienteCambioEstado.id);

      toaster.success({
        title: clienteCambioEstado.activo
          ? "Cliente desactivado"
          : "Cliente reactivado",
        description: respuesta.mensaje,
      });
      setClienteCambioEstado(null);
    } catch (error) {
      toaster.error({
        title: "No se pudo cambiar el estado",
        description: mensajeDeError(error),
      });
    }
  }

  async function exportarClientes(formato: "excel" | "pdf") {
    setExportando(formato);

    try {
      const clientes = await obtenerClientesParaExportar(busqueda);

      if (formato === "excel") {
        descargarClientesExcel(clientes);
      } else {
        descargarClientesPdf(clientes, busqueda);
      }

      toaster.success({
        title: `Archivo ${formato === "excel" ? "Excel" : "PDF"} descargado`,
        description: `Se exportaron ${clientes.length} clientes.`,
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo exportar la lista",
        description: mensajeDeError(error),
      });
    } finally {
      setExportando(null);
    }
  }

  const columnas = useMemo<ColumnDef<Cliente, unknown>[]>(
    () => [
      {
        accessorKey: "nombreCompleto",
        header: "Cliente",
        cell: ({ row }) => {
          const cliente = row.original;

          return (
            <Flex align="center" gap="3" minW="0">
              <Avatar.Root
                size="sm"
                colorPalette={cliente.activo ? "brand" : "gray"}
                flexShrink={0}
              >
                <Avatar.Fallback name={cliente.nombreCompleto} />
              </Avatar.Root>
              <Box minW="0">
                <chakra.span
                  fontWeight="semibold"
                  color="ink.900"
                  display="block"
                >
                  {cliente.nombreCompleto}
                </chakra.span>
                {cliente.razonSocial && (
                  <chakra.span display="block" fontSize="xs" color="ink.500">
                    {cliente.razonSocial}
                  </chakra.span>
                )}
              </Box>
            </Flex>
          );
        },
      },
      {
        id: "documentos",
        header: "Documentos",
        cell: ({ row }) => <DocumentosTexto cliente={row.original} />,
      },
      {
        accessorKey: "telefono",
        header: "Contacto",
        cell: ({ row }) => {
          const cliente = row.original;
          const telefono = cliente.telefono ?? cliente.whatsapp;

          return (
            <Stack gap="0.5">
              <Flex align="center" gap="1.5" color="ink.700">
                <Phone size={13} color={iconoSuave} />
                <chakra.span fontVariantNumeric="tabular-nums" fontSize="sm">
                  {telefono ?? "—"}
                </chakra.span>
              </Flex>
              {cliente.email && (
                <Flex align="center" gap="1.5" color="ink.500">
                  <Mail size={13} color={iconoSuave} />
                  <chakra.span fontSize="xs">{cliente.email}</chakra.span>
                </Flex>
              )}
            </Stack>
          );
        },
      },
      {
        accessorKey: "ciudad",
        header: "Ciudad",
        cell: ({ row }) => (
          <Box>
            <chakra.span fontSize="sm">
              {row.original.ciudad ?? "—"}
            </chakra.span>
            {row.original.barrio && (
              <chakra.span display="block" fontSize="xs" color="ink.500">
                {row.original.barrio}
              </chakra.span>
            )}
          </Box>
        ),
      },
      {
        id: "mascotas",
        header: "Mascotas",
        align: "center",
        cell: ({ row }) => (
          <MascotasBadge cantidad={row.original._count?.pacientes ?? 0} />
        ),
      },
      {
        id: "estado",
        header: "Estado",
        cell: ({ row }) => <EstadoBadge activo={row.original.activo} />,
      },
      {
        id: "acciones",
        header: "Acciones",
        meta: { align: "right" },
        enableSorting: false,
        cell: ({ row }) => (
          <Flex justify="flex-end">
            <AccionesCliente
              cliente={row.original}
              puedeEditar={puedeEditar}
              puedeCambiarEstado={puedeCambiarEstado}
              onEditar={() => dialogo.abrirEditar(row.original.id)}
              onCambiarEstado={() => setClienteCambioEstado(row.original)}
            />
          </Flex>
        ),
      },
    ],
    // dialogo.abrirEditar cambia en cada render; incluirlo recrearía las
    // columnas y perdería el foco del buscador en cada tecla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puedeEditar, puedeCambiarEstado],
  );

  const hayBusqueda = busqueda.trim().length > 0;
  const cargando = consulta.isLoading || consulta.isFetching;
  const items = consulta.data?.items ?? [];

  const accionesListado = (
    <Flex
      w="full"
      gap="3"
      align={{ base: "stretch", lg: "center" }}
      wrap="wrap"
    >
      <Box position="relative" flex="1" minW={{ base: "full", lg: "24rem" }}>
        <Box
          position="absolute"
          left="3"
          top="50%"
          transform="translateY(-50%)"
          color="ink.400"
          pointerEvents="none"
          zIndex="1"
          aria-hidden="true"
        >
          <Search size={16} />
        </Box>
        <Input
          value={texto}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setTexto(e.target.value);
            setPagina(1);
          }}
          placeholder="Buscar por nombre, documento, teléfono…"
          aria-label="Buscar clientes"
          ps="9"
          pe="9"
          bg="surface"
        />
        {texto && (
          <IconButton
            variant="ghost"
            size="xs"
            position="absolute"
            right="2"
            top="50%"
            transform="translateY(-50%)"
            color="ink.500"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setTexto("");
              setPagina(1);
            }}
          >
            <X size={14} />
          </IconButton>
        )}
      </Box>

      <Flex
        gap="3"
        ml={{ base: "0", lg: "auto" }}
        w={{ base: "full", lg: "auto" }}
        align="center"
        justify={{ base: "space-between", lg: "flex-end" }}
      >
        <Menu.Root positioning={{ placement: "bottom-end" }}>
          <Menu.Trigger asChild>
            <Button
              variant="outline"
              size="sm"
              disabled={exportando !== null || consulta.data?.total === 0}
              loading={exportando !== null}
              loadingText="Preparando…"
            >
              <Download size={16} />
              Exportar
              <ChevronDown size={14} />
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content minW="12rem">
                <Menu.Item value="excel" onClick={() => void exportarClientes("excel")}>
                  <FileSpreadsheet size={15} />
                  <Box flex="1">Excel (.xlsx)</Box>
                </Menu.Item>
                <Menu.Item value="pdf" onClick={() => void exportarClientes("pdf")}>
                  <FileDown size={15} />
                  <Box flex="1">PDF</Box>
                </Menu.Item>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>

        <SegmentGroup.Root
          size="sm"
          value={vista}
          onValueChange={(detalle) => setVista((detalle.value as Vista) ?? "tabla")}
        >
          <SegmentGroup.Indicator />
          <SegmentGroup.Items
            items={[
              {
                value: "tabla",
                label: (
                  <HStack gap="1.5">
                    <Table2 size={15} />
                    Tabla
                  </HStack>
                ),
              },
              {
                value: "tarjetas",
                label: (
                  <HStack gap="1.5">
                    <LayoutGrid size={15} />
                    Tarjetas
                  </HStack>
                ),
              },
            ]}
          />
        </SegmentGroup.Root>
      </Flex>
    </Flex>
  );

  return (
    <Box>
      <PageHeader
        titulo="Clientes"
        descripcion="Dueños de las mascotas que atiende tu veterinaria."
        acciones={
          puedeCrear ? (
            <Button colorPalette="brand" onClick={dialogo.abrirCrear}>
              <UserPlus size={17} />
              Nuevo cliente
            </Button>
          ) : null
        }
      />

      <Panel flush>
        {vista === "tabla" ? (
          <DataTable
            data={items}
            columns={columnas}
            cargando={cargando}
            claveFila={(fila) => fila.id}
            hayBusqueda={hayBusqueda}
            vacioTitulo="Todavía no hay clientes"
            vacioDetalle="Registrá al primer dueño de mascota para empezar a agendar consultas."
            onFilaClick={(fila) =>
              puedeEditar ? dialogo.abrirEditar(fila.id) : undefined
            }
            acciones={accionesListado}
          />
        ) : (
          <>
            <Flex
              align={{ base: "stretch", md: "center" }}
              gap="3"
              wrap="wrap"
              p="4"
              borderBottomWidth="1px"
              borderColor="ink.200"
            >
              {accionesListado}
            </Flex>

            {cargando ? (
              <Grid
                templateColumns={{
                  base: "minmax(0, 1fr)",
                  md: "repeat(2, minmax(0, 1fr))",
                  xl: "repeat(3, minmax(0, 1fr))",
                }}
                gap="4"
                p="4"
                role="status"
                aria-label="Cargando clientes"
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <TarjetaEsqueleto key={i} />
                ))}
              </Grid>
            ) : items.length === 0 ? (
              <SinClientes
                hayBusqueda={hayBusqueda}
                onCrear={puedeCrear ? dialogo.abrirCrear : undefined}
              />
            ) : (
              <Grid
                templateColumns={{
                  base: "minmax(0, 1fr)",
                  md: "repeat(2, minmax(0, 1fr))",
                  xl: "repeat(3, minmax(0, 1fr))",
                }}
                gap="4"
                p="4"
              >
                {items.map((cliente) => (
                  <TarjetaCliente
                    key={cliente.id}
                    cliente={cliente}
                    puedeEditar={puedeEditar}
                    puedeCambiarEstado={puedeCambiarEstado}
                    onEditar={() => dialogo.abrirEditar(cliente.id)}
                    onCambiarEstado={() => setClienteCambioEstado(cliente)}
                  />
                ))}
              </Grid>
            )}
          </>
        )}

        {consulta.data && (
          <Paginacion
            pagina={pagina}
            totalPaginas={consulta.data.totalPaginas}
            total={consulta.data.total}
            porPagina={POR_PAGINA}
            onCambioPagina={setPagina}
            singular="cliente"
            plural="clientes"
          />
        )}
      </Panel>

      <FormDialog
        abierto={dialogo.abierto}
        onClose={dialogo.cerrar}
        titulo={dialogo.editando ? "Editar cliente" : "Nuevo cliente"}
        descripcion={
          dialogo.editando
            ? "Modificá los datos. El historial no se altera."
            : "Registrá un dueño de mascota. Sólo se pide lo esencial."
        }
        textoConfirmar={dialogo.editando ? "Guardar cambios" : "Registrar"}
        guardando={crear.isPending || actualizar.isPending}
        onConfirmar={() => {
          // Se dispara el submit del formulario en vez de llamar a la mutación
          // directo: así la validación del cliente corre siempre, incluso si
          // el usuario aprieta el botón del diálogo en vez del del formulario.
          document
            .querySelector<HTMLFormElement>("#cliente-form")
            ?.requestSubmit();
        }}
        bloquearCierre={crear.isPending || actualizar.isPending}
        ancho="xl"
      >
        <ClienteForm
          cliente={clienteEditando}
          onGuardar={alGuardar}
          errorGeneral={
            crear.isError || actualizar.isError
              ? mensajeDeError(crear.error ?? actualizar.error)
              : null
          }
        />
      </FormDialog>

      <DialogRoot
        open={clienteCambioEstado !== null}
        onOpenChange={({ open }) => {
          if (!open && !cambiandoEstado) setClienteCambioEstado(null);
        }}
        closeOnEscape={!cambiandoEstado}
        closeOnInteractOutside={!cambiandoEstado}
        size="sm"
      >
        <DialogContent>
          <DialogHeader>
            <Flex align="center" gap="3">
              <Flex
                align="center"
                justify="center"
                boxSize="11"
                borderRadius="full"
                flexShrink={0}
                bg={clienteCambioEstado?.activo ? "danger.subtle" : "success.subtle"}
                color={clienteCambioEstado?.activo ? "danger.fg" : "success.fg"}
              >
                {clienteCambioEstado?.activo ? (
                  <AlertTriangle size={22} />
                ) : (
                  <CheckCircle2 size={22} />
                )}
              </Flex>
              <Box>
                <DialogTitle fontSize="lg" fontWeight="bold" color="ink.900">
                  {clienteCambioEstado?.activo
                    ? "Desactivar cliente"
                    : "Reactivar cliente"}
                </DialogTitle>
                <chakra.p fontSize="sm" color="ink.600" mt="1">
                  {clienteCambioEstado?.nombreCompleto}
                </chakra.p>
              </Box>
            </Flex>
          </DialogHeader>

          <DialogBody>
            <DialogDescription color="ink.700" fontSize="sm" lineHeight="1.6">
              {clienteCambioEstado?.activo
                ? "El cliente dejará de aparecer en los listados habituales. Su historial clínico y sus ventas se conservarán, y podrás reactivarlo cuando quieras."
                : "El cliente volverá a aparecer en los listados habituales y podrá seleccionarse en las operaciones del sistema."}
            </DialogDescription>
          </DialogBody>

          <DialogFooter gap="2">
            <Button
              variant="ghost"
              disabled={cambiandoEstado}
              onClick={() => setClienteCambioEstado(null)}
            >
              Cancelar
            </Button>
            <Button
              colorPalette={clienteCambioEstado?.activo ? "red" : "success"}
              loading={cambiandoEstado}
              loadingText={
                clienteCambioEstado?.activo ? "Desactivando…" : "Reactivando…"
              }
              onClick={() => void confirmarCambioEstado()}
            >
              {clienteCambioEstado?.activo ? "Sí, desactivar" : "Sí, reactivar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Box>
  );
}