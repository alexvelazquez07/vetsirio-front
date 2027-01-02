import { useEffect, useState } from "react";
import {
  Box,
  Button,
  chakra,
  Container,
  Flex,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Check,
  Monitor,
  ShieldCheck,
  Sparkles,
  UserCog,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

import { useLogoVetSirio } from "@/features/auth/useLogoVetSirio";
import { CreditoSirio } from "@/components/layout/CreditoSirio";
import capturaSistema from "@/assets/img/agenda.png";
import { GRUPOS_INFO, type ModuloInfo } from "./informacion.contenido";

const COLOR_FONDO_HERO =
  "radial-gradient(circle at 80% 25%, color-mix(in srgb, var(--chakra-colors-brand-500) 28%, transparent) 0%, transparent 48%), linear-gradient(155deg, var(--chakra-colors-noche-950, #0A111C) 0%, #0D1726 52%, var(--chakra-colors-noche-950, #0A111C) 100%)";

const BENEFICIOS: {
  icono: LucideIcon;
  titulo: string;
  texto: string;
  badge: string;
}[] = [
  {
    icono: ShieldCheck,
    titulo: "Datos aislados por veterinaria",
    texto:
      "Cada clínica ve únicamente su propia información, separada de las demás.",
    badge: "Seguridad",
  },
  {
    icono: UserCog,
    titulo: "Roles y permisos",
    texto:
      "Cada integrante del equipo accede solo a las secciones que le corresponden.",
    badge: "Equipo",
  },
  {
    icono: Bell,
    titulo: "Notificaciones internas",
    texto:
      "Avisos y recordatorios reunidos en la campanita de la barra superior.",
    badge: "En tiempo real",
  },
  {
    icono: Sparkles,
    titulo: "A tu medida",
    texto:
      "Logo, color de marca y formato de impresión configurables para tu negocio.",
    badge: "Personalizable",
  },
];

const PUNTOS_HERO = [
  "Historia clínica",
  "Agenda y turnos",
  "Inventario y lotes",
  "Caja y facturación",
  "Reportes",
];

/**
 * Pantalla pública "Más información" con portada oscura innovadora,
 * monitor en perspectiva mostrando el sistema VetSirio y recorrido por módulos.
 */
export function InformacionPage() {
  const logo = useLogoVetSirio();
  const [grupoActivo, setGrupoActivo] = useState<string>("todos");

  const gruposFiltrados =
    grupoActivo === "todos"
      ? GRUPOS_INFO
      : GRUPOS_INFO.filter((g) => g.id === grupoActivo);

  return (
    <Flex minH="100dvh" direction="column" bg="ink.50">
      {/* Barra superior */}
      <Box
        as="header"
        position="sticky"
        top="0"
        zIndex="30"
        bg="surface"
        backdropFilter="blur(12px)"
        borderBottomWidth="1px"
        borderColor="ink.200"
      >
        <Container maxW="7xl" px={{ base: "4", md: "6" }} py="3">
          <Flex align="center" justify="space-between" gap="4">
            <Link to="/login" aria-label="Volver al inicio de sesión">
              <Flex
                align="center"
                gap="2"
                color="ink.600"
                _hover={{ color: "ink.900" }}
                transition="color 0.15s ease"
              >
                <ArrowLeft size={18} />
                <Text
                  fontSize="sm"
                  fontWeight="medium"
                  display={{ base: "none", sm: "block" }}
                >
                  Volver al inicio de sesión
                </Text>
                <Text
                  fontSize="sm"
                  fontWeight="medium"
                  display={{ base: "block", sm: "none" }}
                >
                  Volver
                </Text>
              </Flex>
            </Link>

            <chakra.img
              src={logo}
              alt="VetSirio"
              h={{ base: "8", md: "10" }}
              w="auto"
              draggable={false}
              userSelect="none"
            />

            <Flex align="center" gap="2" flexShrink={0}>
              <Button
                asChild
                variant="ghost"
                size="sm"
                display={{ base: "none", md: "inline-flex" }}
                color="ink.700"
                _hover={{ bg: "ink.100" }}
              >
                <Link to="/registro">Crear cuenta</Link>
              </Button>
              <Button
                asChild
                size="sm"
                bg="brand.500"
                color="white"
                fontWeight="semibold"
                borderRadius="lg"
                _hover={{ bg: "brand.600" }}
              >
                <Link to="/login">Iniciar sesión</Link>
              </Button>
            </Flex>
          </Flex>
        </Container>
      </Box>

      <Box as="main" flex="1">
        <Hero />

        <Box py={{ base: "14", md: "20" }}>
          <Container maxW="7xl" px={{ base: "4", md: "6" }}>
            {/* Encabezado de módulos + filtros rápidos */}
            <Box id="modulos" scrollMarginTop="5.5rem">
              <Flex
                direction={{ base: "column", lg: "row" }}
                justify="space-between"
                align={{ base: "flex-start", lg: "flex-end" }}
                gap="6"
              >
                <Box maxW="3xl">
                  <Text
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    letterSpacing="0.14em"
                    color="brand.fg"
                    mb="2.5"
                  >
                    Módulos y menús
                  </Text>
                  <Heading
                    as="h2"
                    fontSize={{ base: "2xl", md: "4xl" }}
                    fontWeight="bold"
                    color="ink.900"
                    letterSpacing="-0.025em"
                  >
                    Todo VetSirio en un vistazo
                  </Heading>
                  <Text
                    mt="3"
                    fontSize={{ base: "md", md: "lg" }}
                    color="ink.600"
                    lineHeight="1.6"
                  >
                    Módulos pensados para tu día a día. Explorá los menús que
                    encontrás al ingresar y cómo agilizan la operación de tu
                    clínica.
                  </Text>
                </Box>

                {/* Filtros interactivos por grupo */}
                <Flex wrap="wrap" gap="2">
                  <Button
                    size="xs"
                    h="8"
                    px="3.5"
                    borderRadius="full"
                    variant={grupoActivo === "todos" ? "solid" : "outline"}
                    bg={grupoActivo === "todos" ? "brand.500" : "surface"}
                    color={grupoActivo === "todos" ? "white" : "ink.700"}
                    borderColor="ink.200"
                    _hover={{
                      bg: grupoActivo === "todos" ? "brand.600" : "brand.subtle",
                      color: grupoActivo === "todos" ? "white" : "brand.fg",
                    }}
                    onClick={() => setGrupoActivo("todos")}
                  >
                    Todos ({GRUPOS_INFO.length})
                  </Button>

                  {GRUPOS_INFO.map((grupo) => {
                    const activo = grupoActivo === grupo.id;
                    return (
                      <Button
                        key={grupo.id}
                        size="xs"
                        h="8"
                        px="3.5"
                        borderRadius="full"
                        variant={activo ? "solid" : "outline"}
                        bg={activo ? "brand.500" : "surface"}
                        color={activo ? "white" : "ink.700"}
                        borderColor={activo ? "brand.500" : "ink.200"}
                        _hover={{
                          bg: activo ? "brand.600" : "brand.subtle",
                          color: activo ? "white" : "brand.fg",
                        }}
                        onClick={() => setGrupoActivo(grupo.id)}
                      >
                        {grupo.etiqueta}
                      </Button>
                    );
                  })}
                </Flex>
              </Flex>
            </Box>

            {/* Grupos y tarjetas de módulos */}
            <Box mt={{ base: "10", md: "12" }}>
              {gruposFiltrados.map((grupo) => {
                const IconoGrupo = grupo.icono;

                return (
                  <Box
                    key={grupo.id}
                    id={`grupo-${grupo.id}`}
                    scrollMarginTop="5.5rem"
                    mb={{ base: "12", md: "16" }}
                  >
                    <Flex align="center" gap="3" mb="4">
                      <Flex
                        align="center"
                        justify="center"
                        w="10"
                        h="10"
                        borderRadius="xl"
                        bg="brand.subtle"
                        color="brand.fg"
                        flexShrink={0}
                      >
                        <IconoGrupo size={19} />
                      </Flex>
                      <Heading
                        as="h3"
                        fontSize={{ base: "lg", md: "xl" }}
                        fontWeight="bold"
                        color="ink.900"
                        letterSpacing="-0.015em"
                      >
                        {grupo.etiqueta}
                      </Heading>
                      <Box flex="1" h="1px" bg="ink.200" />
                      <Text
                        fontSize="xs"
                        color="ink.600"
                        bg="surface"
                        borderWidth="1px"
                        borderColor="ink.200"
                        px="2.5"
                        py="1"
                        borderRadius="full"
                        fontWeight="semibold"
                        flexShrink={0}
                      >
                        {grupo.modulos.length}{" "}
                        {grupo.modulos.length === 1 ? "módulo" : "módulos"}
                      </Text>
                    </Flex>

                    <SimpleGrid
                      columns={{ base: 1, xl: 2 }}
                      gap={{ base: "4", md: "5" }}
                    >
                      {grupo.modulos.map((modulo) => (
                        <TarjetaModulo key={modulo.nombre} modulo={modulo} />
                      ))}
                    </SimpleGrid>
                  </Box>
                );
              })}
            </Box>

            {/* Beneficios clave */}
            <Box mt={{ base: "6", md: "10" }}>
              <Heading
                as="h2"
                fontSize={{ base: "xl", md: "3xl" }}
                fontWeight="bold"
                color="ink.900"
                letterSpacing="-0.02em"
              >
                Pensado para tu veterinaria
              </Heading>
              <Text
                mt="2"
                fontSize={{ base: "sm", md: "md" }}
                color="ink.600"
                maxW="2xl"
              >
                Además de los módulos operativos, VetSirio protege tus datos y
                se adapta al ritmo de tu equipo.
              </Text>

              <SimpleGrid
                columns={{ base: 1, sm: 2, lg: 4 }}
                gap="4"
                mt="6"
              >
                {BENEFICIOS.map((beneficio) => {
                  const Icono = beneficio.icono;

                  return (
                    <Box
                      key={beneficio.titulo}
                      bg="surface"
                      borderRadius="2xl"
                      borderWidth="1px"
                      borderColor="ink.200"
                      boxShadow="sm"
                      p="5"
                      transition="all 0.2s ease"
                      _hover={{
                        transform: "translateY(-3px)",
                        boxShadow: "md",
                        borderColor: "brand.300",
                      }}
                    >
                      <Flex align="center" justify="space-between" mb="4">
                        <Flex
                          align="center"
                          justify="center"
                          w="10"
                          h="10"
                          borderRadius="xl"
                          bg="brand.subtle"
                          color="brand.fg"
                        >
                          <Icono size={19} />
                        </Flex>
                        <Text
                          fontSize="2xs"
                          fontWeight="bold"
                          textTransform="uppercase"
                          letterSpacing="0.08em"
                          color="brand.fg"
                          bg="brand.subtle"
                          px="2.5"
                          py="1"
                          borderRadius="full"
                        >
                          {beneficio.badge}
                        </Text>
                      </Flex>

                      <Heading
                        as="h3"
                        fontSize="md"
                        fontWeight="bold"
                        color="ink.900"
                      >
                        {beneficio.titulo}
                      </Heading>
                      <Text
                        mt="1.5"
                        fontSize="sm"
                        color="ink.600"
                        lineHeight="1.55"
                      >
                        {beneficio.texto}
                      </Text>
                    </Box>
                  );
                })}
              </SimpleGrid>
            </Box>

            {/* CTA final */}
            <Box
              mt={{ base: "14", md: "20" }}
              borderRadius="3xl"
              overflow="hidden"
              position="relative"
              px={{ base: "6", md: "12" }}
              py={{ base: "12", md: "14" }}
              textAlign="center"
              style={{ background: COLOR_FONDO_HERO }}
            >
              <Box
                aria-hidden="true"
                position="absolute"
                top="-45%"
                left="50%"
                transform="translateX(-50%)"
                w="32rem"
                h="32rem"
                borderRadius="full"
                bg="brand.500"
                opacity="0.22"
                filter="blur(95px)"
                pointerEvents="none"
              />

              <Box position="relative">
                <Heading
                  as="h2"
                  fontSize={{ base: "2xl", md: "4xl" }}
                  fontWeight="semibold"
                  color="white"
                  letterSpacing="-0.025em"
                >
                  ¿Listo para ordenar tu veterinaria?
                </Heading>
                <Text
                  mt="3"
                  color="noche.200"
                  fontSize={{ base: "sm", md: "lg" }}
                  maxW="2xl"
                  mx="auto"
                  lineHeight="1.6"
                >
                  Ingresá a tu cuenta o creá tu veterinaria y empezá tu período
                  de prueba gratuito.
                </Text>
                <Flex justify="center" gap="3" mt="7" wrap="wrap">
                  <Button
                    asChild
                    h="11"
                    px="5"
                    gap="2"
                    bg="brand.500"
                    color="white"
                    fontWeight="semibold"
                    borderRadius="xl"
                    _hover={{ bg: "brand.400" }}
                    _active={{ bg: "brand.600" }}
                  >
                    <Link to="/login">
                      <ArrowLeft size={17} />
                      Volver al inicio de sesión
                    </Link>
                  </Button>
                  <Button
                    asChild
                    h="11"
                    px="5"
                    variant="outline"
                    borderColor="whiteAlpha.400"
                    color="white"
                    fontWeight="semibold"
                    borderRadius="xl"
                    _hover={{ bg: "whiteAlpha.200" }}
                  >
                    <Link to="/registro">
                      Registrá tu veterinaria
                      <ArrowRight size={17} />
                    </Link>
                  </Button>
                </Flex>
              </Box>
            </Box>
          </Container>
        </Box>
      </Box>

      {/* Footer */}
      <BotonVolverArriba />

      <Box
        as="footer"
        borderTopWidth="1px"
        borderColor="ink.200"
        bg="surface"
        py="6"
      >
        <Container maxW="7xl" px={{ base: "4", md: "6" }}>
          <Flex
            direction={{ base: "column", md: "row" }}
            align="center"
            justify={{ base: "center", md: "space-between" }}
            gap={{ base: "4", md: "6" }}
            textAlign={{ base: "center", md: "left" }}
          >
            <Text
              fontSize="xs"
              color="ink.500"
              flex={{ md: "1" }}
              textAlign={{ base: "center", md: "left" }}
            >
              <chakra.span fontWeight="semibold" color="ink.700">
                VetSirio
              </chakra.span>{" "}
              — Gestión veterinaria para tu clínica.
            </Text>

            <CreditoSirio />

            <Flex justify={{ base: "center", md: "flex-end" }} flex={{ md: "1" }}>
              <Link to="/login">
                <Text
                  fontSize="xs"
                  color="brand.fg"
                  fontWeight="semibold"
                  _hover={{ textDecoration: "underline" }}
                >
                  Volver al inicio de sesión
                </Text>
              </Link>
            </Flex>
          </Flex>
        </Container>
      </Box>
    </Flex>
  );
}

/**
 * Botón flotante que aparece al bajar y devuelve la página al inicio.
 *
 * Queda siempre montado para animar la entrada y la salida con una transición
 * de opacidad y desplazamiento. Mientras está oculto sale del orden de
 * tabulación para no atrapar el foco del teclado.
 */
function BotonVolverArriba() {
  const [visible, setVisible] = useState(() => window.scrollY > 520);

  useEffect(() => {
    const alDesplazar = () => setVisible(window.scrollY > 520);

    window.addEventListener("scroll", alDesplazar, { passive: true });
    return () => window.removeEventListener("scroll", alDesplazar);
  }, []);

  function volverArriba() {
    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reducirMovimiento ? "auto" : "smooth",
    });
  }

  return (
    <Box
      position="fixed"
      right={{ base: "4", md: "8" }}
      bottom={{ base: "4", md: "8" }}
      zIndex="40"
      opacity={visible ? 1 : 0}
      transform={
        visible ? "translateY(0) scale(1)" : "translateY(12px) scale(0.94)"
      }
      transition="opacity 220ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1)"
      pointerEvents={visible ? "auto" : "none"}
      aria-hidden={!visible}
    >
      <Button
        type="button"
        onClick={volverArriba}
        tabIndex={visible ? 0 : -1}
        aria-label="Volver arriba"
        title="Volver arriba"
        w="12"
        h="12"
        p="0"
        borderRadius="full"
        bg="brand.500"
        color="white"
        boxShadow="xl"
        transition="background 180ms ease, transform 180ms ease, box-shadow 180ms ease"
        _hover={{
          bg: "brand.400",
          transform: "translateY(-2px)",
          boxShadow: "0 18px 30px -10px rgb(13 158 135 / 0.55)",
        }}
        _active={{ bg: "brand.600", transform: "translateY(0)" }}
        _focusVisible={{
          outline: "none",
          boxShadow: "focus",
        }}
      >
        <ArrowUp size={21} />
      </Button>
    </Box>
  );
}

