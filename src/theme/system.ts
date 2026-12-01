import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

/**
 * Sistema de diseño de VetSirio.
 *
 * Todos los colores de marca salen de tokens, nunca de valores sueltos en los
 * componentes. Eso permite que cada veterinaria aplique su color primario
 * (campo `color_primario` de la tabla veterinarias) sobrewriting únicamente
 * esta escala, sin tocar una sola pantalla.
 */

const config = defineConfig({
  globalCss: {
    "html, body, #root": {
      height: "100%",
    },
    ":root": {
      colorScheme: "light",
    },
    // La clase la pone el store de modo (src/theme/color-mode.ts). Chakra ya
    // resuelve `_dark` contra `.dark`, así que toda la escala de neutros y los
    // componentes de fábrica cambian solos, sin tocar cada pantalla.
    ".dark": {
      colorScheme: "dark",
    },
    body: {
      // Evita el rebote de scroll horizontal en móvil al abrir drawers.
      overflowX: "hidden",
      bg: "ink.50",
      color: "ink.900",
    },
    "*::selection": {
      background: "brand.muted",
      color: "brand.fg",
    },
  },

  theme: {
    breakpoints: {
      sm: "30rem", //  480px
      md: "48rem", //  768px  tablet
      lg: "62rem", //  992px  laptop
      xl: "80rem", // 1280px  desktop
      "2xl": "96rem", // 1536px
    },

    tokens: {
      fonts: {
        heading: {
          value:
            "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        },
        body: {
          value:
            "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        },
        mono: {
          value:
            "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
        },
      },

      colors: {
        /**
         * Escala de marca. El 500 es el color por defecto del producto
         * (verde clínico) y es el valor que la veterinaria puede cambiar.
         */
        brand: {
          50: { value: "#E7F7F3" },
          100: { value: "#C4ECE1" },
          200: { value: "#95DACB" },
          300: { value: "#61C4B0" },
          400: { value: "#34AE98" },
          500: { value: "#0D9E87" },
          600: { value: "#0B8271" },
          700: { value: "#09685C" },
          800: { value: "#075047" },
          900: { value: "#053B34" },
        },

        /**
         * Paleta fija para superficies que son oscuras en los dos modos: el
         * sidebar, los tooltips y las barras de acción. No se invierte con el
         * modo oscuro porque su propósito es justamente contrastar con la
         * página, no seguirla.
         */
        noche: {
          0: { value: "#FFFFFF" },
          50: { value: "#F7F9FA" },
          100: { value: "#EEF1F4" },
          200: { value: "#DFE4EA" },
          300: { value: "#C4CCD6" },
          400: { value: "#94A1B2" },
          500: { value: "#6B7A8D" },
          600: { value: "#4E5D6E" },
          700: { value: "#3A4757" },
          800: { value: "#253243" },
          900: { value: "#131C29" },
          950: { value: "#0A111C" },
        },

        success: {
          50: { value: "#ECFDF3" },
          100: { value: "#D1FADF" },
          200: { value: "#A6F4C5" },
          500: { value: "#12A150" },
          600: { value: "#0C8342" },
          700: { value: "#0A6735" },
        },
        warning: {
          50: { value: "#FFFAEB" },
          100: { value: "#FEF0C7" },
          200: { value: "#FEDF89" },
          500: { value: "#F79009" },
          600: { value: "#DC6803" },
          700: { value: "#B54708" },
        },
        danger: {
          50: { value: "#FEF3F2" },
          100: { value: "#FEE4E2" },
          200: { value: "#FECDCA" },
          500: { value: "#F04438" },
          600: { value: "#D92D20" },
          700: { value: "#B42318" },
        },
        info: {
          50: { value: "#EFF8FF" },
          100: { value: "#D1E9FF" },
          200: { value: "#B2DDFF" },
          500: { value: "#2E90FA" },
          600: { value: "#1570EF" },
          700: { value: "#175CD3" },
        },
      },

      radii: {
        sm: { value: "0.375rem" },
        md: { value: "0.5rem" },
        lg: { value: "0.75rem" },
        xl: { value: "1rem" },
        "2xl": { value: "1.25rem" },
      },

      shadows: {
        /**
         * Sombras en dos capas (llave + ambiente). Una sola sombra se ve
         * pegada; dos capas reproducen la luz real de una ventana y es lo que
         * separa un aspecto "premium" de uno plano.
         */
        xs: { value: "0 1px 2px 0 rgb(19 28 41 / 0.05)" },
        sm: {
          value:
            "0 1px 3px 0 rgb(19 28 41 / 0.08), 0 1px 2px -1px rgb(19 28 41 / 0.06)",
        },
        md: {
          value:
            "0 4px 8px -2px rgb(19 28 41 / 0.08), 0 2px 4px -2px rgb(19 28 41 / 0.05)",
        },
        lg: {
          value:
            "0 12px 20px -4px rgb(19 28 41 / 0.10), 0 4px 8px -4px rgb(19 28 41 / 0.05)",
        },
        xl: {
          value:
            "0 20px 32px -8px rgb(19 28 41 / 0.14), 0 8px 16px -8px rgb(19 28 41 / 0.06)",
        },
        focus: {
          value:
            "0 0 0 3px color-mix(in srgb, var(--chakra-colors-brand-500) 32%, transparent)",
        },
      },

      spacing: {
        // Escala base de 4px, ampliada con intermedios para maquetar con
        // precisión sin recurrir a valores arbitrarios.
        18: { value: "4.5rem" },
        22: { value: "5.5rem" },
        30: { value: "7.5rem" },
      },
    },

    semanticTokens: {
      colors: {
        /**
         * Alineación con los tokens propios de Chakra (`bg`, `fg`, `border`)
         * que usan los componentes de fábrica: diálogos, menús, tooltips y
         * selects sin color explícito. Por defecto Chakra resuelve el modo
         * oscuro a negro puro y gris neutro; acá se usa el mismo grafito
         * azulado de `surface`/`ink` para que no haya dos negros distintos.
         */
        bg: {
          DEFAULT: { value: { base: "#FFFFFF", _dark: "#111A24" } },
          panel: { value: { base: "#FFFFFF", _dark: "#111A24" } },
          subtle: { value: { base: "#F7F9FA", _dark: "#0B1118" } },
          muted: { value: { base: "#EEF1F4", _dark: "#18232F" } },
          emphasized: { value: { base: "#DFE4EA", _dark: "#243140" } },
        },
        fg: {
          DEFAULT: { value: { base: "#131C29", _dark: "#F1F5F9" } },
          muted: { value: { base: "#4E5D6E", _dark: "#B9C5D3" } },
          subtle: { value: { base: "#94A1B2", _dark: "#7F91A6" } },
        },
        border: {
          DEFAULT: { value: { base: "#DFE4EA", _dark: "#243140" } },
          muted: { value: { base: "#EEF1F4", _dark: "#18232F" } },
          subtle: { value: { base: "#F7F9FA", _dark: "#0B1118" } },
          emphasized: { value: { base: "#C4CCD6", _dark: "#5A6E85" } },
        },

        /**
         * Neutros con un matiz ligeramente frío. En modo oscuro se invierten
         * los extremos: lo que era fondo de página pasa a ser casi negro y lo
         * que era texto principal pasa a ser casi blanco. Así las pantallas
         * existentes cambian de modo sin reescribir una sola tabla.
         */
        ink: {
          0: { value: { base: "#FFFFFF", _dark: "#111A24" } },
          50: { value: { base: "#F7F9FA", _dark: "#0B1118" } },
          100: { value: { base: "#EEF1F4", _dark: "#18232F" } },
          200: { value: { base: "#DFE4EA", _dark: "#243140" } },
          300: { value: { base: "#C4CCD6", _dark: "#5A6E85" } },
          400: { value: { base: "#94A1B2", _dark: "#7F91A6" } },
          500: { value: { base: "#6B7A8D", _dark: "#9EAEC0" } },
          600: { value: { base: "#4E5D6E", _dark: "#B9C5D3" } },
          700: { value: { base: "#3A4757", _dark: "#D1DAE4" } },
          800: { value: { base: "#253243", _dark: "#E3E9F0" } },
          900: { value: { base: "#131C29", _dark: "#F1F5F9" } },
          950: { value: { base: "#0A111C", _dark: "#F8FAFC" } },
        },

        /**
         * Superficie de tarjetas, diálogos y barras. Es el reemplazo de
         * `bg="white"`: en claro es blanco puro y en oscuro un azul grafito
         * que se separa del fondo de la página sin llegar a negro.
         */
        surface: {
          value: { base: "#FFFFFF", _dark: "#111A24" },
        },

        brand: {
          solid: { value: "{colors.brand.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.brand.700}", _dark: "{colors.brand.300}" } },
          muted: {
            value: {
              base: "{colors.brand.100}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-brand-500) 26%, transparent)",
            },
          },
          subtle: {
            value: {
              base: "{colors.brand.50}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-brand-500) 16%, transparent)",
            },
          },
          emphasized: {
            value: {
              base: "{colors.brand.200}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-brand-500) 40%, transparent)",
            },
          },
          focusRing: { value: "{colors.brand.500}" },
        },
        success: {
          /**
           * Los tonos claros y oscuros también cambian de modo: así un
           * `color="success.700"` suelto sigue siendo legible sobre una
           * superficie oscura. El 500 queda fijo porque es el relleno sólido.
           */
          50: { value: { base: "#ECFDF3", _dark: "#0C1D16" } },
          100: { value: { base: "#D1FADF", _dark: "#103024" } },
          200: { value: { base: "#A6F4C5", _dark: "#1B4A34" } },
          600: { value: { base: "#0C8342", _dark: "#3FD07F" } },
          700: { value: { base: "#0A6735", _dark: "#6CE9A6" } },
          solid: { value: "{colors.success.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.success.700}", _dark: "#6CE9A6" } },
          muted: {
            value: {
              base: "{colors.success.100}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-success-500) 28%, transparent)",
            },
          },
          subtle: {
            value: {
              base: "{colors.success.50}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-success-500) 15%, transparent)",
            },
          },
          emphasized: {
            value: {
              base: "{colors.success.200}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-success-500) 45%, transparent)",
            },
          },
        },
        warning: {
          50: { value: { base: "#FFFAEB", _dark: "#211805" } },
          100: { value: { base: "#FEF0C7", _dark: "#33240A" } },
          200: { value: { base: "#FEDF89", _dark: "#4E350D" } },
          600: { value: { base: "#DC6803", _dark: "#FDB022" } },
          700: { value: { base: "#B54708", _dark: "#FEC84B" } },
          solid: { value: "{colors.warning.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.warning.700}", _dark: "#FEC84B" } },
          muted: {
            value: {
              base: "{colors.warning.100}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-warning-500) 28%, transparent)",
            },
          },
          subtle: {
            value: {
              base: "{colors.warning.50}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-warning-500) 15%, transparent)",
            },
          },
          emphasized: {
            value: {
              base: "{colors.warning.200}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-warning-500) 45%, transparent)",
            },
          },
        },
        danger: {
          50: { value: { base: "#FEF3F2", _dark: "#21100F" } },
          100: { value: { base: "#FEE4E2", _dark: "#331614" } },
          200: { value: { base: "#FECDCA", _dark: "#4E211D" } },
          600: { value: { base: "#D92D20", _dark: "#FF8A7A" } },
          700: { value: { base: "#B42318", _dark: "#FDA29B" } },
          solid: { value: "{colors.danger.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.danger.700}", _dark: "#FDA29B" } },
          muted: {
            value: {
              base: "{colors.danger.100}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-danger-500) 28%, transparent)",
            },
          },
          subtle: {
            value: {
              base: "{colors.danger.50}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-danger-500) 15%, transparent)",
            },
          },
          emphasized: {
            value: {
              base: "{colors.danger.200}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-danger-500) 45%, transparent)",
            },
          },
        },
        info: {
          50: { value: { base: "#EFF8FF", _dark: "#0B1A2B" } },
          100: { value: { base: "#D1E9FF", _dark: "#102640" } },
          200: { value: { base: "#B2DDFF", _dark: "#1B3A5C" } },
          600: { value: { base: "#1570EF", _dark: "#53B1FD" } },
          700: { value: { base: "#175CD3", _dark: "#84CAFF" } },
          solid: { value: "{colors.info.500}" },
          contrast: { value: "white" },
          fg: { value: { base: "{colors.info.700}", _dark: "#84CAFF" } },
          muted: {
            value: {
              base: "{colors.info.100}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-info-500) 28%, transparent)",
            },
          },
          subtle: {
            value: {
              base: "{colors.info.50}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-info-500) 15%, transparent)",
            },
          },
          emphasized: {
            value: {
              base: "{colors.info.200}",
              _dark:
                "color-mix(in srgb, var(--chakra-colors-info-500) 45%, transparent)",
            },
          },
        },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);