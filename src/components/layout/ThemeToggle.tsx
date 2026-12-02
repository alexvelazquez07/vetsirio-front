import { chakra } from "@chakra-ui/react";
import { Moon, Sun } from "lucide-react";

import { useModoColor } from "@/theme/color-mode";

/**
 * Alterna entre modo claro y oscuro.
 *
 * Vive en la barra superior, junto a las notificaciones, porque es una
 * preferencia global de la pantalla y no una acción de una sección. El ícono
 * muestra el modo al que se va a cambiar: luna cuando está claro, sol cuando
 * está oscuro.
 */
export function ThemeToggle() {
  const { oscuro, alternar } = useModoColor();
  const etiqueta = oscuro ? "Activar modo claro" : "Activar modo oscuro";

  return (
    <chakra.button
      type="button"
      onClick={alternar}
      aria-label={etiqueta}
      title={etiqueta}
      aria-pressed={oscuro}
      display="flex"
      alignItems="center"
      justifyContent="center"
      w="10"
      h="10"
      flexShrink={0}
      borderRadius="md"
      color={oscuro ? "warning.fg" : "ink.600"}
      bg={oscuro ? "warning.subtle" : "transparent"}
      cursor="pointer"
      transition="background 0.15s ease, color 0.15s ease"
      _hover={{ bg: oscuro ? "warning.muted" : "ink.100", color: oscuro ? "warning.fg" : "ink.900" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}>
      {oscuro ? <Sun size={20} /> : <Moon size={20} />}
    </chakra.button>
  );
}
