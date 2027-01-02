import { Box, Flex, Text } from "@chakra-ui/react";

/**
 * Crédito del equipo que desarrolló VetSirio: Sirio System.
 *
 * Sólo texto, sin logo: una línea fina separa la leyenda del nombre y el
 * conjunto se lee como una firma discreta en lugar de una marca publicitaria.
 * Se adapta al fondo claro u oscuro del lugar donde se monta.
 */
interface CreditoSirioProps {
  /** Fondo sobre el que se apoya el crédito. */
  tono?: "claro" | "oscuro";
  /** Versión apilada para espacios angostos, como el sidebar plegado. */
  compacto?: boolean;
}

export function CreditoSirio({
  tono = "claro",
  compacto = false,
}: CreditoSirioProps) {
  const colorSecundario = tono === "oscuro" ? "noche.400" : "ink.500";
  const colorPrincipal = tono === "oscuro" ? "white" : "ink.700";
  const colorLinea = tono === "oscuro" ? "whiteAlpha.200" : "ink.200";

  if (compacto) {
    return (
      <Text
        fontSize="2xs"
        fontWeight="semibold"
        color={colorSecundario}
        textAlign="center"
        lineHeight="1.25"
        letterSpacing="0.02em"
        title="Desarrollado por Sirio System"
      >
        SIRIO
        <br />
        SYSTEM
      </Text>
    );
  }

  return (
    <Flex
      align="center"
      justify="center"
      gap="2"
      minW={0}
      title="Desarrollado por Sirio System"
    >
      <Box w="4" h="1px" bg={colorLinea} flexShrink={0} aria-hidden="true" />
      <Text
        as="span"
        fontSize="xs"
        color={colorSecundario}
        letterSpacing="0.01em"
        whiteSpace="nowrap"
      >
        Desarrollado por
      </Text>
      <Text
        as="span"
        fontSize="xs"
        fontWeight="semibold"
        color={colorPrincipal}
        textTransform="uppercase"
        letterSpacing="0.06em"
        whiteSpace="nowrap"
      >
        Sirio System
      </Text>
    </Flex>
  );
}
