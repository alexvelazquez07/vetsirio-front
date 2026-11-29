import { Box, Flex, Text } from "@chakra-ui/react";
import { useId } from "react";

export interface PuntoLinea {
  etiqueta: string;
  valor: number;
}

/**
 * Serie de tiempo como línea con área.
 *
 * El SVG usa un viewBox de 1000x300 con `preserveAspectRatio="none"`: el trazo
 * se estira al ancho disponible y `vector-effect` mantiene el grosor. Las
 * etiquetas van fuera del SVG para que no se deformen con el escalado.
 */
export function GraficoLinea({
  datos,
  formatear = (valor: number) => String(valor),
  color = "#0D9E87",
  altura = 220,
  vacio = "Sin datos para el período",
}: {
  datos: PuntoLinea[];
  formatear?: (valor: number) => string;
  color?: string;
  altura?: number;
  vacio?: string;
}) {
  const gradienteId = useId().replace(/:/g, "");
  const visibles = datos.filter((dato) => Number.isFinite(dato.valor));

  if (visibles.length === 0) {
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
        <Text fontSize="sm" color="ink.500">
          {vacio}
        </Text>
      </Flex>
    );
  }

  const ANCHO = 1000;
  const ALTO = 300;
  const valores = visibles.map((dato) => dato.valor);
  const maximo = Math.max(...valores, 0);
  const minimo = Math.min(...valores, 0);
  const rango = maximo - minimo || 1;

  const puntos = visibles.map((dato, indice) => {
    const x =
      visibles.length === 1 ? ANCHO / 2 : (indice / (visibles.length - 1)) * ANCHO;
    const y = ALTO - ((dato.valor - minimo) / rango) * ALTO;
    return { x, y };
  });

  const linea = puntos.map((punto) => `${punto.x},${punto.y}`).join(" ");
  const area = `0,${ALTO} ${linea} ${ANCHO},${ALTO}`;
  const indiceMedio = Math.floor(visibles.length / 2);

  return (
    <Box>
      <Flex justify="space-between" mb="2">
        <Text fontSize="xs" color="ink.500">
          Máx. {formatear(maximo)}
        </Text>
        <Text fontSize="xs" color="ink.500">
          Mín. {formatear(minimo)}
        </Text>
      </Flex>

      <Box h={`${altura}px`} w="full">
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          preserveAspectRatio="none"
          width="100%"
          height="100%"
          role="img"
          aria-label="Evolución del período"
        >
          <defs>
            <linearGradient id={gradienteId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((fraccion) => (
            <line
              key={fraccion}
              x1="0"
              x2={ANCHO}
              y1={fraccion * ALTO}
              y2={fraccion * ALTO}
              stroke="#E2E8F0"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          <polygon points={area} fill={`url(#${gradienteId})`} />
          <polyline
            points={linea}
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </Box>

      <Flex justify="space-between" mt="1.5" gap="2">
        <Text fontSize="10px" color="ink.500">
          {visibles[0]?.etiqueta}
        </Text>
        {visibles.length > 2 && (
          <Text fontSize="10px" color="ink.500">
            {visibles[indiceMedio]?.etiqueta}
          </Text>
        )}
        <Text fontSize="10px" color="ink.500">
          {visibles[visibles.length - 1]?.etiqueta}
        </Text>
      </Flex>
    </Box>
  );
}
