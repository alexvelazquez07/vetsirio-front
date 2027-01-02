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
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CalendarX,
} from "lucide-react";
import { useState } from "react";

import {
  GraficoBarras,
  GraficoBarrasAgrupadas,
} from "@/components/charts/GraficoBarras";
import { GraficoDonut } from "@/components/charts/GraficoDonut";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatCantidad, formatPorcentaje } from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import { descargarExcel, descargarPdf, sufijoFecha } from "./reportes.export";
import {
  useReporteCitas,
  type AgrupacionReporte,
  type FiltrosReporte,
} from "./reportes.service";

const AGRUPACIONES: { valor: AgrupacionReporte; etiqueta: string }[] = [
  { valor: "dia", etiqueta: "Por día" },
  { valor: "semana", etiqueta: "Por semana" },
  { valor: "mes", etiqueta: "Por mes" },
];

export function CitasReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const [agrupacion, setAgrupacion] = useState<AgrupacionReporte>("dia");
  const consulta = useReporteCitas({ ...filtros, agrupacion });
  const datos = consulta.data;
  const resumen = datos?.resumen;

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-citas-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Citas del período", String(datos.resumen.total)],
          ["Atendidas", String(datos.resumen.atendidas)],
          ["Pendientes", String(datos.resumen.pendientes)],
          ["Canceladas", String(datos.resumen.canceladas)],
          ["No asistió", String(datos.resumen.noAsistio)],
          [
            "Tasa de asistencia",
            formatPorcentaje(datos.resumen.tasaAsistencia),
          ],
          [
            "Tasa de cancelación",
            formatPorcentaje(datos.resumen.tasaCancelacion),
          ],
          [
            "Tasa de no asistencia",
            formatPorcentaje(datos.resumen.tasaNoAsistencia),
          ],
        ],
      },
      {
        nombre: "Serie",
        encabezados: ["Período", "Total", "Atendidas", "Canceladas", "No asistió"],
        filas: datos.serie.map((punto) => [
          punto.etiqueta,
          String(punto.total),
          String(punto.atendidas),
          String(punto.canceladas),
          String(punto.noAsistio),
        ]),
      },
      {
        nombre: "Citas por estado",
        encabezados: ["Estado", "Cantidad"],
        filas: datos.citasPorEstado.map((grupo) => [
          grupo.etiqueta,
          String(grupo.cantidad),
        ]),
      },
      {
        nombre: "Citas por motivo",
        encabezados: ["Motivo", "Cantidad"],
        filas: datos.citasPorMotivo.map((motivo) => [
          motivo.nombre,
          String(motivo.cantidad),
        ]),
      },
      {
        nombre: "Por veterinario",
        encabezados: [
          "Veterinario",
          "Total",
          "Atendidas",
          "Canceladas",
          "No asistió",
          "Tasa de asistencia",
        ],
        filas: datos.citasPorVeterinario.map((veterinario) => [
          veterinario.nombre,
          String(veterinario.total),
          String(veterinario.atendidas),
          String(veterinario.canceladas),
          String(veterinario.noAsistio),
          formatPorcentaje(veterinario.tasaAsistencia),
        ]),
      },
      {
        nombre: "Por día de semana",
        encabezados: ["Día", "Citas"],
        filas: datos.citasPorDiaSemana.map((dia) => [
          dia.etiqueta,
          String(dia.cantidad),
        ]),
      },
      {
        nombre: "Por franja horaria",
        encabezados: ["Franja", "Citas"],
        filas: datos.citasPorHora.map((franja) => [
          franja.etiqueta,
          String(franja.cantidad),
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `reporte-citas-${sufijoFecha()}`,
      titulo: "Reporte de citas",
      subtitulo: `${etiquetaPeriodo} · ${datos.resumen.total} citas · Asistencia ${formatPorcentaje(
        datos.resumen.tasaAsistencia,
      )}`,
      encabezados: [
        "Veterinario",
        "Total",
        "Atendidas",
        "Canceladas",
        "No asistió",
        "Asistencia",
      ],
      filas: datos.citasPorVeterinario.map((veterinario) => [
        veterinario.nombre,
        String(veterinario.total),
        String(veterinario.atendidas),
        String(veterinario.canceladas),
        String(veterinario.noAsistio),
        formatPorcentaje(veterinario.tasaAsistencia),
      ]),
      orientacion: "landscape",
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el reporte de citas">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  const serie = datos?.serie ?? [];

  return (
    <Box>
      <TituloSeccion
        titulo="Citas y agenda"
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
          icono={CalendarDays}
          etiqueta="Citas del período"
          valor={String(resumen?.total ?? 0)}
          detalle={`${resumen?.atendidas ?? 0} atendidas · ${
            resumen?.pendientes ?? 0
          } pendientes`}
          cargando={consulta.isLoading}
          tendencia={datos?.variacion.total}
        />
        <TarjetaKpi
          icono={CalendarCheck}
          etiqueta="Citas atendidas"
          valor={String(resumen?.atendidas ?? 0)}
          detalle={`${formatPorcentaje(
            resumen?.tasaAsistencia ?? 0,
          )} de asistencia`}
          cargando={consulta.isLoading}
          color="success"
          tendencia={datos?.variacion.atendidas}
        />
        <TarjetaKpi
          icono={CalendarX}
          etiqueta="Canceladas"
          valor={String(resumen?.canceladas ?? 0)}
          detalle={`${formatPorcentaje(
            resumen?.tasaCancelacion ?? 0,
          )} del total`}
          cargando={consulta.isLoading}
          color="orange"
        />
        <TarjetaKpi
          icono={CalendarOff}
          etiqueta="No asistió"
          valor={String(resumen?.noAsistio ?? 0)}
          detalle={`${formatPorcentaje(
            resumen?.tasaNoAsistencia ?? 0,
          )} del total`}
          cargando={consulta.isLoading}
          color="red"
        />
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Evolución de las citas"
          descripcion="Volumen y cierre de las citas según la agrupación elegida"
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
            <GraficoBarrasAgrupadas
              etiquetas={serie.map((punto) => punto.etiqueta)}
              series={[
                {
                  etiqueta: "Total",
                  color: "#3B82F6",
                  valores: serie.map((punto) => punto.total),
                },
                {
                  etiqueta: "Atendidas",
                  color: "#0D9E87",
                  valores: serie.map((punto) => punto.atendidas),
                },
                {
                  etiqueta: "Canceladas o no asistió",
                  color: "#EF4444",
                  valores: serie.map(
                    (punto) => punto.canceladas + punto.noAsistio,
                  ),
                },
              ]}
              formatear={(valor) => formatCantidad(valor, 0)}
              vacio="Sin citas en el período"
            />
          )}
        </Box>
      </Panel>

      <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap="4" mt="4">
        <Panel>
          <PanelHeader
            titulo="Citas por estado"
            descripcion="Cómo terminaron las citas del período"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.citasPorEstado ?? []).map((grupo) => ({
                  etiqueta: grupo.etiqueta,
                  valor: grupo.cantidad,
                }))}
                formatear={(valor) => formatCantidad(valor, 0)}
                centroTitulo="Citas"
                centroValor={String(resumen?.total ?? 0)}
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Motivos de cita"
            descripcion="Los diez motivos más frecuentes"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoDonut
                datos={(datos?.citasPorMotivo ?? []).map((motivo) => ({
                  etiqueta: motivo.nombre,
                  valor: motivo.cantidad,
                  color: motivo.color,
                }))}
                formatear={(valor) => formatCantidad(valor, 0)}
                vacio="Sin citas con motivo registrado"
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap="4" mt="4">
        <Panel>
          <PanelHeader
            titulo="Citas por día de la semana"
            descripcion="Distribución semanal de la agenda"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoBarras
                datos={(datos?.citasPorDiaSemana ?? []).map((dia) => ({
                  etiqueta: dia.etiqueta.slice(0, 3),
                  valor: dia.cantidad,
                  detalle: dia.etiqueta,
                }))}
                formatear={(valor) => formatCantidad(valor, 0)}
                color="#3B82F6"
                vacio="Sin citas en el período"
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Franjas horarias"
            descripcion="Citas agendadas cada dos horas"
          />
          <Box p={{ base: "4", md: "5" }}>
            {consulta.isLoading ? (
              <Skeleton h="52" borderRadius="md" />
            ) : (
              <GraficoBarras
                datos={(datos?.citasPorHora ?? []).map((franja) => ({
                  etiqueta: franja.etiqueta,
                  valor: franja.cantidad,
                }))}
                formatear={(valor) => formatCantidad(valor, 0)}
                color="#8B5CF6"
                vacio="Sin citas en el período"
              />
            )}
          </Box>
        </Panel>
      </Grid>

      <Panel mt="4">
        <PanelHeader
          titulo="Detalle por veterinario"
          descripcion="Citas asignadas y tasa de asistencia individual"
        />
        <Box px={{ base: "4", md: "5" }} py="3">
          {consulta.isLoading ? (
            <Skeleton h="32" borderRadius="md" />
          ) : (datos?.citasPorVeterinario.length ?? 0) === 0 ? (
            <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
              Sin citas asignadas en el período.
            </Text>
          ) : (
            <Table.ScrollArea>
              <Table.Root size="sm">
                <Table.Header bg="ink.50">
                  <Table.Row>
                    <Table.ColumnHeader>Veterinario</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Total
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Atendidas
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Canceladas
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      No asistió
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Asistencia
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {datos?.citasPorVeterinario.map((veterinario) => (
                    <Table.Row key={veterinario.id}>
                      <Table.Cell>
                        <Text fontSize="sm" color="ink.900">
                          {veterinario.nombre}
                        </Text>
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="semibold"
                      >
                        {veterinario.total}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {veterinario.atendidas}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {veterinario.canceladas}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {veterinario.noAsistio}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="semibold"
                      >
                        {formatPorcentaje(veterinario.tasaAsistencia)}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          )}
        </Box>
      </Panel>
    </Box>
  );
}