/**
 * Portada oscura con mensaje principal, accesos y un monitor de escritorio
 * mostrando en primer plano visual la interfaz de VetSirio.
 */
function Hero() {
  return (
    <Box
      position="relative"
      overflow="hidden"
      style={{ background: COLOR_FONDO_HERO }}
    >
      {/* Glow ambiental */}
      <Box
        aria-hidden="true"
        position="absolute"
        top="-20%"
        right="-8%"
        w="38rem"
        h="38rem"
        borderRadius="full"
        bg="brand.500"
        opacity="0.22"
        filter="blur(110px)"
        pointerEvents="none"
      />

      {/* Grilla sutil de fondo */}
      <Box
        aria-hidden="true"
        position="absolute"
        inset="0"
        opacity="0.08"
        pointerEvents="none"
        backgroundImage={`linear-gradient(#fff 1px, transparent 1px),
                          linear-gradient(90deg, #fff 1px, transparent 1px)`}
        backgroundSize="56px 56px"
        maskImage="radial-gradient(ellipse 80% 70% at 50% 45%, black 30%, transparent 100%)"
        WebkitMaskImage="radial-gradient(ellipse 80% 70% at 50% 45%, black 30%, transparent 100%)"
      />

      <Container
        maxW="7xl"
        px={{ base: "4", md: "6" }}
        py={{ base: "12", md: "16", lg: "20" }}
        position="relative"
      >
        <SimpleGrid
          columns={{ base: 1, lg: 12 }}
          gap={{ base: "10", lg: "8" }}
          alignItems="center"
        >
          {/* Columna izquierda: copy y CTAs */}
          <Box gridColumn={{ lg: "span 6" }}>
            <Flex
              display="inline-flex"
              align="center"
              gap="2"
              px="3"
              py="1"
              mb="5"
              borderRadius="full"
              bg="whiteAlpha.100"
              borderWidth="1px"
              borderColor="whiteAlpha.200"
            >
              <Monitor size={14} color="var(--chakra-colors-brand-300)" />
              <Text
                fontSize="xs"
                fontWeight="bold"
                textTransform="uppercase"
                letterSpacing="0.14em"
                color="brand.300"
              >
                Gestión veterinaria integral
              </Text>
            </Flex>

            <Heading
              as="h1"
              fontSize={{ base: "3xl", sm: "4xl", md: "5xl" }}
              fontWeight="semibold"
              color="white"
              lineHeight="1.08"
              letterSpacing="-0.03em"
            >
              Menos papeles, más tiempo para tus pacientes
            </Heading>

            <Text
              mt="5"
              fontSize={{ base: "md", md: "lg" }}
              color="noche.200"
              lineHeight="1.65"
              maxW="2xl"
            >
              VetSirio centraliza tu clínica, ordena agenda y turnos, agiliza
              historias clínicas y te da control claro de inventario y
              finanzas cada día.
            </Text>

            <Flex mt="7" gap="3" wrap="wrap">
              <Button
                asChild
                h="12"
                px="5"
                gap="2"
                bg="brand.500"
                color="white"
                fontWeight="semibold"
                borderRadius="xl"
                _hover={{ bg: "brand.400" }}
                _active={{ bg: "brand.600" }}
              >
                <Link to="/login">
                  <ArrowLeft size={18} />
                  Volver al inicio de sesión
                </Link>
              </Button>
              <Button
                asChild
                h="12"
                px="5"
                gap="2"
                variant="outline"
                borderColor="whiteAlpha.400"
                color="white"
                fontWeight="semibold"
                borderRadius="xl"
                _hover={{ bg: "whiteAlpha.200" }}
              >
                <a href="#modulos">
                  Ver todos los módulos
                  <ArrowRight size={18} />
                </a>
              </Button>
            </Flex>

            <Flex wrap="wrap" gap="2" mt="7">
              {PUNTOS_HERO.map((punto) => (
                <Flex
                  key={punto}
                  align="center"
                  gap="1.5"
                  px="3"
                  py="1.5"
                  borderRadius="full"
                  bg="whiteAlpha.100"
                  borderWidth="1px"
                  borderColor="whiteAlpha.200"
                >
                  <Check size={13} color="var(--chakra-colors-brand-300)" />
                  <Text fontSize="xs" fontWeight="medium" color="noche.100">
                    {punto}
                  </Text>
                </Flex>
              ))}
            </Flex>
          </Box>

          {/* Columna derecha: Dispositivo (Pantalla de monitor con captura del sistema) */}
          <Box gridColumn={{ lg: "span 6" }} position="relative">
            {/* Halo luminoso detrás de la pantalla */}
            <Box
              aria-hidden="true"
              position="absolute"
              inset="-6%"
              borderRadius="3xl"
              bg="brand.500"
              opacity="0.16"
              filter="blur(40px)"
              pointerEvents="none"
            />

            <Box position="relative">
              {/* Marco de pantalla / monitor */}
              <Box
                bg="#111827"
                borderRadius="2xl"
                p={{ base: "2", sm: "3" }}
                borderWidth="2px"
                borderColor="whiteAlpha.300"
                boxShadow="0 28px 70px rgba(0, 0, 0, 0.55)"
              >
                {/* Barra superior tipo monitor / ventana */}
                <Flex
                  align="center"
                  justify="space-between"
                  px="3"
                  pb="2"
                  pt="0.5"
                >
                  <Flex align="center" gap="1.5">
                    <Box w="2.5" h="2.5" borderRadius="full" bg="#EF4444" />
                    <Box w="2.5" h="2.5" borderRadius="full" bg="#F59E0B" />
                    <Box w="2.5" h="2.5" borderRadius="full" bg="#10B981" />
                  </Flex>
                  <Text
                    fontSize="2xs"
                    color="noche.300"
                    fontWeight="medium"
                    letterSpacing="0.04em"
                  >
                    VetSirio · Agenda y Gestión
                  </Text>
                  <Box w="8" />
                </Flex>

                {/* Imagen del sistema */}
                <Box
                  borderRadius="lg"
                  overflow="hidden"
                  borderWidth="1px"
                  borderColor="whiteAlpha.100"
                  bg="white"
                >
                  <chakra.img
                    src={capturaSistema}
                    alt="Vista del módulo Agenda en el sistema VetSirio"
                    w="full"
                    h="auto"
                    display="block"
                    draggable={false}
                  />
                </Box>
              </Box>

              {/* Base y soporte del monitor */}
              <Flex direction="column" align="center" aria-hidden="true">
                <Box
                  w={{ base: "16", sm: "24" }}
                  h={{ base: "6", sm: "8" }}
                  bgGradient="linear(to-b, #475569, #1E293B)"
                />
                <Box
                  w={{ base: "28", sm: "44" }}
                  h="2.5"
                  borderRadius="full"
                  bgGradient="linear(to-b, #64748B, #334155)"
                  boxShadow="0 6px 16px rgba(0,0,0,0.45)"
                />
              </Flex>
            </Box>
          </Box>
        </SimpleGrid>
      </Container>
    </Box>
  );
}

