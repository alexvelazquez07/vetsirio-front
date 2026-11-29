import { Box, Flex, Text } from "@chakra-ui/react";

export interface DatoBarra {
  etiqueta: string;
  valor: number;
  detalle?: string;
}

export interface SerieBarras {
  etiqueta: string;
  color: string;
  valores: number[];
}

const PALETA = [
  "#0D9E87",
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#6366F1",
  "#14B8A6",
];

export function colorDePaleta(indice: number): string {
  return PALETA[indice % PALETA.length];
}

function Vacio({ mensaje }: { mensaje: string }) {
  return (
    <Flex
      align="center"
      justify="center"
      minH="10rem"
      borderWidth="1px"
      borderStyle="dashed"
      borderColor="ink.200"
      borderRadius="lg"
      px="4"
    >
      <Text fontSize="sm" color="ink.500" textAlign="center">
        {mensaje}
      </Text>
    </Flex>
  );
}

/**
 * Gráfico de barras sin dependencias externas.
 *
 * Se dibuja con flexbox: cada barra es un `Box` cuya altura es un porcentaje
 * del máximo. Evita sumar una librería de charts al bundle por un gráfico que
 * sólo necesita comparar magnitudes, y mantiene el estilo de Chakra.
 */
export function GraficoBarras({
  datos,
  formatear = (valor: number) => String(valor),
  color = "#0D9E87",
  altura = 180,
  orientacion = "vertical",
  vacio = "Sin datos para el período",
}: {
  datos: DatoBarra[];
  formatear?: (valor: number) => string;
  color?: string;
  altura?: number;
  orientacion?: "vertical" | "horizontal";
  vacio?: string;
}) {
  const visibles = datos.filter((dato) => Number.isFinite(dato.valor));
  const maximo = Math.max(...visibles.map((dato) => Math.abs(dato.valor)), 0);

  if (visibles.length === 0 || maximo <= 0) {
    return <Vacio mensaje={vacio} />;
  }

  if (orientacion === "horizontal") {
    return (
      <Flex direction="column" gap="2.5">
        {visibles.map((dato) => {
          const proporcion = Math.max(
            1.5,
            (Math.abs(dato.valor) / maximo) * 100,
          );

          return (
            <Flex
              key={dato.etiqueta}
              align="center"
              gap="3"
              title={`${dato.etiqueta}: ${formatear(dato.valor)}`}
            >
              <Text
                w={{ base: "6.5rem", md: "9rem" }}
                fontSize="xs"
                color="ink.600"
                truncate
                flexShrink={0}
              >
                {dato.etiqueta}
              </Text>
              <Box
                flex="1"
                h="2.5"
                bg="ink.100"
                borderRadius="full"
                overflow="hidden"
                minW="4rem"
              >
                <Box
                  h="full"
                  w={`${proporcion}%`}
                  bg={color}
                  borderRadius="full"
                  transition="width 0.3s ease"
                />
              </Box>
              <Text
                w={{ base: "5.5rem", md: "7rem" }}
                textAlign="right"
                fontSize="xs"
                fontWeight="semibold"
                color="ink.900"
                fontVariantNumeric="tabular-nums"
                flexShrink={0}
              >
                {formatear(dato.valor)}
              </Text>
            </Flex>
          );
        })}
      </Flex>
    );
  }

  const mostrarEtiquetas = visibles.length <= 14;
  const saltoEtiqueta = Math.max(1, Math.ceil(visibles.length / 12));

  return (
    <Flex
      align="flex-end"
      gap={visibles.length > 20 ? "1" : "2"}
      h={`${altura}px`}
      overflowX="auto"
      pb="1"
    >
      {visibles.map((dato, indice) => {
        const proporcion = Math.max(
          2,
          (Math.abs(dato.valor) / maximo) * 100,
        );
        const etiquetaVisible =
          mostrarEtiquetas || indice % saltoEtiqueta === 0;

        return (
          <Flex
            key={dato.etiqueta}
            direction="column"
            align="center"
            justify="flex-end"
            flex="1 1 0"
            minW={visibles.length > 20 ? "1.25rem" : "2rem"}
            h="full"
            title={`${dato.etiqueta}: ${formatear(dato.valor)}`}
          >
            {mostrarEtiquetas && (
              <Text
                fontSize="9px"
                color="ink.500"
                mb="1"
                whiteSpace="nowrap"
                fontVariantNumeric="tabular-nums"
              >
                {formatear(dato.valor)}
              </Text>
            )}
            <Box
              w="full"
              maxW="3rem"
              h={`${proporcion}%`}
              bg={color}
              borderRadius="sm"
              transition="height 0.3s ease"
            />
            <Box h="4" mt="1.5" display="flex" alignItems="flex-start">
              <Text
                fontSize="10px"
                color="ink.500"
                whiteSpace="nowrap"
                style={
                  etiquetaVisible
                    ? undefined
                    : { visibility: "hidden" }
                }
              >
                {dato.etiqueta}
              </Text>
            </Box>
          </Flex>
        );
      })}
    </Flex>
  );
}

