import {
  Badge,
  Box,
  Button,
  chakra,
  Flex,
  Heading,
  Kbd,
  Portal,
  Text,
} from "@chakra-ui/react";
import { Check, Lightbulb, PawPrint, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { CloseButton } from "@/components/ui/close-button";
import { ProgressBar, ProgressRoot } from "@/components/ui/progress";
import { useAuth } from "@/features/auth/auth.store";
import { formatFechaLarga } from "@/lib/formato";
import { useSinMovimiento } from "@/lib/motion";
import type { EstadoSuscripcion, Usuario, Veterinaria } from "@/types/dominio";

/**
 * Saludo de bienvenida posterior al login.
 *
 * Es una tarjeta flotante, no un toast genérico: tiene que mostrar identidad
 * (avatar, nombre, rol y veterinaria), el estado de la prueba y una salida
 * clara, cosas que un mensaje de dos líneas no soporta. Se arma con Chakra de
 * punta a punta (Portal, Avatar, Badge, Progress, Kbd) para que respete el tema
 * y el color de marca de cada veterinaria.
 *
 * Se monta dentro de <AppShell>, que es lo primero que aparece cuando el login
 * navega al panel. El estado vive en el store de sesión, así que la tarjeta
 * sobrevive al cambio de pantalla y no se repite al recargar.
 */

/** Tiempo total antes de que la tarjeta se retire sola. */
const DURACION_MS = 12_000;

/** Granularidad del conteo: suave para la barra, barata para el navegador. */
const INTERVALO_MS = 250;

const ESTILOS = `
@keyframes vs-bienvenida-entrada {
  from { opacity: 0; transform: translate3d(0, 14px, 0) scale(.97); }
  to   { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}
@keyframes vs-bienvenida-salida {
  from { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
  to   { opacity: 0; transform: translate3d(0, 10px, 0) scale(.98); }
}
@keyframes vs-bienvenida-brillo {
  0%, 100% { opacity: .35; transform: rotate(-8deg) scale(1); }
  50%      { opacity: .6;  transform: rotate(4deg) scale(1.06); }
}
@media (prefers-reduced-motion: reduce) {
  .vs-bienvenida { animation: none !important; }
  .vs-bienvenida-brillo { animation: none !important; }
}
`;

export function BienvenidaSesion() {
  const {
    bienvenida,
    usuario,
    veterinaria,
    estadoSuscripcion,
    cerrarBienvenida,
  } = useAuth();

  // Los datos salen de `/auth/me`, que ya está cargado cuando monta el panel
  // (RutaPrivada espera a `cargando`). Si faltara algo, no se dibuja nada en
  // lugar de romper el render.
  if (!bienvenida || !usuario || !veterinaria) return null;

  // La `key` reinicia el conteo si una segunda sesión llega sin que la primera
  // se haya cerrado (login, logout rápido y login otra vez).
  return (
    <TarjetaBienvenida
      key={usuario.id}
      usuario={usuario}
      veterinaria={veterinaria}
      estadoSuscripcion={estadoSuscripcion}
      onCerrar={cerrarBienvenida}
    />
  );
}

function TarjetaBienvenida({
  usuario,
  veterinaria,
  estadoSuscripcion,
  onCerrar,
}: {
  usuario: Usuario;
  veterinaria: Veterinaria;
  estadoSuscripcion: EstadoSuscripcion | null;
  onCerrar: () => void;
}) {
  const sinMovimiento = useSinMovimiento();
  // La fecha se fija al aparecer la tarjeta: el conteo re-renderiza cada cuarto
  // de segundo y no queremos que el encabezado cambie de día a medianoche
  // mientras el usuario lo está leyendo.
  const [fecha] = useState(() => new Date());
  const [restante, setRestante] = useState(DURACION_MS);
  const [pausada, setPausada] = useState(false);
  const [saliendo, setSaliendo] = useState(false);

  const cerrar = useCallback(() => {
    if (saliendo) return;

    // Sin animación de salida no hay `animationend` que avise que terminó: se
    // desmonta en el acto para que el botón nunca quede sin respuesta.
    if (sinMovimiento) {
      onCerrar();
      return;
    }

    setSaliendo(true);
  }, [onCerrar, saliendo, sinMovimiento]);

  // El conteo se detiene al pasar el mouse o al enfocar la tarjeta: quien está
  // leyendo no tiene por qué perder el mensaje por no ser lo bastante rápido.
  useEffect(() => {
    if (pausada || saliendo) return;

    const id = window.setInterval(() => {
      setRestante((previo) => Math.max(0, previo - INTERVALO_MS));
    }, INTERVALO_MS);

    return () => window.clearInterval(id);
  }, [pausada, saliendo]);

  useEffect(() => {
    if (restante > 0) return;
    // Al agotarse el tiempo la tarjeta se retira sin animación de salida: la
    // barra de progreso ya anticipó el cierre y demorarlo un poco más sólo
    // alarga la espera de quien está mirando.
    onCerrar();
  }, [restante, onCerrar]);

  // Escape cierra el saludo, como cualquier capa flotante del sistema.
  useEffect(() => {
    const alPresionar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cerrar();
    };

    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [cerrar]);

  // Red de seguridad: si el navegador no emite `animationend` (animaciones
  // desactivadas por el sistema, pestaña en segundo plano), la tarjeta igual se
  // retira. Sin esto, un clic podía dejarla pegada en pantalla.
  useEffect(() => {
    if (!saliendo) return;

    const id = window.setTimeout(onCerrar, 400);
    return () => window.clearTimeout(id);
  }, [saliendo, onCerrar]);

  const nombre = usuario.nombre.trim();
  const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.trim();
  const nombreVeterinaria =
    veterinaria.nombreComercial || veterinaria.razonSocial || "tu veterinaria";
  const diasDePrueba = estadoSuscripcion?.enTrial
    ? estadoSuscripcion.diasRestantes
    : null;
  const segundos = Math.ceil(restante / 1000);

  return (
    <>
      <style>{ESTILOS}</style>

      <Portal>
        <Box
          position="fixed"
          zIndex="toast"
          bottom={{ base: "3", md: "6" }}
          right={{ base: "3", md: "6" }}
          left={{ base: "3", sm: "auto" }}
          w={{ base: "auto", sm: "27rem" }}
          onMouseEnter={() => setPausada(true)}
          onMouseLeave={() => setPausada(false)}
          onFocus={() => setPausada(true)}
          onBlur={(evento) => {
            // Sin el chequeo, mover el foco de un botón a otro dispara `blur`
            // primero y el conteo arrancaría de nuevo en medio de la lectura.
            if (!evento.currentTarget.contains(evento.relatedTarget as Node)) {
              setPausada(false);
            }
          }}
        >
          <Box
            className="vs-bienvenida"
            role="status"
            aria-live="polite"
            aria-label={`Bienvenido de vuelta, ${nombreCompleto}`}
            bg="surface"
            rounded="2xl"
            borderWidth="1px"
            borderColor="brand.emphasized"
            boxShadow="xl"
            overflow="hidden"
            style={{
              animation: `${saliendo ? "vs-bienvenida-salida" : "vs-bienvenida-entrada"} ${
                saliendo ? "220ms" : "520ms"
              } cubic-bezier(0.22, 1, 0.36, 1) both`,
            }}
            onAnimationEnd={(evento) => {
              if (evento.animationName === "vs-bienvenida-salida") onCerrar();
            }}
          >
            {/* ── Encabezado de marca ──────────────────────────────── */}
            <Box
              position="relative"
              overflow="hidden"
              px="5"
              pt="3.5"
              pb="4"
              color="white"
              bgGradient="to-br"
              gradientFrom="brand.500"
              gradientTo="brand.700"
            >
              {/* Huella decorativa que respira muy despacio. */}
              <Box
                aria-hidden="true"
                className="vs-bienvenida-brillo"
                position="absolute"
                right="-1.5rem"
                bottom="-1.75rem"
                color="white"
                opacity="0.4"
                style={{
                  animation:
                    "vs-bienvenida-brillo 7s ease-in-out infinite",
                }}
              >
                <PawPrint size={104} strokeWidth={1} />
              </Box>

              <Flex
                align="center"
                justify="space-between"
                gap="3"
                position="relative"
              >
                <Flex align="center" gap="2" minW={0}>
                  <Flex
                    align="center"
                    justify="center"
                    boxSize="7"
                    rounded="full"
                    bg="whiteAlpha.200"
                    flexShrink={0}
                  >
                    <Sparkles size={14} aria-hidden="true" />
                  </Flex>

                  <Text
                    fontSize="2xs"
                    fontWeight="bold"
                    letterSpacing="0.14em"
                    textTransform="uppercase"
                    color="whiteAlpha.900"
                    truncate
                  >
                    Bienvenido de vuelta
                  </Text>
                </Flex>

                <CloseButton
                  size="xs"
                  color="whiteAlpha.900"
                  _hover={{ bg: "whiteAlpha.200" }}
                  aria-label="Cerrar la bienvenida"
                  onClick={cerrar}
                />
              </Flex>

              <Text mt="2.5" fontSize="sm" color="whiteAlpha.800">
                {formatFechaLarga(fecha)}
              </Text>
            </Box>

            {/* ── Identidad ────────────────────────────────────────── */}
            <Flex px="5" pt="5" pb="4" gap="4" align="flex-start">
              <Box position="relative" flexShrink={0}>
                <Avatar
                  size="lg"
                  name={nombreCompleto}
                  src={usuario.fotoUrl ?? undefined}
                  bg="brand.600"
                  color="white"
                  fontWeight="bold"
                />

                {/* Punto verde: la sesión quedó abierta y validada. */}
                <Flex
                  aria-hidden="true"
                  position="absolute"
                  bottom="-1"
                  right="-1"
                  boxSize="5"
                  rounded="full"
                  bg="success.500"
                  borderWidth="2px"
                  borderColor="white"
                  align="center"
                  justify="center"
                >
                  <Check size={10} color="white" strokeWidth={3} />
                </Flex>
              </Box>

              <Box minW={0} flex="1">
                <Heading
                  as="h2"
                  fontSize="lg"
                  fontWeight="bold"
                  color="ink.900"
                  letterSpacing="-0.01em"
                  lineHeight="1.2"
                >
                  ¡Hola, {nombre}!
                </Heading>

                <Text fontSize="sm" color="ink.600" mt="1">
                  Qué bueno verte en{" "}
                  <chakra.span fontWeight="semibold" color="ink.800">
                    {nombreVeterinaria}
                  </chakra.span>
                  .
                </Text>

                <Flex mt="2.5" gap="1.5" flexWrap="wrap">
                  <Badge
                    colorPalette="brand"
                    variant="subtle"
                    size="sm"
                    textTransform="capitalize"
                  >
                    {usuario.rol.nombre}
                  </Badge>

                  {diasDePrueba !== null && (
                    <Badge colorPalette="warning" variant="subtle" size="sm">
                      Prueba ·{" "}
                      {diasDePrueba === 1
                        ? "queda 1 día"
                        : `quedan ${diasDePrueba} días`}
                    </Badge>
                  )}
                </Flex>
              </Box>
            </Flex>

            {/* ── Recordatorio breve ───────────────────────────────── */}
            <Box px="5" pb="4">
              <Flex
                gap="2.5"
                align="flex-start"
                bg="brand.subtle"
                borderWidth="1px"
                borderColor="brand.muted"
                rounded="lg"
                px="3"
                py="2.5"
              >
                <Box color="brand.fg" mt="0.5" flexShrink={0}>
                  <Lightbulb size={15} aria-hidden="true" />
                </Box>

                <Text fontSize="xs" color="brand.fg" lineHeight="1.5">
                  Tu agenda, el inventario y la caja están listos. Empezá por el
                  panel o por el módulo que necesites.
                </Text>
              </Flex>
            </Box>

            {/* ── Acciones y salida automática ─────────────────────── */}
            <Flex
              px="5"
              py="3.5"
              gap="3"
              align="center"
              justify="space-between"
              borderTopWidth="1px"
              borderColor="ink.100"
            >
              <Flex align="center" gap="1.5" color="ink.400" minW={0}>
                <Text fontSize="2xs" whiteSpace="nowrap">
                  Se cierra en {segundos} s
                </Text>
                <Kbd size="sm" color="ink.500" bg="ink.100">
                  Esc
                </Kbd>
              </Flex>

              <Button
                size="sm"
                colorPalette="brand"
                variant="solid"
                rounded="lg"
                onClick={cerrar}
              >
                Empezar
              </Button>
            </Flex>

            <ProgressRoot
              value={(restante / DURACION_MS) * 100}
              size="xs"
              colorPalette="brand"
            >
              <ProgressBar />
            </ProgressRoot>
          </Box>
        </Box>
      </Portal>
    </>
  );
}
