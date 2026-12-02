import { Box, Flex, chakra } from "@chakra-ui/react";
import { Search } from "lucide-react";

/**
 * Buscador de los listados.
 *
 * Es el mismo campo en solicitudes, veterinarias en prueba y sugerencias: un
 * input con icono y borde de marca al enfocar. Se extrajo para que las listas
 * no se separen con el tiempo.
 */
export function CampoBusqueda({
  valor,
  onChange,
  placeholder,
}: {
  valor: string;
  onChange: (valor: string) => void;
  placeholder: string;
}) {
  return (
    <Flex position="relative" flex="1" minW={{ base: "full", lg: "20rem" }}>
      <Box
        position="absolute"
        left="3"
        top="50%"
        transform="translateY(-50%)"
        color="ink.400"
        pointerEvents="none"
      >
        <Search size={16} />
      </Box>
      <chakra.input
        value={valor}
        onChange={(evento: React.ChangeEvent<HTMLInputElement>) =>
          onChange(evento.target.value)
        }
        placeholder={placeholder}
        pl="9"
        h="10"
        w="full"
        bg="surface"
        borderWidth="1px"
        borderColor="ink.200"
        borderRadius="md"
        fontSize="sm"
        transition="border-color 0.15s ease, box-shadow 0.15s ease"
        _hover={{ borderColor: "ink.300" }}
        _focusVisible={{
          borderColor: "brand.500",
          boxShadow: "0 0 0 1px var(--chakra-colors-brand-500)",
        }}
      />
    </Flex>
  );
}
