import { Box, Flex, Text } from "@chakra-ui/react";
import { useId } from "react";

export interface DatoDonut {
  etiqueta: string;
  valor: number;
  color?: string;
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
  "#64748B",
];

/**
 * Gráfico de dona con leyenda.
 *
 * Se dibuja con `stroke-dasharray` sobre un círculo SVG: cada porción es un
 * trazo del mismo círculo desplazado por el acumulado anterior. No hace falta
 * una librería de charts y el resultado es accesible (cada porción lleva su
 * `title`).
 */
export function GraficoDonut({
  datos,
  formatear = (valor: number) => String(valor),
  centroTitulo,
  centroValor,
  vacio = "Sin datos para el período",
  tamano = 180,
}: {
  datos: DatoDonut[];
  formatear?: (valor: number) => string;
  centroTitulo?: string;
  centroValor?: string;
  vacio?: string;
  tamano?: number;
}) {
  const radio = 60;
  const grosor = 22;
  const circunferencia = 2 * Math.PI * radio;
  const idGradiente = useId().replace(/:/g, "");
  const visibles = datos.filter(
    (dato) => Number.isFinite(dato.valor) && dato.valor > 0,
  );
  const total = visibles.reduce((suma, dato) => suma + dato.valor, 0);

  if (visibles.length === 0 || total <= 0) {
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
          {vacio}
        </Text>
      </Flex>
    );
  }

  // Cada porción es un trazo del mismo círculo desplazado por la suma de las
  // anteriores. Se precalcula el acumulado en lugar de mutarlo dentro del
  // `map`, así el render es puro y el mismo dato se reutiliza en la leyenda.
  const porciones = visibles.map(
    (dato) => (dato.valor / total) * circunferencia,
  );
  const desplazamientos = porciones.map((_, indice) =>
    -porciones
      .slice(0, indice)
      .reduce((suma, porcion) => suma + porcion, 0),
  );

  return (
    <Flex align="center" gap={{ base: "4", md: "6" }} wrap="wrap">
      <Box
        position="relative"
        w={`${tamano}px`}
        h={`${tamano}px`}
        flexShrink={0}
        mx={{ base: "auto", md: "0" }}
      >
        <svg
          viewBox="0 0 160 160"
          width="100%"
          height="100%"
          role="img"
          aria-label="Distribución de los datos"
        >
          <defs>
            <linearGradient id={idGradiente} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>

          <circle
            cx="80"
            cy="80"
            r={radio}
            fill="none"
            stroke={`url(#${idGradiente})`}
            strokeWidth={grosor}
          />

          {visibles.map((dato, indice) => {
            const porcion = porciones[indice];

            return (
              <circle
                key={`${dato.etiqueta}-${indice}`}
                cx="80"
                cy="80"
                r={radio}
                fill="none"
                stroke={dato.color ?? PALETA[indice % PALETA.length]}
                strokeWidth={grosor}
                strokeDasharray={`${porcion} ${circunferencia - porcion}`}
                strokeDashoffset={desplazamientos[indice]}
                transform="rotate(-90 80 80)"
                strokeLinecap="butt"
              >
                <title>
                  {dato.etiqueta}: {formatear(dato.valor)} (
                  {((dato.valor / total) * 100).toFixed(1)} %)
                </title>
              </circle>
            );
          })}
        </svg>

        {(centroTitulo || centroValor) && (
          <Flex
            position="absolute"
            inset="0"
            direction="column"
            align="center"
            justify="center"
            pointerEvents="none"
          >
            {centroTitulo && (
              <Text fontSize="10px" color="ink.500" textTransform="uppercase">
                {centroTitulo}
              </Text>
            )}
            {centroValor && (
              <Text
                fontSize="md"
                fontWeight="bold"
                color="ink.900"
                textAlign="center"
                px="6"
                lineHeight="1.2"
              >
                {centroValor}
              </Text>
            )}
          </Flex>
        )}
      </Box>

      <Flex direction="column" gap="2" flex="1" minW="10rem">
        {visibles.map((dato, indice) => (
          <Flex key={`${dato.etiqueta}-${indice}`} align="center" gap="2">
            <Box
              w="2.5"
              h="2.5"
              borderRadius="sm"
              flexShrink={0}
              bg={dato.color ?? PALETA[indice % PALETA.length]}
            />
            <Text fontSize="xs" color="ink.600" flex="1" truncate>
              {dato.etiqueta}
            </Text>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color="ink.900"
              fontVariantNumeric="tabular-nums"
            >
              {formatear(dato.valor)}
            </Text>
            <Text
              fontSize="10px"
              color="ink.500"
              w="9"
              textAlign="right"
              fontVariantNumeric="tabular-nums"
            >
              {((dato.valor / total) * 100).toFixed(0)}%
            </Text>
          </Flex>
        ))}
      </Flex>
    </Flex>
  );
}
