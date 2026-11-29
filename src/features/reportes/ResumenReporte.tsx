import { Box, Grid, Skeleton, Table, Text } from "@chakra-ui/react";
import {
  CalendarCheck,
  CircleDollarSign,
  Receipt,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react";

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
import { useResumenReporte, type FiltrosReporte } from "./reportes.service";

export function ResumenReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const consulta = useResumenReporte(filtros);
  const datos = consulta.data;

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-resumen-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Ventas", formatMoneda(datos.kpis.ventas.total)],
          ["Cantidad de ventas", formatCantidad(datos.kpis.ventas.cantidad, 0)],
          ["Ticket promedio", formatMoneda(datos.kpis.ventas.ticketPromedio)],
          ["Descuentos", formatMoneda(datos.kpis.ventas.descuentos)],
          ["IVA", formatMoneda(datos.kpis.ventas.iva)],
          ["Egresos", formatMoneda(datos.kpis.egresos.total)],
          ["Resultado", formatMoneda(datos.kpis.resultado.bruto)],
          [
            "Margen",
            formatPorcentaje(datos.kpis.resultado.margenPorcentaje),
          ],
          ["Clientes atendidos", String(datos.kpis.clientes.atendidos)],
          ["Clientes nuevos", String(datos.kpis.clientes.nuevos)],
          ["Citas", String(datos.kpis.citas.total)],
          ["Citas atendidas", String(datos.kpis.citas.atendidas)],
          [
            "Tasa de asistencia",
            formatPorcentaje(datos.kpis.citas.tasaAsistencia),
          ],
        ],
      },
      {
        nombre: "Medios de pago",
        encabezados: ["Medio", "Comprobantes", "Total", "%"],
        filas: datos.mediosPago.map((grupo) => [
          grupo.etiqueta,
          String(grupo.cantidad),
          formatMoneda(grupo.total),
          formatPorcentaje(grupo.porcentaje),
        ]),
      },
      {
        nombre: "Egresos por tipo",
        encabezados: ["Tipo", "Cantidad", "Total", "%"],
        filas: datos.egresosPorTipo.map((grupo) => [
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
      nombreArchivo: `reporte-resumen-${sufijoFecha()}`,
      titulo: "Resumen del período",
      subtitulo: etiquetaPeriodo,
      encabezados: ["Indicador", "Valor"],
      filas: [
        ["Ventas", montoPdf(datos.kpis.ventas.total)],
        ["Cantidad de ventas", formatCantidad(datos.kpis.ventas.cantidad, 0)],
        ["Ticket promedio", montoPdf(datos.kpis.ventas.ticketPromedio)],
        ["Egresos", montoPdf(datos.kpis.egresos.total)],
        ["Resultado", montoPdf(datos.kpis.resultado.bruto)],
        ["Margen", formatPorcentaje(datos.kpis.resultado.margenPorcentaje)],
        ["Clientes atendidos", String(datos.kpis.clientes.atendidos)],
        ["Clientes nuevos", String(datos.kpis.clientes.nuevos)],
        ["Citas atendidas", String(datos.kpis.citas.atendidas)],
        ["Tasa de asistencia", formatPorcentaje(datos.kpis.citas.tasaAsistencia)],
      ],
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el resumen">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  const kpis = datos?.kpis;

  return (
    <Box>
      <TituloSeccion
        titulo="Resumen del período"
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
        templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(3, 1fr)" }}
        gap="4"
      >
        <TarjetaKpi
          icono={CircleDollarSign}
          etiqueta="Ventas del período"
          valor={formatMoneda(kpis?.ventas.total ?? 0)}
          detalle={`${kpis?.ventas.cantidad ?? 0} comprobantes`}
          cargando={consulta.isLoading}
          color="success"
          tendencia={datos?.variacion.ventas ?? null}
        />
        <TarjetaKpi
          icono={Receipt}
          etiqueta="Ticket promedio"
          valor={formatMoneda(kpis?.ventas.ticketPromedio ?? 0)}
          detalle="Por comprobante emitido"
          cargando={consulta.isLoading}
          tendencia={datos?.variacion.ticket ?? null}
        />
        <TarjetaKpi
          icono={TrendingUp}
          etiqueta="Resultado del período"
          valor={formatMoneda(kpis?.resultado.bruto ?? 0)}
          detalle={`Margen ${formatPorcentaje(
            kpis?.resultado.margenPorcentaje ?? 0,
          )}`}
          cargando={consulta.isLoading}
        />
        <TarjetaKpi
          icono={Wallet}
          etiqueta="Egresos"
          valor={formatMoneda(kpis?.egresos.total ?? 0)}
          detalle={`${kpis?.egresos.cantidad ?? 0} egresos registrados`}
          cargando={consulta.isLoading}
          color="red"
          tendenciaInversa
        />
        <TarjetaKpi
          icono={UsersRound}
          etiqueta="Clientes atendidos"
          valor={String(kpis?.clientes.atendidos ?? 0)}
          detalle={`${kpis?.clientes.nuevos ?? 0} clientes nuevos`}
          cargando={consulta.isLoading}
          color="blue"
        />
        <TarjetaKpi
          icono={CalendarCheck}
          etiqueta="Citas atendidas"
          valor={String(kpis?.citas.atendidas ?? 0)}
          detalle={`Tasa de asistencia ${formatPorcentaje(
            kpis?.citas.tasaAsistencia ?? 0,
          )}`}
          cargando={consulta.isLoading}
          color="purple"
        />
      </Grid>

      <Grid
        templateColumns={{ base: "1fr", xl: "minmax(0, 2fr) minmax(0, 1fr)" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader
            titulo="Evolución de ventas"
            descripcion="Importe facturado por día"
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

        <Panel>
          <PanelHeader
            titulo="Medios de pago"
            descripcion="Distribución de los cobros"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="56" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.mediosPago ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.total,
                }))}
                formatear={(valor) => formatMoneda(valor)}
                centroTitulo="Cobrado"
                centroValor={formatMoneda(
                  (datos?.mediosPago ?? []).reduce(
                    (total, grupo) => total + grupo.total,
                    0,
                  ),
                )}
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Grid
        templateColumns={{ base: "1fr", xl: "repeat(3, minmax(0, 1fr))" }}
        gap="4"
        mt="4"
      >
        <Panel>
          <PanelHeader
            titulo="Productos más vendidos"
            descripcion="Por importe facturado"
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.topProductos.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                Sin ventas de productos en el período.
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
          <PanelHeader
            titulo="Servicios más vendidos"
            descripcion="Por importe facturado"
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.topServicios.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                Sin ventas de servicios en el período.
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

        <Panel>
          <PanelHeader
            titulo="Egresos por tipo"
            descripcion="Dónde se fue el dinero"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (
              <GraficoBarras
                orientacion="horizontal"
                datos={(datos?.egresosPorTipo ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.total,
                }))}
                formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
                color="#EF4444"
                vacio="Sin egresos registrados en el período"
              />
            )}
          </Box>
        </Panel>
      </Grid>
    </Box>
  );
}
