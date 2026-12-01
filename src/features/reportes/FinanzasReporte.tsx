import { Box, Grid, Skeleton, Table, Text } from "@chakra-ui/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Receipt,
  Scale,
} from "lucide-react";

import { GraficoBarras, GraficoBarrasAgrupadas } from "@/components/charts/GraficoBarras";
import { GraficoDonut } from "@/components/charts/GraficoDonut";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatFecha, formatMoneda, formatPorcentaje } from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import {
  descargarExcel,
  descargarPdf,
  montoPdf,
  sufijoFecha,
} from "./reportes.export";
import { useReporteFinanzas, type FiltrosReporte } from "./reportes.service";

export function FinanzasReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const consulta = useReporteFinanzas(filtros);
  const datos = consulta.data;
  const resumen = datos?.resumen;

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-finanzas-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Ingresos cobrados", formatMoneda(datos.resumen.ingresos)],
          ["Egresos", formatMoneda(datos.resumen.egresos)],
          ["Resultado", formatMoneda(datos.resumen.resultado)],
          ["Margen", formatPorcentaje(datos.resumen.margenPorcentaje)],
          ["Compras", formatMoneda(datos.resumen.compras)],
          ["Cantidad de compras", String(datos.resumen.comprasCantidad)],
          ["Cobros", String(datos.resumen.cobrosCantidad)],
          ["Egresos registrados", String(datos.resumen.egresosCantidad)],
        ],
      },
      {
        nombre: "Serie",
        encabezados: ["Período", "Ingresos", "Egresos", "Resultado"],
        filas: datos.serie.map((punto) => [
          punto.etiqueta,
          formatMoneda(punto.ingresos),
          formatMoneda(punto.egresos),
          formatMoneda(punto.ingresos - punto.egresos),
        ]),
      },
      {
        nombre: "Cobros por método",
        encabezados: ["Método", "Cobros", "Total", "%"],
        filas: datos.cobrosPorMetodo.map((grupo) => [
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
        nombre: "Compras por proveedor",
        encabezados: ["Proveedor", "Compras", "Total", "%"],
        filas: datos.comprasPorProveedor.map((grupo) => [
          grupo.etiqueta,
          String(grupo.cantidad),
          formatMoneda(grupo.total),
          formatPorcentaje(grupo.porcentaje),
        ]),
      },
      {
        nombre: "Arqueos",
        encabezados: ["Fecha", "Esperado", "Contado", "Diferencia"],
        filas: datos.arqueos.detalle.map((arqueo) => [
          formatFecha(arqueo.fecha),
          formatMoneda(arqueo.montoEsperado),
          formatMoneda(arqueo.montoContado),
          formatMoneda(arqueo.diferencia),
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `reporte-finanzas-${sufijoFecha()}`,
      titulo: "Estado de ingresos y egresos",
      subtitulo: etiquetaPeriodo,
      encabezados: ["Indicador", "Valor"],
      filas: [
        ["Ingresos cobrados", montoPdf(datos.resumen.ingresos)],
        ["Egresos", montoPdf(datos.resumen.egresos)],
        ["Resultado", montoPdf(datos.resumen.resultado)],
        ["Margen", formatPorcentaje(datos.resumen.margenPorcentaje)],
        ["Compras", montoPdf(datos.resumen.compras)],
        ["Diferencia de arqueos", montoPdf(datos.arqueos.diferenciaTotal)],
        ["Faltantes de caja", String(datos.arqueos.faltantes)],
        ["Sobrantes de caja", String(datos.arqueos.sobrantes)],
      ],
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el reporte de finanzas">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  return (
    <Box>
      <TituloSeccion
        titulo="Ingresos, egresos y resultado"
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
          icono={ArrowUpRight}
          etiqueta="Ingresos cobrados"
          valor={formatMoneda(resumen?.ingresos ?? 0)}
          detalle={`${resumen?.cobrosCantidad ?? 0} cobros registrados`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={ArrowDownRight}
          etiqueta="Egresos"
          valor={formatMoneda(resumen?.egresos ?? 0)}
          detalle={`${resumen?.egresosCantidad ?? 0} egresos`}
          cargando={consulta.isLoading}
          color="red"
        />
        <TarjetaKpi
          icono={Scale}
          etiqueta="Resultado del período"
          valor={formatMoneda(resumen?.resultado ?? 0)}
          detalle={`Margen ${formatPorcentaje(
            resumen?.margenPorcentaje ?? 0,
          )}`}
          cargando={consulta.isLoading}
          color="brand"
        />
        <TarjetaKpi
          icono={Receipt}
          etiqueta="Compras"
          valor={formatMoneda(resumen?.compras ?? 0)}
          detalle={`${resumen?.comprasCantidad ?? 0} facturas de compra`}
          cargando={consulta.isLoading}
          color="purple"
        />
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Ingresos contra egresos"
          descripcion="Comparación período a período"
        />
        <Box p={{ base: "4", md: "5" }}>
          {consulta.isLoading ? (
            <Skeleton h="56" borderRadius="md" />
          ) : (
            <GraficoBarrasAgrupadas
              etiquetas={(datos?.serie ?? []).map((punto) => punto.etiqueta)}
              series={[
                {
                  etiqueta: "Ingresos",
                  color: "#0D9E87",
                  valores: (datos?.serie ?? []).map((punto) => punto.ingresos),
                },
                {
                  etiqueta: "Egresos",
                  color: "#EF4444",
                  valores: (datos?.serie ?? []).map((punto) => punto.egresos),
                },
              ]}
              formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
            />
          )}
        </Box>
      </Panel>

      <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap="4" mt="4">
        <Panel>
          <PanelHeader
            titulo="Cobros por método"
            descripcion="Cómo entró el dinero"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="48" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.cobrosPorMetodo ?? []).map((grupo) => ({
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
            titulo="Egresos por tipo"
            descripcion="En qué se gastó"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="48" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.egresosPorTipo ?? []).map((grupo) => ({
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
            titulo="Compras por proveedor"
            descripcion="Facturas de compra del período"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="48" borderRadius="md" />
            ) : (
              <GraficoBarras
                orientacion="horizontal"
                datos={(datos?.comprasPorProveedor ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.total,
                }))}
                formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
                color="#8B5CF6"
                vacio="Sin compras registradas en el período"
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Arqueos de caja"
            descripcion="Diferencias entre lo esperado y lo contado"
            acciones={
              <Box textAlign="right">
                <Text fontSize="xs" color="ink.500">
                  Diferencia total
                </Text>
                <Text
                  fontSize="sm"
                  fontWeight="semibold"
                  color={
                    (datos?.arqueos.diferenciaTotal ?? 0) < 0
                      ? "danger.fg"
                      : "success.fg"
                  }
                  fontVariantNumeric="tabular-nums"
                >
                  {formatMoneda(datos?.arqueos.diferenciaTotal ?? 0)}
                </Text>
              </Box>
            }
          />
          <Box px={{ base: "4", md: "5" }} py="3">
            {consulta.isLoading ? (
              <Skeleton h="40" borderRadius="md" />
            ) : (datos?.arqueos.detalle.length ?? 0) === 0 ? (
              <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
                No se registraron arqueos en el período.
              </Text>
            ) : (
              <Table.ScrollArea maxH="18rem">
                <Table.Root size="sm">
                  <Table.Header bg="ink.50">
                    <Table.Row>
                      <Table.ColumnHeader>Fecha</Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Esperado
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Contado
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="right">
                        Diferencia
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {datos?.arqueos.detalle.map((arqueo, indice) => (
                      <Table.Row key={`${arqueo.fecha}-${indice}`}>
                        <Table.Cell>
                          <Text fontSize="sm" color="ink.800">
                            {formatFecha(arqueo.fecha)}
                          </Text>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatMoneda(arqueo.montoEsperado)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatMoneda(arqueo.montoContado)}
                        </Table.Cell>
                        <Table.Cell
                          textAlign="right"
                          fontVariantNumeric="tabular-nums"
                          fontWeight="semibold"
                          color={arqueo.diferencia < 0 ? "danger.fg" : "success.600"}
                        >
                          {formatMoneda(arqueo.diferencia)}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}

            <Box mt="3" fontSize="xs" color="ink.500">
              {datos?.arqueos.faltantes ?? 0} faltantes ·{" "}
              {datos?.arqueos.sobrantes ?? 0} sobrantes ·{" "}
              {datos?.arqueos.cantidad ?? 0} arqueos.
            </Box>
          </Box>
        </Panel>
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Egresos por método de pago"
          descripcion="Salida de dinero por medio utilizado"
        />
        <Box p={{ base: "4", md: "5" }}>
          {consulta.isLoading ? (
            <Skeleton h="40" borderRadius="md" />
          ) : (
            <GraficoBarras
              orientacion="horizontal"
              datos={(datos?.egresosPorMetodo ?? []).map((grupo) => ({
                etiqueta: grupo.etiqueta,
                valor: grupo.total,
              }))}
              formatear={(valor) => formatMoneda(valor, { conSimbolo: false })}
              color="#F59E0B"
              vacio="Sin egresos registrados en el período"
            />
          )}
        </Box>
      </Panel>

      <Panel mt="4">
        <PanelHeader titulo="Detalle de ingresos y egresos" />
        <Box px={{ base: "4", md: "5" }} py="3">
          <FlexResumenFinanciero
            ingresos={resumen?.ingresos ?? 0}
            egresos={resumen?.egresos ?? 0}
            resultado={resumen?.resultado ?? 0}
            cargando={consulta.isLoading}
          />
        </Box>
      </Panel>
    </Box>
  );
}

function FlexResumenFinanciero({
  ingresos,
  egresos,
  resultado,
  cargando,
}: {
  ingresos: number;
  egresos: number;
  resultado: number;
  cargando: boolean;
}) {
  if (cargando) return <Skeleton h="20" borderRadius="md" />;

  return (
    <Box display="grid" gridTemplateColumns={{ base: "1fr", sm: "repeat(3, 1fr)" }} gap="4">
      <Box>
        <Text fontSize="xs" color="ink.500">
          Ingresos cobrados
        </Text>
        <Text fontSize="lg" fontWeight="bold" color="success.600">
          {formatMoneda(ingresos)}
        </Text>
      </Box>
      <Box>
        <Text fontSize="xs" color="ink.500">
          Egresos
        </Text>
        <Text fontSize="lg" fontWeight="bold" color="danger.fg">
          {formatMoneda(egresos)}
        </Text>
      </Box>
      <Box>
        <Text fontSize="xs" color="ink.500">
          Resultado
        </Text>
        <Text
          fontSize="lg"
          fontWeight="bold"
          color={resultado < 0 ? "danger.fg" : "ink.900"}
        >
          {formatMoneda(resultado)}
        </Text>
      </Box>
    </Box>
  );
}
