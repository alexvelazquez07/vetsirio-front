import {
  Box,
  Button,
  Field,
  Grid,
  Input,
  NativeSelect,
  Tabs,
  Text,
} from "@chakra-ui/react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
  Boxes,
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  Receipt,
  RefreshCw,
  Stethoscope,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useState } from "react";

import { PageHeader, Panel } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { useAuth } from "@/features/auth/auth.store";

import { AtencionReporte } from "./AtencionReporte";
import { CitasReporte } from "./CitasReporte";
import { ClientesReporte } from "./ClientesReporte";
import { ConteoFisico } from "./ConteoFisico";
import { FinanzasReporte } from "./FinanzasReporte";
import { InventarioReporte } from "./InventarioReporte";
import {
  PRESETS_PERIODO,
  diasEntre,
  etiquetaRango,
  rangoDePeriodo,
  type PeriodoPreset,
  type RangoPeriodo,
} from "./periodos";
import { ResumenReporte } from "./ResumenReporte";
import { VentasReporte } from "./VentasReporte";

type Pestana =
  | "resumen"
  | "ventas"
  | "clientes"
  | "inventario"
  | "conteo"
  | "finanzas"
  | "citas"
  | "atencion";

const PESTANAS: { valor: Pestana; etiqueta: string; icono: typeof ChartColumn }[] =
  [
    { valor: "resumen", etiqueta: "Resumen", icono: ChartColumn },
    { valor: "ventas", etiqueta: "Ventas", icono: Receipt },
    { valor: "clientes", etiqueta: "Clientes", icono: UsersRound },
    { valor: "inventario", etiqueta: "Inventario", icono: Boxes },
    { valor: "conteo", etiqueta: "Conteo físico", icono: ClipboardCheck },
    { valor: "finanzas", etiqueta: "Finanzas", icono: Wallet },
    { valor: "citas", etiqueta: "Citas", icono: CalendarDays },
    { valor: "atencion", etiqueta: "Atención", icono: Stethoscope },
  ];

/**
 * Pantalla de reportes.
 *
 * El período es único para todas las pestañas: cambiar la fecha y recorrer los
 * reportes es el flujo real de un dueño que mira el mes. Cada pestaña se monta
 * recién cuando se abre, así no se disparan todas las consultas al entrar.
 */
export function ReportesPage() {
  const { puede } = useAuth();
  const queryClient = useQueryClient();
  const consultasActivas = useIsFetching({ queryKey: ["reportes"] });

  const [preset, setPreset] = useState<PeriodoPreset>("mes");
  const [rango, setRango] = useState<RangoPeriodo>(() => rangoDePeriodo("mes"));
  const [pestana, setPestana] = useState<Pestana>("resumen");

  const puedeExportar = puede("panel.exportar");
  const rangoInvalido =
    Boolean(rango.desde) &&
    Boolean(rango.hasta) &&
    rango.desde > rango.hasta;
  const dias = diasEntre(rango.desde, rango.hasta);
  const etiqueta = etiquetaRango(rango.desde, rango.hasta);
  const filtros = { desde: rango.desde, hasta: rango.hasta };

  function cambiarPreset(valor: PeriodoPreset) {
    setPreset(valor);
    if (valor !== "personalizado") setRango(rangoDePeriodo(valor));
  }

  function cambiarFecha(campo: "desde" | "hasta", valor: string) {
    setPreset("personalizado");
    setRango((previo) => ({ ...previo, [campo]: valor }));
  }

  function actualizar() {
    void queryClient.invalidateQueries({ queryKey: ["reportes"] });
  }

  return (
    <Box>
      <PageHeader
        titulo="Reportes"
        descripcion="Ventas, clientes, citas, inventario, finanzas y atención en un solo lugar."
        migas={["Gestión", "Reportes"]}
        acciones={
          <Button
            variant="outline"
            onClick={actualizar}
            loading={consultasActivas > 0}
          >
            <RefreshCw size={15} /> Actualizar
          </Button>
        }
      />

      <Panel mb="4">
        <Grid
          templateColumns={{
            base: "1fr",
            sm: "1fr 1fr",
            xl: "minmax(0, 12rem) 10rem 10rem minmax(0, 1fr) auto",
          }}
          gap="3"
          alignItems="end"
          px={{ base: "4", md: "5" }}
          py="4"
        >
          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Período
            </Field.Label>
            <NativeSelect.Root size="sm">
              <NativeSelect.Field
                value={preset}
                onChange={(evento) =>
                  cambiarPreset(evento.target.value as PeriodoPreset)
                }
              >
                {PRESETS_PERIODO.map((item) => (
                  <option key={item.valor} value={item.valor}>
                    {item.etiqueta}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Desde
            </Field.Label>
            <Input
              size="sm"
              type="date"
              value={rango.desde}
              max={rango.hasta || undefined}
              onChange={(evento) => cambiarFecha("desde", evento.target.value)}
            />
          </Field.Root>

          <Field.Root>
            <Field.Label fontSize="xs" fontWeight="medium" color="ink.600">
              Hasta
            </Field.Label>
            <Input
              size="sm"
              type="date"
              value={rango.hasta}
              min={rango.desde || undefined}
              onChange={(evento) => cambiarFecha("hasta", evento.target.value)}
            />
          </Field.Root>

          <Box pb="1">
            <Text fontSize="sm" fontWeight="semibold" color="ink.900">
              {etiqueta}
            </Text>
            <Text fontSize="xs" color="ink.500">
              {dias > 0 ? `${dias} días` : "Elegí un rango de fechas"}
            </Text>
          </Box>

          <Button
            variant="ghost"
            size="sm"
            onClick={actualizar}
            loading={consultasActivas > 0}
            gridColumn={{ base: "1 / -1", xl: "auto" }}
          >
            <RefreshCw size={15} /> Refrescar
          </Button>
        </Grid>
      </Panel>

      {rangoInvalido ? (
        <Alert status="warning" title="El rango de fechas está invertido">
          La fecha desde no puede ser posterior a la fecha hasta.
        </Alert>
      ) : (
        <>
          <Tabs.Root
            value={pestana}
            onValueChange={({ value }) => setPestana(value as Pestana)}
            variant="line"
          >
            <Tabs.List
              borderBottomWidth="1px"
              borderColor="ink.200"
              mb="5"
              overflowX="auto"
            >
              {PESTANAS.map((item) => {
                const Icono = item.icono;

                return (
                  <Tabs.Trigger key={item.valor} value={item.valor}>
                    <Icono size={15} /> {item.etiqueta}
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>
          </Tabs.Root>

          {pestana === "resumen" && (
            <ResumenReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "ventas" && (
            <VentasReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "clientes" && (
            <ClientesReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "inventario" && (
            <InventarioReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "conteo" && (
            <ConteoFisico filtros={filtros} puedeExportar={puedeExportar} />
          )}

          {pestana === "finanzas" && (
            <FinanzasReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "citas" && (
            <CitasReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}

          {pestana === "atencion" && (
            <AtencionReporte
              filtros={filtros}
              etiquetaPeriodo={etiqueta}
              puedeExportar={puedeExportar}
            />
          )}
        </>
      )}
    </Box>
  );
}
