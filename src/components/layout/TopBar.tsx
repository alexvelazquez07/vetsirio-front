import { chakra, Box, Flex, Text } from "@chakra-ui/react";
import {
  Menu as MenuIcon,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import {
  useEffect,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "@/features/auth/auth.store";
import { MENU } from "@/routes/menu";
import { BuscadorGlobal } from "./BuscadorGlobal";
import { MenuUsuario } from "./MenuUsuario";
import { NotificacionesMenu } from "./NotificacionesMenu";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Barra superior.
 *
 * El botón de la izquierda es el control del menú lateral en cualquier ancho:
 * en móvil y tablet abre el drawer; en escritorio pliega o despliega la
 * columna fija. Vive acá y no flotando sobre el borde del sidebar porque así
 * queda siempre entero, con el mismo tamaño de toque y sobre una superficie
 * clara donde se lee sin esfuerzo.
 *
 * Es translúcida y se desenfoca el contenido que pasa por debajo: queda fija
 * arriba sin tapar el trabajo con un bloque opaco.
 */

interface TopBarProps {
  onAbrirMenu: () => void;
  /** El drawer está abierto. Se refleja en aria-expanded del botón. */
  menuAbierto: boolean;
  /** El sidebar de escritorio está plegado. */
  colapsada: boolean;
  onToggleColapsar: () => void;
}

/** Rutas que existen fuera del menú lateral pero necesitan un título propio. */
const TITULOS_EXTRA: Record<string, string> = {
  "/sugerencias": "Sugerencias y ayuda",
};

const CSS_TOPBAR = `
@keyframes vs-tb-titulo {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .vs-tb-anim { animation: none !important; }
}
`;

export function TopBar({
  onAbrirMenu,
  menuAbierto,
  colapsada,
  onToggleColapsar,
}: TopBarProps) {
  const ubicacion = useLocation();
  const { veterinaria } = useAuth();
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);

  const titulo = obtenerTitulo(ubicacion.pathname);
  const esMac = esPlataformaMac();

  const subtitulo = veterinaria?.nombreComercial;

  // Ctrl/Cmd + K y "/" abren el buscador. "/" se ignora mientras se escribe en
  // un campo: ahí la barra es un carácter, no un atajo. El diálogo sólo se
  // monta al abrirse, así el árbol cerrado no consulta la API ni pide un
  // QueryClient en las pruebas de la barra.
  useEffect(() => {
    const alPresionar = (evento: KeyboardEvent) => {
      const objetivo = evento.target;
      const escribiendo =
        objetivo instanceof HTMLElement &&
        (objetivo.tagName === "INPUT" ||
          objetivo.tagName === "TEXTAREA" ||
          objetivo.tagName === "SELECT" ||
          objetivo.isContentEditable);

      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        setBuscadorAbierto(true);
        return;
      }

      if (
        evento.key === "/" &&
        !escribiendo &&
        !evento.ctrlKey &&
        !evento.metaKey &&
        !evento.altKey
      ) {
        evento.preventDefault();
        setBuscadorAbierto(true);
      }
    };

    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, []);

  return (
    <Flex
      as="header"
      align="center"
      gap={{ base: "2", md: "3" }}
      h="16"
      px={{ base: "3", md: "5" }}
      // Translúcida: deja ver el contenido que pasa por debajo, desenfocado.
      bg="color-mix(in srgb, var(--chakra-colors-surface) 88%, transparent)"
      backdropFilter="saturate(1.4) blur(12px)"
      borderBottomWidth="1px"
      borderColor="ink.200"
      boxShadow="xs"
      position="sticky"
      top="0"
      zIndex="sticky"
      flexShrink={0}
    >
      <style>{CSS_TOPBAR}</style>

      {/* Móvil y tablet: abre el drawer de navegación. */}
      <BotonNavegacion
        display={{ base: "flex", lg: "none" }}
        onClick={onAbrirMenu}
        etiqueta="Abrir menú"
        resaltado={menuAbierto}
        aria-expanded={menuAbierto}
        aria-controls="menu-lateral"
      >
        <MenuIcon size={20} strokeWidth={2.2} />
      </BotonNavegacion>

      {/* Escritorio: pliega o despliega la columna fija. */}
      <BotonNavegacion
        display={{ base: "none", lg: "flex" }}
        onClick={onToggleColapsar}
        etiqueta={colapsada ? "Expandir menú" : "Contraer menú"}
        aria-expanded={!colapsada}
        aria-controls="navegacion-lateral"
      >
        {colapsada ? (
          <PanelLeftOpen size={19} strokeWidth={2} />
        ) : (
          <PanelLeftClose size={19} strokeWidth={2} />
        )}
      </BotonNavegacion>

      {/* Título y contexto: dónde estoy y en qué clínica. */}
      <Box
        key={titulo}
        className="vs-tb-anim"
        minW={0}
        flex="1"
        style={animacionTitulo}
      >
        <Text
          as="h1"
          fontWeight="bold"
          fontSize={{ base: "md", md: "lg" }}
          lineHeight="1.2"
          letterSpacing="-0.01em"
          color="ink.900"
          truncate
        >
          {titulo}
        </Text>
        {subtitulo && (
          <Text
            display={{ base: "none", md: "block" }}
            fontSize="xs"
            color="ink.500"
            truncate
          >
            {subtitulo}
          </Text>
        )}
      </Box>

      <Flex align="center" gap="1" flexShrink={0}>
        <chakra.button
          type="button"
          onClick={() => setBuscadorAbierto(true)}
          aria-label="Buscar mascotas y módulos"
          title={`Buscar mascotas y módulos (${esMac ? "⌘K" : "Ctrl+K"} o /)`}
          aria-keyshortcuts="Control+K Meta+K /"
          display="flex"
          alignItems="center"
          justifyContent={{ base: "center", md: "flex-start" }}
          gap="2.5"
          w={{ base: "10", md: "13rem", xl: "17rem" }}
          h="10"
          px={{ base: "0", md: "3" }}
          mr="1"
          borderRadius="xl"
          color="ink.500"
          bg="ink.50"
          borderWidth="1px"
          borderColor="ink.200"
          cursor="pointer"
          transition="background 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease"
          _hover={{
            bg: "surface",
            color: "ink.800",
            borderColor: "brand.400",
            boxShadow:
              "0 0 0 3px color-mix(in srgb, var(--chakra-colors-brand-500) 14%, transparent)",
          }}
          _focusVisible={{
            outline: "2px solid",
            outlineColor: "brand.500",
            outlineOffset: "2px",
          }}
          _motionReduce={{ transition: "none" }}
        >
          <Search size={17} style={{ flexShrink: 0 }} />
          <Text
            fontSize="sm"
            display={{ base: "none", md: "block" }}
            flex="1"
            textAlign="left"
            truncate
          >
            Buscar mascotas, módulos…
          </Text>
          <chakra.kbd
            display={{ base: "none", lg: "inline-flex" }}
            alignItems="center"
            gap="0.5"
            px="1.5"
            py="0.5"
            borderRadius="md"
            bg="surface"
            borderWidth="1px"
            borderColor="ink.200"
            fontFamily="mono"
            fontSize="xs"
            lineHeight="1.2"
            color="ink.500"
            flexShrink={0}
          >
            {esMac ? "⌘ K" : "Ctrl K"}
          </chakra.kbd>
        </chakra.button>

        <NotificacionesMenu />

        <ThemeToggle />

        {/* Sugerencias: es el canal por donde la veterinaria pide ayuda o
            deja ideas al equipo de VetSirio. Va como enlace directo al
            módulo para no esconder la acción detrás de un popover. */}
        <BotonIcono asChild display={{ base: "none", sm: "flex" }}>
          <Link to="/sugerencias" aria-label="Sugerencias" title="Sugerencias y ayuda">
            <MessageSquarePlus size={20} />
          </Link>
        </BotonIcono>

        {/* Separador antes del avatar: separa las utilidades globales de la
            identidad de la persona. Sin él, el avatar parece otro botón más. */}
        <Box
          w="1px"
          h="6"
          bg="ink.200"
          mx="1.5"
          display={{ base: "none", sm: "block" }}
          aria-hidden="true"
        />

        {/* Avatar al final, a la derecha: es la posición donde la gente busca su
            propia cuenta sin pensarlo, y es el único acceso a la sesión en
            móvil, donde el sidebar vive oculto tras el drawer. */}
        <MenuUsuario />
      </Flex>

      {/* El aviso de trial vive en <BannerTrial>, montado en AppShell. No se
          duplica acá para que haya un solo lugar que lo controla. */}

      {buscadorAbierto && (
        <BuscadorGlobal
          abierto={buscadorAbierto}
          onCerrar={() => setBuscadorAbierto(false)}
        />
      )}
    </Flex>
  );
}

const animacionTitulo: CSSProperties = {
  animation: "vs-tb-titulo 240ms cubic-bezier(0.22, 1, 0.36, 1) both",
};

/** Botón cuadrado, sin marco, para acciones secundarias de la barra. */
function BotonIcono({
  children,
  ...resto
}: ComponentProps<typeof chakra.button>) {
  return (
    <chakra.button
      alignItems="center"
      justifyContent="center"
      w="10"
      h="10"
      flexShrink={0}
      borderRadius="lg"
      color="ink.600"
      cursor="pointer"
      transition="background 0.15s ease, color 0.15s ease, transform 0.15s ease"
      _hover={{ bg: "ink.100", color: "ink.900" }}
      _active={{ transform: "scale(0.94)" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}
      _motionReduce={{ transition: "none", transform: "none" }}
      {...resto}
    >
      {children}
    </chakra.button>
  );
}

function BotonNavegacion({
  etiqueta,
  resaltado = false,
  children,
  ...resto
}: Omit<ComponentProps<typeof chakra.button>, "children"> & {
  etiqueta: string;
  /** El panel que controla está abierto. */
  resaltado?: boolean;
  children: ReactNode;
}) {
  return (
    <chakra.button
      as="button"
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      {...resto}
      alignItems="center"
      justifyContent="center"
      w="10"
      h="10"
      flexShrink={0}
      borderRadius="lg"
      borderWidth="1px"
      borderColor={resaltado ? "brand.300" : "ink.200"}
      bg={resaltado ? "brand.subtle" : "ink.50"}
      color={resaltado ? "brand.fg" : "ink.700"}
      boxShadow="xs"
      cursor="pointer"
      transition="background 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease"
      _hover={{
        bg: resaltado ? "brand.muted" : "ink.100",
        borderColor: resaltado ? "brand.400" : "ink.300",
        color: resaltado ? "brand.fg" : "ink.900",
      }}
      _active={{ transform: "scale(0.94)" }}
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "brand.500",
        outlineOffset: "2px",
      }}
      _motionReduce={{ transition: "none", transform: "none" }}
    >
      {children}
    </chakra.button>
  );
}

/** Mac, iPhone o iPad: ahí el atajo es ⌘ en vez de Ctrl. */
function esPlataformaMac(): boolean {
  if (typeof navigator === "undefined") return false;
  return /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
}

/**
 * Deriva el título de la barra a partir de la ruta.
 *
 * Se elige la coincidencia más larga y sólo en el límite de un segmento: así
 * `/ventas/12` cae en Ventas y `/ventas-x` no se confunde con ella.
 */
function obtenerTitulo(ruta: string): string {
  if (ruta === "/") return "Inicio";

  let mejor: { etiqueta: string; largo: number } | null = null;

  for (const grupo of MENU) {
    for (const item of grupo.items) {
      if (item.ruta === "/") continue;

      const coincide = ruta === item.ruta || ruta.startsWith(`${item.ruta}/`);
      if (coincide && (!mejor || item.ruta.length > mejor.largo)) {
        mejor = { etiqueta: item.etiqueta, largo: item.ruta.length };
      }
    }
  }

  if (mejor) return mejor.etiqueta;

  const extra = Object.entries(TITULOS_EXTRA).find(
    ([prefijo]) => ruta === prefijo || ruta.startsWith(`${prefijo}/`),
  );

  return extra ? extra[1] : "VetSirio";
}