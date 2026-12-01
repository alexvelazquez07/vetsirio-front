import {
  Badge,
  Box,
  Button,
  Field,
  Grid,
  Input,
  NativeSelect,
  Skeleton,
  Table,
  Tabs,
  Text,
} from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  Boxes,
  CircleDollarSign,
  PackageSearch,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import { GraficoBarras } from "@/components/charts/GraficoBarras";
import { GraficoDonut } from "@/components/charts/GraficoDonut";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { DataTable } from "@/components/data/DataTable";
import { useBusquedaDiferida } from "@/components/data/Paginacion";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { mensajeDeError } from "@/features/clients/clients.service";
import { useCategoriasProducto } from "@/features/products/products.service";
import {
  formatCantidad,
  formatFechaCalendario,
  formatMoneda,
} from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import {
  descargarExcel,
  descargarPdf,
  montoPdf,
  sufijoFecha,
} from "./reportes.export";
import {
  useReporteInventario,
  type EstadoStockReporte,
  type FiltrosReporte,
  type ProductoInventario,
} from "./reportes.service";

const ESTADOS: Record<
  EstadoStockReporte,
  { etiqueta: string; paleta: "red" | "orange" | "success" }
> = {
  agotado: { etiqueta: "Agotado", paleta: "red" },
  bajo: { etiqueta: "Stock bajo", paleta: "orange" },
  ok: { etiqueta: "Disponible", paleta: "success" },
};

type SubPestana = "existencias" | "descuadres" | "criticos" | "vencimientos";

