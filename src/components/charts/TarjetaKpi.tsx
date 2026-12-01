import { Box, Flex, Skeleton, Stat, Text } from "@chakra-ui/react";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

type PaletaKpi =
  | "brand"
  | "success"
  | "orange"
  | "red"
  | "blue"
  | "purple"
  | "gray";

/**
 * Tarjeta de indicador.
 *
 * Se usa en todos los reportes para que la primera fila de cada pestaña se lea
 * igual: etiqueta, valor grande, detalle corto y, si hay período anterior, la
 * variación. La variación llega en `null` cuando no hay base de comparación;
 * en ese caso no se muestra nada, porque un "+0 %" o "+100 %" inventado es peor
 * que no mostrar tendencia.
 */
export function TarjetaKpi({
  icono: Icono,
  etiqueta,
  valor,
  detalle,
  cargando = false,
  color = "brand",
  tendencia,
  tendenciaInversa = false,
  notaTendencia = "vs. período anterior",
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  detalle?: string;
  cargando?: boolean;
  color?: PaletaKpi;
  tendencia?: number | null;
  tendenciaInversa?: boolean;
  notaTendencia?: string;
}) {
  const hayTendencia =
    typeof tendencia === "number" && Number.isFinite(tendencia);
  const sube = hayTendencia && tendencia > 0;
  const baja = hayTendencia && tendencia < 0;
  const esBuena = tendenciaInversa ? baja : sube;
  const esMala = tendenciaInversa ? sube : baja;

  return (
    <Box
      bg="surface"
      borderWidth="1px"
      borderColor="ink.200"
      borderRadius="xl"
      p={{ base: "4", md: "5" }}
      h="full"
    >
      <Flex align="flex-start" justify="space-between" gap="3">
        <Stat.Root minW="0" gap="1">
          <Stat.Label fontSize="sm" color="ink.600">
            {etiqueta}
          </Stat.Label>

          {cargando ? (
            <Skeleton h="8" w="32" borderRadius="md" my="0.5" />
          ) : (
            <Stat.ValueText
              fontSize={{ base: "xl", md: "2xl" }}
              fontWeight="bold"
              color="ink.900"
              fontVariantNumeric="tabular-nums"
            >
              {valor}
            </Stat.ValueText>
          )}

          {detalle && (
            <Stat.HelpText fontSize="xs" color="ink.500">
              {detalle}
            </Stat.HelpText>
          )}

          {hayTendencia && !cargando && (
            <Flex align="center" gap="1" mt="1">
              <Flex
                align="center"
                gap="0.5"
                color={esBuena ? "success.600" : esMala ? "danger.fg" : "ink.500"}
                fontSize="xs"
                fontWeight="semibold"
              >
                {sube ? <TrendingUp size={13} /> : null}
                {baja ? <TrendingDown size={13} /> : null}
                {`${tendencia > 0 ? "+" : ""}${tendencia.toFixed(1)} %`}
              </Flex>
              <Text fontSize="10px" color="ink.500">
                {notaTendencia}
              </Text>
            </Flex>
          )}
        </Stat.Root>

        <Flex
          align="center"
          justify="center"
          w="10"
          h="10"
          flexShrink={0}
          borderRadius="lg"
          bg={`${color}.subtle`}
          color={`${color}.600`}
        >
          <Icono size={20} />
        </Flex>
      </Flex>
    </Box>
  );
}
