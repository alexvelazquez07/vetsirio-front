import { Box, Grid, Skeleton, Table, Text } from "@chakra-ui/react";
import {
  CalendarCheck,
  CalendarX,
  PawPrint,
  Stethoscope,
  Syringe,
  UsersRound,
} from "lucide-react";

import { GraficoBarrasAgrupadas } from "@/components/charts/GraficoBarras";
import { GraficoDonut } from "@/components/charts/GraficoDonut";
import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { mensajeDeError } from "@/features/clients/clients.service";
import {
  formatCantidad,
  formatMoneda,
  formatPorcentaje,
} from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import {
  descargarExcel,
  descargarPdf,
  sufijoFecha,
} from "./reportes.export";
import { useReporteAtencion, type FiltrosReporte } from "./reportes.service";

const ETIQUETAS_GROOMING: Record<string, string> = {
  pendiente: "Pendiente",
  en_proceso: "En proceso",
  completada: "Completada",
  cancelada: "Cancelada",
};

export function AtencionReporte({
  filtros,
  etiquetaPeriodo,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  etiquetaPeriodo: string;
  puedeExportar: boolean;
}) {
  const consulta = useReporteAtencion(filtros);
  const datos = consulta.data;
  const resumen = datos?.resumen;

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`reporte-atencion-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Citas", String(datos.resumen.citas)],
          ["Atendidas", String(datos.resumen.atendidas)],
          ["Canceladas", String(datos.resumen.canceladas)],
          ["No asistió", String(datos.resumen.noAsistio)],
          ["Pendientes", String(datos.resumen.pendientes)],
          ["Tasa de asistencia", formatPorcentaje(datos.resumen.tasaAsistencia)],
          ["Consultas", String(datos.resumen.consultas)],
          ["Pacientes atendidos", String(datos.resumen.pacientesAtendidos)],
          ["Vacunaciones", String(datos.resumen.vacunaciones)],
        ],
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
        encabezados: ["Veterinario", "Citas", "Consultas"],
        filas: datos.porVeterinario.map((veterinario) => [
          veterinario.nombre,
          String(veterinario.citas),
          String(veterinario.consultas),
        ]),
      },
      {
        nombre: "Grooming",
        encabezados: ["Estado", "Sesiones", "Total"],
        filas: datos.grooming.map((grupo) => [
          ETIQUETAS_GROOMING[grupo.estado] ?? grupo.estado,
          String(grupo.cantidad),
          formatMoneda(grupo.total),
        ]),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `reporte-atencion-${sufijoFecha()}`,
      titulo: "Reporte de atención",
      subtitulo: `${etiquetaPeriodo} · Tasa de asistencia ${formatPorcentaje(
        datos.resumen.tasaAsistencia,
      )}`,
      encabezados: ["Veterinario", "Citas", "Consultas"],
      filas: datos.porVeterinario.map((veterinario) => [
        veterinario.nombre,
        String(veterinario.citas),
        String(veterinario.consultas),
      ]),
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar el reporte de atención">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  return (
    <Box>
      <TituloSeccion
        titulo="Atención clínica y agenda"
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
          icono={CalendarCheck}
          etiqueta="Citas del período"
          valor={String(resumen?.citas ?? 0)}
          detalle={`${resumen?.atendidas ?? 0} atendidas · ${
            resumen?.pendientes ?? 0
          } pendientes`}
          cargando={consulta.isLoading}
          color="brand"
        />
        <TarjetaKpi
          icono={CalendarX}
          etiqueta="Tasa de asistencia"
          valor={formatPorcentaje(resumen?.tasaAsistencia ?? 0)}
          detalle={`${resumen?.canceladas ?? 0} canceladas · ${
            resumen?.noAsistio ?? 0
          } no asistieron`}
          cargando={consulta.isLoading}
          color="orange"
        />
        <TarjetaKpi
          icono={Stethoscope}
          etiqueta="Consultas"
          valor={String(resumen?.consultas ?? 0)}
          detalle={`${resumen?.pacientesAtendidos ?? 0} pacientes distintos`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={Syringe}
          etiqueta="Vacunaciones"
          valor={String(resumen?.vacunaciones ?? 0)}
          detalle="Dosis aplicadas en el período"
          cargando={consulta.isLoading}
          color="purple"
        />
        <TarjetaKpi
          icono={PawPrint}
          etiqueta="Pacientes atendidos"
          valor={String(resumen?.pacientesAtendidos ?? 0)}
          detalle="Con al menos una consulta"
          cargando={consulta.isLoading}
          color="blue"
        />
        <TarjetaKpi
          icono={UsersRound}
          etiqueta="Citas no asistidas"
          valor={String(resumen?.noAsistio ?? 0)}
          detalle="Oportunidades de recordatorio"
          cargando={consulta.isLoading}
          color="red"
        />
      </Grid>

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
                centroValor={String(resumen?.citas ?? 0)}
              />
            )}
          </Box>
        </Panel>

        <Panel>
          <PanelHeader
            titulo="Motivos de consulta"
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

      <Panel mt="4">
        <PanelHeader
          titulo="Citas y consultas por veterinario"
          descripcion="Carga de trabajo del equipo clínico"
        />
        <Box p={{ base: "4", md: "5" }}>
          {consulta.isLoading ? (
            <Skeleton h="48" borderRadius="md" />
          ) : (
            <GraficoBarrasAgrupadas
              etiquetas={(datos?.porVeterinario ?? []).map(
                (veterinario) => veterinario.nombre,
              )}
              series={[
                {
                  etiqueta: "Citas",
                  color: "#3B82F6",
                  valores: (datos?.porVeterinario ?? []).map(
                    (veterinario) => veterinario.citas,
                  ),
                },
                {
                  etiqueta: "Consultas",
                  color: "#0D9E87",
                  valores: (datos?.porVeterinario ?? []).map(
                    (veterinario) => veterinario.consultas,
                  ),
                },
              ]}
              formatear={(valor) => formatCantidad(valor, 0)}
              vacio="Sin actividad clínica en el período"
            />
          )}
        </Box>
      </Panel>

      <Panel mt="4">
        <PanelHeader
          titulo="Grooming"
          descripcion="Sesiones de peluquería y baño"
        />
        <Box px={{ base: "4", md: "5" }} py="3">
          {consulta.isLoading ? (
            <Skeleton h="32" borderRadius="md" />
          ) : (datos?.grooming.length ?? 0) === 0 ? (
            <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
              No hubo sesiones de grooming en el período.
            </Text>
          ) : (
            <Table.ScrollArea>
              <Table.Root size="sm">
                <Table.Header bg="ink.50">
                  <Table.Row>
                    <Table.ColumnHeader>Estado</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Sesiones
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Total
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {datos?.grooming.map((grupo) => (
                    <Table.Row key={grupo.estado}>
                      <Table.Cell>
                        <Text fontSize="sm" color="ink.900">
                          {ETIQUETAS_GROOMING[grupo.estado] ?? grupo.estado}
                        </Text>
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {grupo.cantidad}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                        fontWeight="semibold"
                      >
                        {formatMoneda(grupo.total)}
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          )}
        </Box>
      </Panel>

      <Panel mt="4">
        <PanelHeader
          titulo="Detalle por veterinario"
          descripcion="Para cruzar con la producción individual"
        />
        <Box px={{ base: "4", md: "5" }} py="3">
          {consulta.isLoading ? (
            <Skeleton h="32" borderRadius="md" />
          ) : (datos?.porVeterinario.length ?? 0) === 0 ? (
            <Text fontSize="sm" color="ink.500" py="6" textAlign="center">
              Sin profesionales con actividad en el período.
            </Text>
          ) : (
            <Table.ScrollArea>
              <Table.Root size="sm">
                <Table.Header bg="ink.50">
                  <Table.Row>
                    <Table.ColumnHeader>Veterinario</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Citas
                    </Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="right">
                      Consultas
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {datos?.porVeterinario.map((veterinario) => (
                    <Table.Row key={veterinario.id}>
                      <Table.Cell>
                        <Text fontSize="sm" color="ink.900">
                          {veterinario.nombre}
                        </Text>
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {veterinario.citas}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {veterinario.consultas}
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
