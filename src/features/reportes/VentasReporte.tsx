import {
  Box,
  Field,
  Grid,
  NativeSelect,
  Skeleton,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  BadgeDollarSign,
  CircleDollarSign,
  Percent,
  Receipt,
} from "lucide-react";
import { useState } from "react";

import { GraficoBarras } from "@/components/charts/GraficoBarras";
import { GraficoDonut } from "@/components/charts/GraficoDonut";
import { GraficoLinea } from "@/components/charts/GraficoLinea";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatCantidad, formatMoneda, formatPorcentaje } from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import {
  descargarExcel,
  descargarPdf,
  montoPdf,
  sufijoFecha,
} from "./reportes.export";
import {
  useReporteVentas,
  type AgrupacionReporte,
  type FiltrosReporte,
} from "./reportes.service";

const AGRUPACIONES: { valor: AgrupacionReporte; etiqueta: string }[] = [
  { valor: "dia", etiqueta: "Por día" },
  { valor: "semana", etiqueta: "Por semana" },
  { valor: "mes", etiqueta: "Por mes" },
];

export function VentasReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const [agrupacion, setAgrupacion] = useState<AgrupacionReporte>("dia");
  const consulta = useReporteVentas({ ...filtros, agrupacion });
  const datos = consulta.data;

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-ventas-${sufijoFecha()}`, [
      {
        nombre: "Totales",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Total vendido", formatMoneda(datos.totales.total)],
          ["Comprobantes", String(datos.totales.cantidad)],
          ["Ticket promedio", formatMoneda(datos.totales.ticketPromedio)],
          ["Subtotal", formatMoneda(datos.totales.subtotal)],
          ["Descuentos", formatMoneda(datos.totales.descuentos)],
          ["IVA total", formatMoneda(datos.totales.iva)],
          ["IVA 5 %", formatMoneda(datos.totales.iva5)],
          ["IVA 10 %", formatMoneda(datos.totales.iva10)],
          ["Exentas", formatMoneda(datos.totales.exenta)],
        ],
      },
      {
        nombre: "Serie",
        encabezados: ["Período", "Total", "Comprobantes"],
        filas: datos.serie.map((punto) => [
          punto.etiqueta,
          formatMoneda(punto.total),
          String(punto.cantidad),
        ]),
      },
      {
        nombre: "Por usuario",
        encabezados: ["Usuario", "Comprobantes", "Total", "Ticket promedio", "%"],
        filas: datos.porUsuario.map((usuario) => [
          usuario.nombre,
          String(usuario.cantidad),
          formatMoneda(usuario.total),
          formatMoneda(usuario.ticketPromedio),
          formatPorcentaje(usuario.porcentaje),
        ]),
      },
      {
        nombre: "Por tipo de documento",
        encabezados: ["Tipo", "Comprobantes", "Total", "%"],
        filas: datos.porTipoDocumento.map((grupo) => [
          grupo.etiqueta,
          String(grupo.cantidad),
          formatMoneda(grupo.total),
          formatPorcentaje(grupo.porcentaje),
        ]),
      },
      {
        nombre: "Por método de pago",
        encabezados: ["Método", "Cobros", "Total", "%"],
        filas: datos.porMetodoPago.map((grupo) => [
          grupo.etiqueta,
          String(grupo.cantidad),
          formatMoneda(grupo.total),
          formatPorcentaje(grupo.porcentaje),
        ]),
      },
      {
        nombre: "Top productos",
        encabezados: ["Código", "Producto", "Unidad", "Cantidad", "Total", "Comprobantes"],
        filas: datos.topProductos.map((producto) => [
          producto.codigo,
          producto.nombre,
          producto.unidadMedida,
          formatCantidad(producto.cantidad),
          formatMoneda(producto.total),
          String(producto.comprobantes),
        ]),
      },
      {
        nombre: "Top servicios",
        encabezados: ["Servicio", "Cantidad", "Total", "Comprobantes"],
        filas: datos.topServicios.map((servicio) => [
          servicio.nombre,
          formatCantidad(servicio.cantidad),
          formatMoneda(servicio.total),
          String(servicio.comprobantes),
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `reporte-ventas-${sufijoFecha()}`,
      titulo: "Reporte de ventas",
      subtitulo: `${etiquetaPeriodo} · ${AGRUPACIONES.find(
        (item) => item.valor === datos.agrupacion,
      )?.etiqueta ?? ""}`,
      encabezados: ["Usuario", "Comprobantes", "Total", "Ticket promedio"],
      filas: datos.porUsuario.map((usuario) => [
        usuario.nombre,
        String(usuario.cantidad),
        montoPdf(usuario.total),
        montoPdf(usuario.ticketPromedio),
      ]),
      orientacion: "landscape",
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el reporte de ventas">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  const totales = datos?.totales;

  return (
    <Box>
      <TituloSeccion
        titulo="Ventas y facturación"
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
          icono={CircleDollarSign}
          etiqueta="Total vendido"
          valor={formatMoneda(totales?.total ?? 0)}
          detalle={`${totales?.cantidad ?? 0} comprobantes`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={Receipt}
          etiqueta="Ticket promedio"
          valor={formatMoneda(totales?.ticketPromedio ?? 0)}
          detalle="Por comprobante"
          cargando={consulta.isLoading}
        />
        <TarjetaKpi
          icono={Percent}
          etiqueta="IVA débito fiscal"
          valor={formatMoneda(totales?.iva ?? 0)}
          detalle={`5 %: ${formatMoneda(totales?.iva5 ?? 0)} · 10 %: ${formatMoneda(
            totales?.iva10 ?? 0,
          )}`}
          cargando={consulta.isLoading}
          color="orange"
        />
        <TarjetaKpi
          icono={BadgeDollarSign}
          etiqueta="Descuentos otorgados"
          valor={formatMoneda(totales?.descuentos ?? 0)}
          detalle={`Exentas ${formatMoneda(totales?.exenta ?? 0)}`}
          cargando={consulta.isLoading}
          color="purple"
        />
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Evolución de la facturación"
          descripcion="Importe emitido según la agrupación elegida"
          acciones={
            <Field.Root w={{ base: "full", md: "10rem" }}>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={agrupacion}
                  onChange={(evento) =>
                    setAgrupacion(evento.target.value as AgrupacionReporte)
                  }
                >
                  {AGRUPACIONES.map((item) => (
                    <option key={item.valor} value={item.valor}>
                      {item.etiqueta}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>
          }
        />
        <Box p={{ base: "4", md: "5" }}>
          {consulta.isLoading ? (
            <Skeleton h="56" borderRadius="md" />
          ) : (
            <GraficoLinea
              datos={(datos?.serie ?? []).map((punto) => ({
                etiqueta: punto.etiqueta,
                valor: punto.total,
              }))}
              formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
            />
          )}
        </Box>
      </Panel>

      <Grid
        templateColumns={{ base: "1fr", lg: "1fr 1fr" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader
            titulo="Por tipo de documento"
            descripcion="Ticket, factura y notas"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="48" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.porTipoDocumento ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.total,
                }))}
                formatear={(valor) => formatMoneda(valor)}
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Cobros por método"
            descripcion="Cómo pagaron los clientes"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="48" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.porMetodoPago ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.total,
                }))}
                formatear={(valor) => formatMoneda(valor)}
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Grid
        templateColumns={{ base: "1fr", xl: "minmax(0, 1fr) minmax(0, 1fr)" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader
            titulo="Ventas por usuario"
            descripcion="Quién emitió cada comprobante"
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.porUsuario.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                Sin ventas en el período.
              </Text>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Usuario</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Comp.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Total
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Ticket
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.porUsuario.map((usuario) => (
                      <Table.Row key={usuario.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900">
                            {usuario.nombre}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {usuario.cantidad}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="semibold"
                        >
                          {formatMoneda(usuario.total)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatMoneda(usuario.ticketPromedio)}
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
            titulo="Participación por usuario"
            descripcion="Porcentaje del importe total"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (
              <GraficoBarras
                orientacion="horizontal"
                datos={(datos?.porUsuario ?? []).map((usuario) => ({
                  etiqueta: usuario.nombre,
                  valor: usuario.total,
                }))}
                formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
                color="#3B82F6"
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Grid
        templateColumns={{ base: "1fr", xl: "1fr 1fr" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader titulo="Productos más vendidos" />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.topProductos.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                Sin productos vendidos en el período.
              </Text>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Producto</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Cant.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Total
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.topProductos.map((producto) => (
                      <Table.Row key={producto.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900" truncate maxW="14rem">
                            {producto.nombre}
                          </Text>
                          <Text fontSize="xs" color="ink.500">
                            {producto.codigo}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatCantidad(producto.cantidad)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="semibold"
                        >
                          {formatMoneda(producto.total)}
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
          <PanelHeader titulo="Servicios más vendidos" />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.topServicios.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                Sin servicios vendidos en el período.
              </Text>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Servicio</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Cant.
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Total
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.topServicios.map((servicio) => (
                      <Table.Row key={servicio.id}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.900" truncate maxW="14rem">
                            {servicio.nombre}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatCantidad(servicio.cantidad)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="semibold"
                        >
                          {formatMoneda(servicio.total)}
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
    </Box>
  );
}
