import {
  Box,
  Button,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  Field,
  Flex,
  Grid,
  Input,
  Skeleton,
  Table,
  Text,
} from "@chakra-ui/react";
import {
  ClipboardCheck,
  ListChecks,
  RefreshCw,
  Search,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { TarjetaKpi } from "@/components/charts/TarjetaKpi";
import { Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { mensajeDeError } from "@/features/clients/clients.service";
import {
  formatCantidad,
  formatMoneda,
  normalizarANumero,
} from "@/lib/formato";

import { BotonesExportar, TituloSeccion } from "./AccionesReporte";
import { hoyCalendario } from "./periodos";
import {
  descargarExcel,
  descargarPdf,
  sufijoFecha,
} from "./reportes.export";
import {
  useReporteInventario,
  type FiltrosReporte,
  type ProductoInventario,
} from "./reportes.service";

interface RegistroConteo {
  cantidad: string;
  observacion: string;
}

const VACIO: RegistroConteo = { cantidad: "", observacion: "" };

function numeroConteo(texto: string | undefined): number | null {
  if (!texto || !texto.trim()) return null;
  return normalizarANumero(texto.trim());
}

/**
 * Planilla de conteo físico.
 *
 * El conteo se guarda en `localStorage` por día, no en la base: es una hoja de
 * trabajo de quien recorre el depósito con el celular, no un movimiento de
 * stock. Cuando el conteo termina, la diferencia se ajusta desde el módulo de
 * productos, que sí deja kardex y trazabilidad.
 */
export function ConteoFisico({
  filtros,
  puedeExportar,
}: {
  filtros: FiltrosReporte;
  puedeExportar: boolean;
}) {
  const clave = `vetsirio.conteo-fisico.${hoyCalendario()}`;
  const consulta = useReporteInventario(filtros);
  const datos = consulta.data;

  const [conteos, setConteos] = useState<Record<string, RegistroConteo>>(() => {
    try {
      const crudo = window.localStorage.getItem(clave);
      if (!crudo) return {};
      const parseado = JSON.parse(crudo) as Record<string, RegistroConteo>;
      return parseado && typeof parseado === "object" ? parseado : {};
    } catch {
      return {};
    }
  });
  const [busqueda, setBusqueda] = useState("");
  const [soloDiferencias, setSoloDiferencias] = useState(false);
  const [confirmarLimpiar, setConfirmarLimpiar] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(clave, JSON.stringify(conteos));
    } catch {
      // Almacenamiento lleno o bloqueado: el conteo sigue en memoria.
    }
  }, [clave, conteos]);

  function actualizar(
    id: number,
    campo: keyof RegistroConteo,
    valor: string,
  ) {
    setConteos((previo) => ({
      ...previo,
      [id]: { ...(previo[id] ?? VACIO), [campo]: valor },
    }));
  }

  function limpiar() {
    setConteos({});
    setConfirmarLimpiar(false);
  }

  const productos = useMemo(
    () => datos?.productos ?? [],
    [datos?.productos],
  );

  const filas = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    return productos.filter((producto) => {
      if (termino) {
        const coincide =
          producto.nombre.toLowerCase().includes(termino) ||
          producto.codigo.toLowerCase().includes(termino) ||
          (producto.ubicacion ?? "").toLowerCase().includes(termino);

        if (!coincide) return false;
      }

      if (!soloDiferencias) return true;

      const contado = numeroConteo(conteos[producto.id]?.cantidad);
      return (
        contado !== null &&
        Math.abs(contado - producto.stockSistema) > 0.0001
      );
    });
  }, [productos, busqueda, soloDiferencias, conteos]);

  const resumen = useMemo(() => {
    let contados = 0;
    let diferencias = 0;
    let valor = 0;

    for (const producto of productos) {
      const contado = numeroConteo(conteos[producto.id]?.cantidad);
      if (contado === null) continue;

      contados += 1;
      const diferencia = contado - producto.stockSistema;

      if (Math.abs(diferencia) > 0.0001) {
        diferencias += 1;
        valor += diferencia * producto.costo;
      }
    }

    return {
      contados,
      pendientes: Math.max(0, productos.length - contados),
      diferencias,
      valor,
    };
  }, [productos, conteos]);

  function filaConteo(producto: ProductoInventario): string[] {
    const registro = conteos[producto.id] ?? VACIO;
    const contado = numeroConteo(registro.cantidad);
    const diferencia = contado === null ? null : contado - producto.stockSistema;

    return [
      producto.codigo,
      producto.nombre,
      producto.unidadMedida,
      producto.ubicacion ?? "",
      formatCantidad(producto.stockSistema, 4),
      contado === null ? "" : formatCantidad(contado, 4),
      diferencia === null ? "" : formatCantidad(diferencia, 4),
      formatMoneda(producto.costo),
      diferencia === null ? "" : formatMoneda(diferencia * producto.costo),
      registro.observacion,
    ];
  }

  function exportarExcel() {
    if (!datos) return;

    descargarExcel(`conteo-fisico-${sufijoFecha()}`, [
      {
        nombre: "Resumen",
        encabezados: ["Indicador", "Valor"],
        filas: [
          ["Productos", String(productos.length)],
          ["Contados", String(resumen.contados)],
          ["Pendientes", String(resumen.pendientes)],
          ["Con diferencia", String(resumen.diferencias)],
          ["Valor de la diferencia", formatMoneda(resumen.valor)],
        ],
      },
      {
        nombre: "Conteo físico",
        encabezados: [
          "SKU",
          "Producto",
          "Unidad",
          "Ubicación",
          "Stock sistema",
          "Conteo físico",
          "Diferencia",
          "Costo",
          "Valor diferencia",
          "Observación",
        ],
        filas: productos.map(filaConteo),
      },
    ]);
  }

  function exportarPdf() {
    if (!datos) return;

    descargarPdf({
      nombreArchivo: `conteo-fisico-${sufijoFecha()}`,
      titulo: "Planilla de conteo físico",
      subtitulo: `${sufijoFecha()} · Contados ${resumen.contados} de ${
        productos.length
      } · Diferencias ${resumen.diferencias}`,
      encabezados: [
        "SKU",
        "Producto",
        "Sistema",
        "Contado",
        "Diferencia",
        "Observación",
      ],
      filas: productos.map((producto) => {
        const registro = conteos[producto.id] ?? VACIO;
        const contado = numeroConteo(registro.cantidad);

        return [
          producto.codigo,
          producto.nombre,
          formatCantidad(producto.stockSistema, 4),
          contado === null ? "" : formatCantidad(contado, 4),
          contado === null
            ? ""
            : formatCantidad(contado - producto.stockSistema, 4),
          registro.observacion,
        ];
      }),
      orientacion: "landscape",
    });
  }

  if (consulta.isError) {
    return (
      <Alert status="error" title="No se pudo cargar la planilla de conteo">
        {mensajeDeError(consulta.error)}
      </Alert>
    );
  }

  return (
    <Box>
      <TituloSeccion
        titulo="Conteo físico de inventario"
        descripcion="Planilla de trabajo para recorrer el depósito y comparar contra el sistema"
        acciones={
          <Flex gap="2" wrap="wrap">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmarLimpiar(true)}
              disabled={Object.keys(conteos).length === 0}
            >
              <RefreshCw size={14} /> Limpiar conteo
            </Button>
            {puedeExportar && (
              <BotonesExportar
                onExcel={exportarExcel}
                onPdf={exportarPdf}
                deshabilitado={!datos}
              />
            )}
          </Flex>
        }
      />

      <Alert status="info" rounded="md" title="El conteo se guarda en este navegador" mb="4">
        La planilla queda asociada al día de hoy y no modifica el stock. Cuando
        termines, ajustá las diferencias desde Productos para dejar el
        movimiento en el kardex.
      </Alert>

      <Grid
        templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(4, 1fr)" }}
        gap="4"
      >
        <TarjetaKpi
          icono={ClipboardCheck}
          etiqueta="Productos contados"
          valor={`${resumen.contados} / ${productos.length}`}
          detalle={`${resumen.pendientes} pendientes`}
          cargando={consulta.isLoading}
          color="success"
        />
        <TarjetaKpi
          icono={ListChecks}
          etiqueta="Con diferencia"
          valor={String(resumen.diferencias)}
          detalle="Productos cuyo conteo no coincide"
          cargando={consulta.isLoading}
          color="orange"
        />
        <TarjetaKpi
          icono={Wallet}
          etiqueta="Valor de la diferencia"
          valor={formatMoneda(resumen.valor)}
          detalle="A costo, según lo contado"
          cargando={consulta.isLoading}
          color="red"
        />
        <TarjetaKpi
          icono={TriangleAlert}
          etiqueta="Estado de la planilla"
          valor={
            resumen.contados === 0
              ? "Sin empezar"
              : resumen.pendientes === 0
                ? "Completa"
                : "En curso"
          }
          detalle={`${Object.keys(conteos).length} registros guardados`}
          cargando={consulta.isLoading}
          color="purple"
        />
      </Grid>

      <Panel mt="4" flush>
        <PanelHeader
          titulo="Planilla de conteo"
          descripcion="Ingresá la cantidad contada; la diferencia se calcula al instante"
          acciones={
            <Flex gap="2" align="center" wrap="wrap">
              <Field.Root w={{ base: "full", md: "16rem" }}>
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
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                    ps="9"
                    placeholder="Buscar producto o ubicación…"
                  />
                </Box>
              </Field.Root>
              <Switch
                checked={soloDiferencias}
                onCheckedChange={(detalle: { checked: boolean }) =>
                  setSoloDiferencias(detalle.checked)
                }
                colorPalette="brand"
              >
                <Text fontSize="sm" color="ink.700">
                  Sólo diferencias
                </Text>
              </Switch>
            </Flex>
          }
        />

        {consulta.isLoading ? (
          <Box p="5">
            <Skeleton h="60" borderRadius="md" />
          </Box>
        ) : filas.length === 0 ? (
          <Text fontSize="sm" color="ink.500" py="12" textAlign="center">
            {soloDiferencias
              ? "Todavía no hay diferencias: seguí cargando el conteo."
              : "No hay productos que coincidan con la búsqueda."}
          </Text>
        ) : (
          <Table.ScrollArea maxH="34rem">
            <Table.Root size="sm" stickyHeader>
              <Table.Header bg="ink.50">
                <Table.Row>
                  <Table.ColumnHeader>Producto</Table.ColumnHeader>
                  <Table.ColumnHeader>Ubicación</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">
                    Sistema
                  </Table.ColumnHeader>
                  <Table.ColumnHeader w="8rem">Conteo</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">
                    Diferencia
                  </Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="right">
                    Valor dif.
                  </Table.ColumnHeader>
                  <Table.ColumnHeader>Observación</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filas.map((producto) => {
                  const registro = conteos[producto.id] ?? VACIO;
                  const contado = numeroConteo(registro.cantidad);
                  const diferencia =
                    contado === null ? null : contado - producto.stockSistema;
                  const hayDiferencia =
                    diferencia !== null && Math.abs(diferencia) > 0.0001;

                  return (
                    <Table.Row
                      key={producto.id}
                      bg={hayDiferencia ? "danger.subtle" : undefined}
                    >
                      <Table.Cell>
                        <Text fontSize="sm" fontWeight="medium" color="ink.900">
                          {producto.nombre}
                        </Text>
                        <Text fontSize="xs" color="ink.500">
                          {producto.codigo} · {producto.unidadMedida}
                        </Text>
                      </Table.Cell>
                      <Table.Cell>
                        <Text fontSize="sm" color="ink.700">
                          {producto.ubicacion ?? "—"}
                        </Text>
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                      >
                        {formatCantidad(producto.stockSistema, 4)}
                      </Table.Cell>
                      <Table.Cell>
                        <Input
                          size="sm"
                          inputMode="decimal"
                          value={registro.cantidad}
                          onChange={(evento) =>
                            actualizar(
                              producto.id,
                              "cantidad",
                              evento.target.value,
                            )
                          }
                          placeholder="—"
                          aria-label={`Conteo de ${producto.nombre}`}
                        />
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                        color={hayDiferencia ? "danger.fg" : "ink.500"}
                        fontWeight={hayDiferencia ? "semibold" : "normal"}
                      >
                        {diferencia === null
                          ? "—"
                          : formatCantidad(diferencia, 4)}
                      </Table.Cell>
                      <Table.Cell
                        textAlign="right"
                        fontVariantNumeric="tabular-nums"
                        color={hayDiferencia ? "danger.fg" : "ink.500"}
                      >
                        {diferencia === null
                          ? "—"
                          : formatMoneda(diferencia * producto.costo)}
                      </Table.Cell>
                      <Table.Cell minW="14rem">
                        <Input
                          size="sm"
                          value={registro.observacion}
                          onChange={(evento) =>
                            actualizar(
                              producto.id,
                              "observacion",
                              evento.target.value,
                            )
                          }
                          placeholder="Motivo o detalle"
                          aria-label={`Observación de ${producto.nombre}`}
                        />
                      </Table.Cell>
                    </Table.Row>
                  );
                })}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </Panel>

      <DialogRoot
        open={confirmarLimpiar}
        onOpenChange={(detalleDialogo) =>
          setConfirmarLimpiar(detalleDialogo.open)
        }
        role="alertdialog"
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Limpiar el conteo de hoy</DialogTitle>
          </DialogHeader>
          <DialogBody>
            Se borran las cantidades y observaciones cargadas en esta planilla.
            Esta acción no se puede deshacer.
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmarLimpiar(false)}>
              Cancelar
            </Button>
            <Button colorPalette="red" onClick={limpiar}>
              Limpiar conteo
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
    </Box>
  );
}