/** Tarjeta de un módulo con hover sutil y listas de funcionalidades y ventajas. */
function TarjetaModulo({ modulo }: { modulo: ModuloInfo }) {
  const Icono = modulo.icono;

  return (
    <Flex
      direction="column"
      bg="surface"
      borderRadius="2xl"
      borderWidth="1px"
      borderColor="ink.200"
      boxShadow="sm"
      p={{ base: "5", md: "6" }}
      h="full"
      transition="all 0.2s ease"
      _hover={{
        transform: "translateY(-2px)",
        boxShadow: "md",
        borderColor: "brand.300",
      }}
    >
      <Flex align="flex-start" gap="3.5">
        <Flex
          align="center"
          justify="center"
          w="11"
          h="11"
          borderRadius="xl"
          bg="brand.subtle"
          color="brand.fg"
          flexShrink={0}
        >
          <Icono size={20} />
        </Flex>
        <Box minW={0}>
          <Heading
            as="h4"
            fontSize="md"
            fontWeight="bold"
            color="ink.900"
            letterSpacing="-0.01em"
          >
            {modulo.nombre}
          </Heading>
          <Text mt="1.5" fontSize="sm" color="ink.600" lineHeight="1.55">
            {modulo.descripcion}
          </Text>
        </Box>
      </Flex>

      <SimpleGrid
        columns={{ base: 1, sm: 2 }}
        gap="5"
        mt="5"
        pt="5"
        borderTopWidth="1px"
        borderColor="ink.100"
        flex="1"
        alignItems="start"
      >
        <ListaItems titulo="Qué puedes hacer" items={modulo.quePuedesHacer} />
        <ListaItems
          titulo="Por qué te conviene"
          items={modulo.porQueTeConviene}
        />
      </SimpleGrid>
    </Flex>
  );
}

function ListaItems({ titulo, items }: { titulo: string; items: string[] }) {
  return (
    <Box>
      <Text
        fontSize="xs"
        fontWeight="bold"
        textTransform="uppercase"
        letterSpacing="0.08em"
        color="brand.fg"
        mb="2.5"
      >
        {titulo}
      </Text>
      <Stack as="ul" gap="2" listStyleType="none" p="0" m="0">
        {items.map((item) => (
          <Flex as="li" key={item} align="flex-start" gap="2">
            <Flex
              align="center"
              justify="center"
              w="4"
              h="4"
              mt="0.5"
              borderRadius="full"
              bg="brand.subtle"
              color="brand.fg"
              flexShrink={0}
            >
              <Check size={11} strokeWidth={3} />
            </Flex>
            <Text fontSize="sm" color="ink.700" lineHeight="1.5">
              {item}
            </Text>
          </Flex>
        ))}
      </Stack>
    </Box>
  );
}