export function InventarioReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const { texto, setTexto, busqueda } = useBusquedaDiferida();
  const [categoriaId, setCategoriaId] = useState<number | undefined>(undefined);
  const [soloCriticos, setSoloCriticos] = useState(false);
  const [subPestana, setSubPestana] = useState<SubPestana>("existencias");

  const categorias = useCategoriasProducto();
  const consulta = useReporteInventario({
    ...filtros,
    categoriaId,
    busqueda,
    soloCriticos,
  });
  const datos = consulta.data;
  const resumen = datos?.resumen;

  const hayFiltros = Boolean(busqueda || categoriaId || soloCriticos);

  const columnas = useMemo<ColumnDef<ProductoInventario, unknown>[]>(
    () => [
      {
        accessorKey: "nombre",
        header: "Producto",
        cell: ({ row }) => (
          <Box minW="0">
            <Text fontSize="sm" fontWeight="semibold" color="ink.900" truncate maxW="16rem">
              {row.original.nombre}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {row.original.codigo}
              {row.original.categoria ? ` · ${row.original.categoria}` : ""}
            </Text>
          </Box>
        ),
      },
      {
        accessorKey: "ubicacion",
        header: "Ubicación",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.700">
            {row.original.ubicacion ?? "—"}
          </Text>
        ),
      },
      {
        accessorKey: "stockSistema",
        header: "Sistema",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {formatCantidad(row.original.stockSistema)}{" "}
            <Text as="span" fontSize="xs" color="ink.500">
              {row.original.unidadMedida}
            </Text>
          </Text>
        ),
      },
      {
        accessorKey: "stockLotes",
        header: "Lotes",
        meta: { align: "right" },
        cell: ({ row }) =>
          row.original.controlaLotes ? (
            <Text textAlign="right" fontVariantNumeric="tabular-nums">
              {formatCantidad(row.original.stockLotes)}
            </Text>
          ) : (
            <Text textAlign="right" color="ink.400">
              —
            </Text>
          ),
      },
      {
        accessorKey: "diferencia",
        header: "Diferencia",
        meta: { align: "right" },
        cell: ({ row }) => {
          if (!row.original.controlaLotes) {
            return (
              <Text textAlign="right" color="ink.400">
                —
              </Text>
            );
          }

          const hayDiferencia = Math.abs(row.original.diferencia) > 0.0001;

          return (
            <Text
              textAlign="right"
              fontVariantNumeric="tabular-nums"
              color={hayDiferencia ? "danger.fg" : "ink.500"}
              fontWeight={hayDiferencia ? "semibold" : "normal"}
            >
              {formatCantidad(row.original.diferencia, 4)}
            </Text>
          );
        },
      },
      {
        accessorKey: "costo",
        header: "Costo",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {formatMoneda(row.original.costo)}
          </Text>
        ),
      },
      {
        accessorKey: "valorCosto",
        header: "Valor costo",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {formatMoneda(row.original.valorCosto)}
          </Text>
        ),
      },
      {
        accessorKey: "valorVenta",
        header: "Valor venta",
        meta: { align: "right" },
        cell: ({ row }) => (
          <Text textAlign="right" fontVariantNumeric="tabular-nums">
            {formatMoneda(row.original.valorVenta)}
          </Text>
        ),
      },
      {
        accessorKey: "estado",
        header: "Estado",
        cell: ({ row }) => {
          const estado = ESTADOS[row.original.estado];
          return (
            <Badge colorPalette={estado.paleta} variant="subtle">
              {estado.etiqueta}
            </Badge>
          );
        },
      },
    ],
    [],
  );

  function filasProducto(producto: ProductoInventario): string[] {
    return [
      producto.codigo,
      producto.nombre,
      producto.categoria ?? "",
      producto.ubicacion ?? "",
      producto.unidadMedida,
      formatCantidad(producto.stockSistema, 4),
      producto.controlaLotes ? formatCantidad(producto.stockLotes, 4) : "No controla lote",
      producto.controlaLotes ? formatCantidad(producto.diferencia, 4) : "",
      formatMoneda(producto.costo),
      formatMoneda(producto.valorCosto),
      formatMoneda(producto.precio),
      formatMoneda(producto.valorVenta),
      ESTADOS[producto.estado].etiqueta,
    ];
  }

  const ENCABEZADOS_PRODUCTOS = [
    "SKU",
    "Producto",
    "Categoría",
    "Ubicación",
    "Unidad",
    "Stock sistema",
    "Stock lotes",
    "Diferencia",
    "Costo",
    "Valor costo",
    "Precio",
    "Valor venta",
    "Estado",
  ];

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-inventario-${sufijoFecha()}`, [
      {
        nombre: "Inventario",
        encabezados: ENCABEZADOS_PRODUCTOS,
        filas: datos.productos.map(filasProducto),
      },
      {
        nombre: "Descuadres",
        encabezados: ENCABEZADOS_PRODUCTOS,
        filas: datos.descuadres.map(filasProducto),
      },
      {
        nombre: "Críticos",
        encabezados: ENCABEZADOS_PRODUCTOS,
        filas: datos.criticos.map(filasProducto),
      },
      {
        nombre: "Vencimientos",
        encabezados: [
          "Producto",
          "SKU",
          "Lote",
          "Cantidad",
          "Vencimiento",
          "Días",
          "Estado",
        ],
        filas: datos.vencimientos.map((lote) => [
          lote.producto.nombre,
          lote.producto.codigo,
          lote.codigoLote,
          formatCantidad(lote.cantidadActual),
          formatFechaCalendario(lote.fechaVencimiento),
          lote.dias === null ? "" : String(lote.dias),
          lote.vencido ? "Vencido" : "Por vencer",
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    const base = datos.descuadres.length > 0 ? datos.descuadres : datos.productos;

    descargarPdf({
      nombreArchivo: `reporte-inventario-${sufijoFecha()}`,
      titulo:
        datos.descuadres.length > 0
          ? "Cruce de inventario: sistema vs lotes"
          : "Inventario valorizado",
      subtitulo: `${etiquetaPeriodo} · ${base.length} productos`,
      encabezados: [
        "SKU",
        "Producto",
        "Sistema",
        "Lotes",
        "Diferencia",
        "Costo",
        "Valor",
      ],
      filas: base.map((producto) => [
        producto.codigo,
        producto.nombre,
        formatCantidad(producto.stockSistema, 4),
        producto.controlaLotes ? formatCantidad(producto.stockLotes, 4) : "—",
        producto.controlaLotes ? formatCantidad(producto.diferencia, 4) : "—",
        montoPdf(producto.costo),
        montoPdf(producto.valorCosto),
      ]),
      orientacion: "landscape",
    });
  }

  function limpiarFiltros() {
    setTexto("");
    setCategoriaId(undefined);
    setSoloCriticos(false);
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el reporte de inventario">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  const ok =
    (resumen?.totalProductos ?? 0) -
    (resumen?.agotados ?? 0) -
    (resumen?.bajoStock ?? 0);

  return (
    <Box>
      <TituloSeccion
        titulo="Inventario y cruce físico vs sistema"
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
        templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(4, 1fr)" }}
        gap="4"
      >
        <TarjetaKpi
          icono={Wallet}
          etiqueta="Valor a costo"
          valor={formatMoneda(resumen?.valorCosto ?? 0)}
          detalle={`${formatCantidad(resumen?.unidades ?? 0)} unidades`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={CircleDollarSign}
          etiqueta="Valor a venta"
          valor={formatMoneda(resumen?.valorVenta ?? 0)}
          detalle={`Margen potencial ${formatMoneda(
            resumen?.margenPotencial ?? 0,
          )}`}
          cargando={consulta.isLoading}
        />
        <TarjetaKpi
          icono={AlertTriangle}
          etiqueta="Descuadres sistema vs lotes"
          valor={String(resumen?.descuadres ?? 0)}
          detalle={`${formatMoneda(resumen?.descuadresValor ?? 0)} en juego`}
          cargando={consulta.isLoading}
          color="red"
        />
        <TarjetaKpi
          icono={Boxes}
          etiqueta="Agotados y bajo stock"
          valor={`${resumen?.agotados ?? 0} / ${resumen?.bajoStock ?? 0}`}
          detalle={`${resumen?.sinMovimiento ?? 0} sin movimiento`}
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
            titulo="Productos con mayor valor en stock"
            descripcion="Diez primeros por valor a costo"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoBarras
                orientacion="horizontal"
                datos={[...(datos?.productos ?? [])]
                  .sort((a, b) => b.valorCosto - a.valorCosto)
                  .slice(0, 10)
                  .map((producto) => ({
                    etiqueta: producto.nombre,
                    valor: producto.valorCosto,
                  }))}
                formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
                color="#0D9E87"
                vacio="Sin productos cargados"
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Estado del stock"
            descripcion="Distribución de los productos activos"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={[
                  { etiqueta: "Disponible", valor: Math.max(0, ok), color: "#0D9E87" },
                  {
                    etiqueta: "Stock bajo",
                    valor: resumen?.bajoStock ?? 0,
                    color: "#F59E0B",
                  },
                  {
                    etiqueta: "Agotado",
                    valor: resumen?.agotados ?? 0,
                    color: "#EF4444",
                  },
                ]}
                formatear={(valor) => formatCantidad(valor, 0)}
                centroTitulo="Productos"
                centroValor={formatCantidad(resumen?.totalProductos ?? 0, 0)}
                vacio="Sin productos cargados"
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Panel mt="4" flush>
        <Grid
          templateColumns={{
            base: "1fr",
            sm: "1fr 1fr",
            lg: "minmax(0, 1fr) 11rem auto auto",
          }}
          gap="3"
          alignItems="end"
          px={{ base: "4", md: "5" }}
          py="4"
          borderBottomWidth="1px"
          borderColor="ink.200"
        >
          <Field.Root gridColumn={{ base: "1 / -1", lg: "auto" }}>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Buscar producto
            </Field.Label>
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
                value={texto}
                onChange={(evento) => setTexto(evento.target.value)}
                ps="9"
                placeholder="Nombre, SKU, código de barras o principio activo…"
              />
            </Box>
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Categoría
            </Field.Label>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                value={categoriaId ? String(categoriaId) : ""}
                onChange={(evento) =>
                  setCategoriaId(
                    evento.target.value ? Number(evento.target.value) : undefined,
                  )
                }
              >
                <option value="">Todas</option>
                {(categorias.data ?? []).map((categoria) => (
                  <option key={categoria.id} value={categoria.id}>
                    {categoria.nombre}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Filtro
            </Field.Label>
            <FlexSwitchCriticos
              activo={soloCriticos}
              onCambio={setSoloCriticos}
            />
          </Field.Root>

          <Button
            variant="ghost"
            onClick={limpiarFiltros}
            disabled={!hayFiltros}
            gridColumn={{ base: "1 / -1", lg: "auto" }}
          >
            <X size={15} /> Limpiar
          </Button>
        </Grid>

        <Tabs.Root
          value={subPestana}
          onValueChange={({ value }) => setSubPestana(value as SubPestana)}
          variant="line"
        >
          <Tabs.List px={{ base: "4", md: "5" }} borderBottomWidth="1px" borderColor="ink.200">
            <Tabs.Trigger value="existencias">
              <PackageSearch size={15} /> Existencias ({datos?.productos.length ?? 0})
            </Tabs.Trigger>
            <Tabs.Trigger value="descuadres">
              <AlertTriangle size={15} /> Descuadres ({datos?.descuadres.length ?? 0})
            </Tabs.Trigger>
            <Tabs.Trigger value="criticos">
              <Boxes size={15} /> Críticos ({datos?.criticos.length ?? 0})
            </Tabs.Trigger>
            <Tabs.Trigger value="vencimientos">
              Vencimientos ({datos?.vencimientos.length ?? 0})
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>

        {subPestana === "existencias" && (
          <DataTable
            data={datos?.productos ?? []}
            columns={columnas}
            cargando={consulta.isLoading}
            claveFila={(producto) => producto.id}
            hayBusqueda={hayFiltros}
            vacioTitulo="Sin productos para los filtros elegidos"
            vacioDetalle="Probá con otra categoría o limpiá la búsqueda."
            compacta
          />
        )}

        {subPestana === "descuadres" && (
          <>
            <Box px={{ base: "4", md: "5" }} py="3">
              <Text fontSize="xs" color="ink.500">
                Diferencia entre el stock del sistema y la suma de los lotes.
                Sólo se controlan los productos que requieren lote. Un valor
                distinto de cero indica que el kardex y los lotes no coinciden.
              </Text>
            </Box>
            <DataTable
              data={datos?.descuadres ?? []}
              columns={columnas}
              cargando={consulta.isLoading}
              claveFila={(producto) => producto.id}
              vacioTitulo="No hay descuadres entre sistema y lotes"
              vacioDetalle="El stock del sistema coincide con la suma de los lotes activos."
              compacta
            />
          </>
        )}

        {subPestana === "criticos" && (
          <DataTable
            data={datos?.criticos ?? []}
            columns={columnas}
            cargando={consulta.isLoading}
            claveFila={(producto) => producto.id}
            vacioTitulo="No hay productos críticos"
            vacioDetalle="Ningún producto está agotado ni por debajo del stock mínimo."
            compacta
          />
        )}

        {subPestana === "vencimientos" && (
          <Box>
            {(datos?.vencimientos.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="10" textAlign="center">
                No hay lotes vencidos ni próximos a vencer en los próximos 60
                días.
              </Text>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Producto</Table.ColumnHeader>
                      <Table.ColumnHeader>Lote</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Cantidad
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>Vencimiento</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Días
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>Estado</Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.vencimientos.map((lote) => (
                      <Table.Row key={lote.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900">
                            {lote.producto.nombre}
                          </Text>
                          <Text fontSize="xs" color="ink.500">
                            {lote.producto.codigo}
                          </Text>
                        </Table.Cell>
                        <Table.Cell>
                          <Text fontSize="sm" fontFamily="mono" color="ink.700">
                            {lote.codigoLote}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatCantidad(lote.cantidadActual)}{" "}
                          <Text as="span" fontSize="xs" color="ink.500">
                            {lote.producto.unidadMedida}
                          </Text>
                        </Table.Cell>
                        <Table.Cell>
                          {formatFechaCalendario(lote.fechaVencimiento)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          color={lote.vencido ? "danger.fg" : "warning.fg"}
                          fontWeight="semibold"
                        >
                          {lote.dias ?? "—"}
                        </Table.Cell>
                        <Table.Cell>
                          <Badge
                            colorPalette={lote.vencido ? "red" : "orange"}
                            variant="subtle"
                          >
                            {lote.vencido ? "Vencido" : "Por vencer"}
                          </Badge>
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}
          </Box>
        )}
      </Panel>
    </Box>
  );
}

function FlexSwitchCriticos({
  activo,
  onCambio,
}: {
  activo: boolean;
  onCambio: (valor: boolean) => void;
}) {
  return (
    <Box display="flex" alignItems="center" h="10">
      <Switch
        checked={activo}
        onCheckedChange={(detalle: { checked: boolean }) =>
          onCambio(detalle.checked)
        }
        colorPalette="brand"
      >
        <Text fontSize="sm" color="ink.700">
          Sólo críticos
        </Text>
      </Switch>
    </Box>
  );
}