/**
 * Barras agrupadas para comparar dos o más series en el mismo eje.
 *
 * Es lo que usa Finanzas para ver cobros contra egresos día a día: dos
 * gráficos separados obligan a mirar de un lado al otro para entender si el
 * día cerró a favor.
 */
export function GraficoBarrasAgrupadas({
  etiquetas,
  series,
  formatear = (valor: number) => String(valor),
  altura = 220,
  vacio = "Sin movimientos para el período",
}: {
  etiquetas: string[];
  series: SerieBarras[];
  formatear?: (valor: number) => string;
  altura?: number;
  vacio?: string;
}) {
  const maximo = Math.max(
    ...series.flatMap((serie) => serie.valores.map((valor) => Math.abs(valor))),
    0,
  );

  if (etiquetas.length === 0 || maximo <= 0) {
    return <Vacio mensaje={vacio} />;
  }

  const salto = Math.max(1, Math.ceil(etiquetas.length / 12));

  return (
    <Box>
      <Flex gap="4" mb="3" wrap="wrap">
        {series.map((serie) => (
          <Flex key={serie.etiqueta} align="center" gap="1.5">
            <Box w="2.5" h="2.5" borderRadius="sm" bg={serie.color} />
            <Text fontSize="xs" color="ink.600">
              {serie.etiqueta}
            </Text>
          </Flex>
        ))}
      </Flex>

      <Flex
        align="flex-end"
        gap={etiquetas.length > 20 ? "1" : "2"}
        h={`${altura}px`}
        overflowX="auto"
        pb="1"
      >
        {etiquetas.map((etiqueta, indice) => {
          const etiquetaVisible = indice % salto === 0;

          return (
            <Flex
              key={`${etiqueta}-${indice}`}
              direction="column"
              align="center"
              justify="flex-end"
              flex="1 1 0"
              minW={etiquetas.length > 20 ? "1.5rem" : "2.25rem"}
              h="full"
              title={`${etiqueta}: ${series
                .map(
                  (serie) =>
                    `${serie.etiqueta} ${formatear(serie.valores[indice] ?? 0)}`,
                )
                .join(" · ")}`}
            >
              <Flex
                align="flex-end"
                justify="center"
                gap="0.5"
                w="full"
                h="full"
              >
                {series.map((serie) => {
                  const valor = serie.valores[indice] ?? 0;
                  const proporcion = Math.max(
                    valor > 0 ? 2 : 0,
                    (Math.abs(valor) / maximo) * 100,
                  );

                  return (
                    <Box
                      key={serie.etiqueta}
                      w="full"
                      maxW="1.25rem"
                      h={`${proporcion}%`}
                      bg={serie.color}
                      borderRadius="sm"
                      transition="height 0.3s ease"
                    />
                  );
                })}
              </Flex>
              <Box h="4" mt="1.5" display="flex" alignItems="flex-start">
                <Text
                  fontSize="10px"
                  color="ink.500"
                  whiteSpace="nowrap"
                  style={
                    etiquetaVisible ? undefined : { visibility: "hidden" }
                  }
                >
                  {etiqueta}
                </Text>
              </Box>
            </Flex>
          );
        })}
      </Flex>
    </Box>
  );
}
