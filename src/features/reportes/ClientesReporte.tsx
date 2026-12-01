import {
  Box,
  Field,
  Grid,
  Input,
  NativeSelect,
  Skeleton,
  Table,
  Text,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  CircleDollarSign,
  Receipt,
  Search,
  UserPlus,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

import { GraficoBarras } from "@/components/charts/GraficoBarras";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { DataTable } from "@/components/data/DataTable";
import { useBusquedaDiferida } from "@/components/data/Paginacion";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { mensajeDeError } from "@/features/clients/clients.service";
import {
  formatFecha,
  formatMoneda,
  formatPorcentaje,
} from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import {
  descargarExcel,
  descargarPdf,
  montoPdf,
  sufijoFecha,
} from "./reportes.export";
import {
  useRankingClientes,
  type ClienteRanking,
  type FiltrosReporte,
  type OrdenRankingClientes,
} from "./reportes.service";

const ORDENES: { valor: OrdenRankingClientes; etiqueta: string }[] = [
  { valor: "facturacion", etiqueta: "Mayor facturación" },
  { valor: "compras", etiqueta: "Más compras" },
  { valor: "ticket", etiqueta: "Mejor ticket promedio" },
  { valor: "reciente", etiqueta: "Compra más reciente" },
];

const LIMITES = [10, 20, 50, 100];

export function ClientesReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const { texto, setTexto, busqueda } = useBusquedaDiferida();
  const [orden, setOrden] = useState<OrdenRankingClientes>("facturacion");
  const [limite, setLimite] = useState(20);

  const consulta = useRankingClientes({
    ...filtros,
    orden,
    limite,
    busqueda,
  });
  const datos = consulta.data;

  const columnas = useMemo<ColumnDef<ClienteRanking, unknown>[]>(
    () => [
      {
        id: "posicion",
        header: "#",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.500" fontVariantNumeric="tabular-nums">
            {row.index + 1}
          </Text>
        ),
      },
      {
        accessorKey: "nombre",
        header: "Cliente",
        cell: ({ row }) => (
          <Box minW="0">
            <Text fontSize="sm" fontWeight="semibold" color="ink.900">
              {row.original.nombre}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {row.original.documento ?? "Sin documento"}
              {row.original.telefono ? ` · ${row.original.telefono}` : ""}
            </Text>
          </Box>
        ),
      },
      {
        accessorKey: "comprobantes",
        header: "Compras",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {row.original.comprobantes}
          </Text>
        ),
      },
      {
        accessorKey: "total",
        header: "Facturado",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text
            textAlign="right"
            fontWeight="semibold"
            fontVariantNumeric="tabular-nums"
          >
            {formatMoneda(row.original.total)}
          </Text>
        ),
      },
      {
        accessorKey: "ticketPromedio",
        header: "Ticket",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {formatMoneda(row.original.ticketPromedio)}
          </Text>
        ),
      },
      {
        accessorKey: "ultimaCompra",
        header: "Última compra",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {row.original.ultimaCompra
              ? formatFecha(row.original.ultimaCompra)
              : "—"}
          </Text>
        ),
      },
      {
        accessorKey: "diasSinComprar",
        header: "Días sin comprar",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text
            textAlign="right"
            fontVariantNumeric="tabular-nums"
            color={
              (row.original.diasSinComprar ?? 0) >= 60 ? "warning.fg" : "ink.700"
            }
          >
            {row.original.diasSinComprar ?? "—"}
          </Text>
        ),
      },
      {
        accessorKey: "saldo",
        header: "Saldo",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text
            textAlign="right"
            fontVariantNumeric="tabular-nums"
            color={row.original.saldo > 0 ? "danger.fg" : "ink.500"}
          >
            {formatMoneda(row.original.saldo)}
          </Text>
        ),
      },
    ],
    [],
  );

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-clientes-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Clientes con compras", String(datos.resumen.clientesConCompras)],
          ["Facturación", formatMoneda(datos.resumen.facturacion)],
          ["Comprobantes", String(datos.resumen.comprobantes)],
          ["Ticket promedio", formatMoneda(datos.resumen.ticketPromedio)],
          ["Clientes nuevos", String(datos.resumen.clientesNuevos)],
          ["Clientes sin compras", String(datos.resumen.clientesSinCompras)],
          ["Saldo pendiente", formatMoneda(datos.resumen.saldoPendiente)],
        ],
      },
      {
        nombre: "Ranking",
        encabezados: [
          "#",
          "Cliente",
          "Documento",
          "Teléfono",
          "Pacientes",
          "Compras",
          "Facturado",
          "Ticket promedio",
          "Última compra",
          "Días sin comprar",
          "Saldo",
        ],
        filas: datos.ranking.map((cliente, indice) => [
          String(indice + 1),
          cliente.nombre,
          cliente.documento ?? "",
          cliente.telefono ?? "",
          String(cliente.pacientes),
          String(cliente.comprobantes),
          formatMoneda(cliente.total),
          formatMoneda(cliente.ticketPromedio),
          cliente.ultimaCompra ? formatFecha(cliente.ultimaCompra) : "",
          cliente.diasSinComprar === null ? "" : String(cliente.diasSinComprar),
          formatMoneda(cliente.saldo),
        ]),
      },
      {
        nombre: "Nuevos",
        encabezados: ["Cliente", "Documento", "Teléfono", "Email"],
        filas: datos.nuevos.map((cliente) => [
          cliente.nombre,
          cliente.documento ?? "",
          cliente.telefono ?? "",
          cliente.email ?? "",
        ]),
      },
      {
        nombre: "Inactivos",
        encabezados: ["Cliente", "Documento", "Teléfono", "Última compra", "Días"],
        filas: datos.inactivos.map((cliente) => [
          cliente.nombre,
          cliente.documento ?? "",
          cliente.telefono ?? "",
          cliente.ultimaCompra ? formatFecha(cliente.ultimaCompra) : "",
          String(cliente.diasSinComprar),
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `reporte-clientes-${sufijoFecha()}`,
      titulo: "Ranking de clientes",
      subtitulo: etiquetaPeriodo,
      encabezados: ["#", "Cliente", "Compras", "Facturado", "Ticket", "Saldo"],
      filas: datos.ranking.map((cliente, indice) => [
        String(indice + 1),
        cliente.nombre,
        String(cliente.comprobantes),
        montoPdf(cliente.total),
        montoPdf(cliente.ticketPromedio),
        montoPdf(cliente.saldo),
      ]),
      orientacion: "landscape",
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el ranking de clientes">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  const resumen = datos?.resumen;

  return (
    <Box>
      <TituloSeccion
        titulo="Ranking de clientes"
        descripcion={etiquetaPeriodo}
        acciones={
          puedeExportar ? (
            <BotonesExportar
              onExcel={exportarExcel}
              onPdf={exportarPdf}
              deshabilitado={!datos}
            />
          ) : undefined
        }
      />

      <Grid
        templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(5, 1fr)" }}
        gap="4"
      >
        <TarjetaKpi
          icono={CircleDollarSign}
          etiqueta="Facturación"
          valor={formatMoneda(resumen?.facturacion ?? 0)}
          detalle={`${resumen?.comprobantes ?? 0} comprobantes`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={UsersRound}
          etiqueta="Clientes con compras"
          valor={String(resumen?.clientesConCompras ?? 0)}
          detalle={`${resumen?.clientesSinCompras ?? 0} sin compras`}
          cargando={consulta.isLoading}
          color="blue"
        />
        <TarjetaKpi
          icono={Receipt}
          etiqueta="Ticket promedio"
          valor={formatMoneda(resumen?.ticketPromedio ?? 0)}
          detalle="Por comprobante"
          cargando={consulta.isLoading}
        />
        <TarjetaKpi
          icono={UserPlus}
          etiqueta="Clientes nuevos"
          valor={String(resumen?.clientesNuevos ?? 0)}
          detalle="Altas en el período"
          cargando={consulta.isLoading}
          color="purple"
        />
        <TarjetaKpi
          icono={Wallet}
          etiqueta="Saldo pendiente"
          valor={formatMoneda(resumen?.saldoPendiente ?? 0)}
          detalle="Deuda histórica de los clientes del ranking"
          cargando={consulta.isLoading}
          color="orange"
        />
      </Grid>

      <Grid
        templateColumns={{ base: "1fr", xl: "minmax(0, 2fr) minmax(0, 1fr)" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader
            titulo="Top clientes por facturación"
            descripcion="Los diez primeros del ranking"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoBarras
                orientacion="horizontal"
                datos={(datos?.ranking ?? []).slice(0, 10).map((cliente) => ({
                  etiqueta: cliente.nombre,
                  valor: cliente.total,
                }))}
                formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
                color="#0D9E87"
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Clientes inactivos"
            descripcion="Sin compras hace 60 días o más"
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (datos?.inactivos.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                No hay clientes inactivos para recuperar.
              </Text>
            ) : (
              <Table.ScrollArea maxH="18rem">
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Cliente</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Días
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.inactivos.map((cliente) => (
                      <Table.Row key={cliente.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900">
                            {cliente.nombre}
                          </Text>
                          <Text fontSize="xs" color="ink.500">
                            {cliente.ultimaCompra
                              ? `Última: ${formatFecha(cliente.ultimaCompra)}`
                              : "Sin compras registradas"}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          color="warning.fg"
                          fontWeight="semibold"
                        >
                          {cliente.diasSinComprar}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}
          </Box>
        </Panel>
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Ranking completo"
          descripcion={`${datos?.ranking.length ?? 0} clientes ordenados por ${
            ORDENES.find((item) => item.valor === orden)?.etiqueta.toLowerCase() ??
            "facturación"
          }`}
          acciones={
            <Box
              display="flex"
              gap="2"
              flexWrap="wrap"
              w={{ base: "full", md: "auto" }}
            >
              <Field.Root w={{ base: "full", md: "13rem" }}>
                <Box position="relative" w="full">
                  <Box
                    position="absolute"
                    left="3"
                    top="50%"
                    transform="translateY(-50%)"
                    color="ink.400"
                    pointerEvents="none"
                    zIndex="1"
                  >
                    <Search size={15} />
                  </Box>
                  <Input
                    size="sm"
                    value={texto}
                    onChange={(evento) => setTexto(evento.target.value)}
                    ps="9"
                    placeholder="Buscar cliente…"
                  />
                </Box>
              </Field.Root>
              <NativeSelect.Root size="sm" w={{ base: "full", md: "11rem" }}>
                <NativeSelect.Field
                  value={orden}
                  onChange={(evento) =>
                    setOrden(evento.target.value as OrdenRankingClientes)
                  }
                >
                  {ORDENES.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.etiqueta}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              <NativeSelect.Root size="sm" w={{ base: "full", md: "7rem" }}>
                <NativeSelect.Field
                  value={String(limite)}
                  onChange={(evento) => setLimite(Number(evento.target.value))}
                >
                  {LIMITES.map((valor) => (
                    <option key={valor} value={valor}>
                      {valor} filas
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Box>
          }
        />
        <DataTable
          data={datos?.ranking ?? []}
          columns={columnas}
          cargando={consulta.isLoading}
          claveFila={(cliente) => cliente.id}
          hayBusqueda={Boolean(busqueda)}
          vacioTitulo="Sin clientes con compras en el período"
          vacioDetalle="Probá con otro rango de fechas o limpiá la búsqueda."
          compacta
        />
      </Panel>

      <Grid templateColumns={{ base: "1fr", xl: "1fr 1fr" }} gap="4" mt="4">
        <Panel>
          <PanelHeader
            titulo="Clientes nuevos"
            descripcion="Altas dentro del período"
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="36" borderRadius="md" />
            ) : (datos?.nuevos.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                No se registraron clientes nuevos.
              </Text>
            ) : (
              <Table.ScrollArea maxH="16rem">
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Cliente</Table.ColumnHeader>
                      <Table.ColumnHeader>Contacto</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.nuevos.map((cliente) => (
                      <Table.Row key={cliente.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900">
                            {cliente.nombre}
                          </Text>
                          <Text fontSize="xs" color="ink.500">
                            {cliente.documento ?? "Sin documento"}
                          </Text>
                        </Table.Cell>
                        <Table.Cell>
                          <Text fontSize="xs" color="ink.600">
                            {cliente.telefono ?? cliente.email ?? "—"}
                          </Text>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Composición del período"
            descripcion="Facturación por cliente del ranking"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="36" borderRadius="md" />
            ) : (
              <Box>
                <Text fontSize="sm" color="ink.600" mb="2">
                  El ranking concentra{" "}
                  <Text as="span" fontWeight="semibold" color="ink.900">
                    {formatMoneda(datos?.resumen.facturacion ?? 0)}
                  </Text>{" "}
                  en {datos?.ranking.length ?? 0} clientes.
                </Text>
                <Text fontSize="sm" color="ink.600">
                  Ticket promedio del ranking:{" "}
                  <Text as="span" fontWeight="semibold" color="ink.900">
                    {formatMoneda(datos?.resumen.ticketPromedio ?? 0)}
                  </Text>
                  . Saldo pendiente:{" "}
                  <Text as="span" fontWeight="semibold" color="danger.fg">
                    {formatMoneda(datos?.resumen.saldoPendiente ?? 0)}
                  </Text>
                  .
                </Text>
                <Text fontSize="xs" color="ink.500" mt="3">
                  {formatPorcentaje(
                    datos && datos.resumen.clientesConCompras > 0
                      ? (datos.resumen.clientesNuevos /
                          datos.resumen.clientesConCompras) *
                          100
                      : 0,
                  )}{" "}
                  de los clientes con compras son nuevos.
                </Text>
              </Box>
            )}
          </Box>
        </Panel>
      </Grid>
    </Box>
  );
}
