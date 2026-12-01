import {
  Avatar,
  Badge,
  Box,
  Flex,
  Text,
  chakra,
} from "@chakra-ui/react";
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  ImageOff,
  Maximize2,
  MoveHorizontal,
  Scissors,
} from "lucide-react";
import { Fragment, useState, type CSSProperties } from "react";

import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { urlDeArchivo } from "@/services/api";
import type { EstadoGrooming } from "@/types/dominio";
import {
  colorEstadoGrooming,
  etiquetaEstadoGrooming,
} from "./grooming.service";

/* ───────────────────────────────── Animaciones ───────────────────────────────── */

/**
 * Keyframes del módulo de grooming. Son sólo transform/opacity/box-shadow, así
 * que no pesan nada. Con "reducir movimiento" activado quedan estáticas.
 */
const CSS_GROOMING = `
@keyframes vs-gr-entrada {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes vs-gr-pop {
  0%   { transform: scale(.6); }
  60%  { transform: scale(1.14); }
  100% { transform: scale(1); }
}
@keyframes vs-gr-pulso {
  0%   { box-shadow: 0 0 0 0 var(--vs-gr-halo, rgba(0,0,0,.2)); }
  70%  { box-shadow: 0 0 0 10px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}
@keyframes vs-gr-latir {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: .45; transform: scale(.7); }
}
@keyframes vs-gr-brillo {
  from { background-position: 200% 0; }
  to   { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .vs-gr-anim { animation: none !important; transition: none !important; }
}
`;

export function EstilosGrooming() {
  return <style>{CSS_GROOMING}</style>;
}

/** Entrada escalonada: cada elemento aparece un poco después del anterior. */
export function animEntrada(indice = 0): CSSProperties {
  return {
    animation: `vs-gr-entrada 460ms cubic-bezier(0.22, 1, 0.36, 1) ${indice * 70}ms both`,
  };
}

/* ───────────────────────────────── Paciente ───────────────────────────────── */

export function AvatarPaciente({ nombre }: { nombre: string }) {
  return (
    <Avatar.Root size="sm" colorPalette="brand" flexShrink={0}>
      <Avatar.Fallback name={nombre} />
    </Avatar.Root>
  );
}

/* ───────────────────────────────── Estado ───────────────────────────────── */

const PASOS = [
  { valor: "pendiente", icono: Clock, color: "orange" },
  { valor: "en_proceso", icono: Scissors, color: "blue" },
  { valor: "finalizada", icono: CheckCircle2, color: "green" },
] as const;

/** Chip de estado con un puntito; en proceso "late" para indicar actividad. */
export function EstadoBadge({ estado }: { estado: EstadoGrooming }) {
  return (
    <Badge
      colorPalette={colorEstadoGrooming(estado)}
      variant="subtle"
      size="sm"
      whiteSpace="nowrap"
      gap="1.5"
    >
      <Box
        className="vs-gr-anim"
        w="1.5"
        h="1.5"
        borderRadius="full"
        bg="currentColor"
        style={
          estado === "en_proceso"
            ? { animation: "vs-gr-latir 1.4s ease-in-out infinite" }
            : undefined
        }
      />
      {etiquetaEstadoGrooming(estado)}
    </Badge>
  );
}

/**
 * Flujo de la sesión: Pendiente → En proceso → Finalizada.
 *
 * Cada paso se completa con una animación y la línea que los une se rellena.
 * Con `onElegir` los pasos son seleccionables (formulario); sin él es sólo
 * informativo (ficha). La cancelación no es un paso: es una salida del flujo.
 */
export function FlujoEstado({
  estado,
  onElegir,
  deshabilitado = false,
  compacto = false,
  permitirCancelar = false,
}: {
  estado: EstadoGrooming;
  onElegir?: (estado: EstadoGrooming) => void;
  deshabilitado?: boolean;
  compacto?: boolean;
  permitirCancelar?: boolean;
}) {
  const cancelada = estado === "cancelada";
  const indice = PASOS.findIndex((paso) => paso.valor === estado);
  const interactivo = Boolean(onElegir) && !deshabilitado;
  const lado = compacto ? "8" : "10";
  const mitadLado = compacto ? "1rem" : "1.25rem";

  return (
    <Box w="full">
      <Flex
        align="flex-start"
        role={onElegir ? "radiogroup" : "list"}
        aria-label="Estado de la sesión"
      >
        {PASOS.map((paso, i) => {
          const completado =
            !cancelada &&
            indice >= 0 &&
            (i < indice || (indice === PASOS.length - 1 && i === indice));
          const activo = !cancelada && i === indice && !completado;
          const Icono = paso.icono;
          const color = paso.color;

          const animacion = completado
            ? "vs-gr-pop 380ms cubic-bezier(0.34, 1.56, 0.64, 1) both"
            : activo
              ? "vs-gr-pop 380ms cubic-bezier(0.34, 1.56, 0.64, 1) both, vs-gr-pulso 2s ease-out 450ms infinite"
              : undefined;

          return (
            <Fragment key={paso.valor}>
              <Flex
                direction="column"
                align="center"
                gap="1.5"
                flexShrink={0}
                w={compacto ? "4.5rem" : "5.5rem"}
              >
                <chakra.button
                  type="button"
                  role={onElegir ? "radio" : "listitem"}
                  aria-checked={onElegir ? estado === paso.valor : undefined}
                  aria-current={activo ? "step" : undefined}
                  aria-label={etiquetaEstadoGrooming(paso.valor)}
                  disabled={!interactivo}
                  onClick={() => onElegir?.(paso.valor)}
                  borderRadius="full"
                  cursor={interactivo ? "pointer" : "default"}
                  _focusVisible={{
                    outline: "2px solid",
                    outlineColor: "brand.500",
                    outlineOffset: "3px",
                  }}
                  _hover={interactivo ? { transform: "scale(1.06)" } : undefined}
                  transition="transform 150ms ease"
                >
                  <Flex
                    key={`${paso.valor}-${completado ? "c" : activo ? "a" : "p"}`}
                    className="vs-gr-anim"
                    w={lado}
                    h={lado}
                    align="center"
                    justify="center"
                    borderRadius="full"
                    borderWidth="2px"
                    borderColor={completado || activo ? `${color}.500` : "ink.200"}
                    bg={completado ? `${color}.500` : activo ? "white" : "ink.50"}
                    color={
                      completado ? "white" : activo ? `${color}.600` : "ink.400"
                    }
                    transition="background 250ms ease, border-color 250ms ease, color 250ms ease"
                    style={
                      {
                        animation: animacion,
                        "--vs-gr-halo": `color-mix(in srgb, var(--chakra-colors-${color}-500) 40%, transparent)`,
                      } as CSSProperties
                    }
                  >
                    {completado ? (
                      <Check size={compacto ? 15 : 18} strokeWidth={3} />
                    ) : (
                      <Icono size={compacto ? 14 : 17} />
                    )}
                  </Flex>
                </chakra.button>

                <Text
                  fontSize={compacto ? "2xs" : "xs"}
                  fontWeight={completado || activo ? "semibold" : "medium"}
                  color={completado || activo ? "ink.900" : "ink.500"}
                  textAlign="center"
                  lineHeight="1.2"
                >
                  {etiquetaEstadoGrooming(paso.valor)}
                </Text>
              </Flex>

              {i < PASOS.length - 1 && (
                <Box
                  flex="1"
                  h="2px"
                  mx="0.5"
                  borderRadius="full"
                  bg="ink.200"
                  overflow="hidden"
                  style={{ marginTop: `calc(${mitadLado} - 1px)` }}
                  aria-hidden="true"
                >
                  <Box
                    className="vs-gr-anim"
                    h="full"
                    bg={`${color}.500`}
                    style={{
                      transformOrigin: "left center",
                      transform: i < indice && !cancelada ? "scaleX(1)" : "scaleX(0)",
                      transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  />
                </Box>
              )}
            </Fragment>
          );
        })}
      </Flex>

      {cancelada && !onElegir && (
        <Flex
          align="center"
          justify="center"
          gap="2"
          mt="3"
          px="3"
          py="2"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="red.200"
          bg="red.50"
          color="red.700"
          fontSize="sm"
          fontWeight="medium"
        >
          <Ban size={15} /> Esta sesión fue cancelada
        </Flex>
      )}

      {permitirCancelar && onElegir && (
        <Flex justify="center" mt="3">
          <chakra.button
            type="button"
            role="radio"
            aria-checked={cancelada}
            disabled={!interactivo}
            onClick={() => onElegir("cancelada")}
            display="inline-flex"
            alignItems="center"
            gap="1.5"
            px="3"
            py="1"
            borderRadius="full"
            borderWidth="1px"
            fontSize="xs"
            fontWeight="medium"
            borderColor={cancelada ? "red.400" : "ink.200"}
            bg={cancelada ? "red.50" : "white"}
            color={cancelada ? "red.700" : "ink.600"}
            cursor={interactivo ? "pointer" : "default"}
            transition="all 150ms ease"
            _hover={interactivo ? { borderColor: "red.300", color: "red.700" } : undefined}
          >
            <Ban size={13} /> Cancelada
          </chakra.button>
        </Flex>
      )}
    </Box>
  );
}

/* ───────────────────────────────── Fotos ───────────────────────────────── */

function fondoDifuminado(src: string): CSSProperties {
  return {
    backgroundImage: `url("${src.replace(/"/g, "%22")}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    filter: "blur(22px) saturate(1.15)",
    opacity: 0.55,
  };
}

type EstadoCarga = "cargando" | "listo" | "error";

function MarcoInterno({
  src,
  alt,
  etiqueta,
  aspecto,
  onAbrir,
  textoVacio,
}: {
  src: string;
  alt: string;
  etiqueta?: string;
  aspecto: string;
  onAbrir?: () => void;
  textoVacio: string;
}) {
  const [carga, setCarga] = useState<EstadoCarga>("cargando");
  const vacio = !src;
  const fallo = !vacio && carga === "error";

  return (
    <Box
      position="relative"
      w="full"
      overflow="hidden"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="ink.200"
      bg="ink.100"
      style={{ aspectRatio: aspecto }}
    >
      {/*
        La foto se muestra completa (contain) sobre una copia difuminada de sí
        misma: sin recortes ni barras vacías, sea apaisada, vertical o cuadrada.
      */}
      {!vacio && !fallo && (
        <>
          <Box
            aria-hidden="true"
            position="absolute"
            inset="-10%"
            style={fondoDifuminado(src)}
          />
          <chakra.img
            src={src}
            alt={alt}
            position="absolute"
            inset="0"
            w="full"
            h="full"
            objectFit="contain"
            loading="lazy"
            decoding="async"
            onLoad={() => setCarga("listo")}
            onError={() => setCarga("error")}
            style={{
              opacity: carga === "listo" ? 1 : 0,
              transition: "opacity 320ms ease",
            }}
          />
        </>
      )}

      {!vacio && carga === "cargando" && (
        <Box
          className="vs-gr-anim"
          aria-hidden="true"
          position="absolute"
          inset="0"
          style={{
            backgroundImage:
              "linear-gradient(110deg, transparent 30%, rgba(255,255,255,.65) 50%, transparent 70%)",
            backgroundSize: "200% 100%",
            animation: "vs-gr-brillo 1.3s linear infinite",
          }}
        />
      )}

      {(vacio || fallo) && (
        <Flex
          position="absolute"
          inset="0"
          direction="column"
          align="center"
          justify="center"
          gap="1.5"
          color="ink.400"
          textAlign="center"
          px="3"
        >
          <ImageOff size={24} />
          <Text fontSize="xs">
            {fallo ? "No se pudo cargar la imagen" : textoVacio}
          </Text>
        </Flex>
      )}

      {etiqueta && (
        <Badge
          position="absolute"
          top="2"
          left="2"
          bg="blackAlpha.700"
          color="white"
          size="sm"
          pointerEvents="none"
        >
          {etiqueta}
        </Badge>
      )}

      {onAbrir && !vacio && !fallo && carga === "listo" && (
        <chakra.button
          type="button"
          onClick={onAbrir}
          aria-label={`Ampliar ${alt}`}
          position="absolute"
          inset="0"
          display="flex"
          alignItems="center"
          justifyContent="center"
          color="white"
          bg="blackAlpha.400"
          opacity="0"
          cursor="zoom-in"
          transition="opacity 180ms ease"
          _hover={{ opacity: 1 }}
          _focusVisible={{ opacity: 1 }}
        >
          <Maximize2 size={22} />
        </chakra.button>
      )}
    </Box>
  );
}

/**
 * Marco de foto con proporción fija. Se adapta a cualquier imagen, muestra un
 * brillo mientras carga y avisa si no se pudo descargar.
 */
export function MarcoImagen({
  url,
  alt,
  etiqueta,
  aspecto = "4 / 3",
  onAbrir,
  textoVacio = "Sin foto",
}: {
  url?: string | null;
  alt: string;
  etiqueta?: string;
  aspecto?: string;
  onAbrir?: () => void;
  textoVacio?: string;
}) {
  const src = urlDeArchivo(url) || "";
  // `key` reinicia el estado de carga cuando cambia la imagen.
  return (
    <MarcoInterno
      key={src || "vacio"}
      src={src}
      alt={alt}
      etiqueta={etiqueta}
      aspecto={aspecto}
      onAbrir={onAbrir}
      textoVacio={textoVacio}
    />
  );
}

/** Foto ampliada en un diálogo, completa y sin recortar. */
export function VisorFoto({
  url,
  titulo,
  onCerrar,
}: {
  url: string | null;
  titulo: string;
  onCerrar: () => void;
}) {
  const src = urlDeArchivo(url);

  return (
    <DialogRoot
      open={url !== null}
      onOpenChange={({ open }) => {
        if (!open) onCerrar();
      }}
      size="cover"
    >
      <DialogContent maxW="min(96vw, 60rem)" p="0" overflow="hidden">
        <DialogCloseTrigger />
        <DialogHeader px="5" py="3" borderBottomWidth="1px" borderColor="ink.200">
          <DialogTitle fontSize="sm">{titulo}</DialogTitle>
        </DialogHeader>
        <DialogBody p="0" bg="ink.100">
          {src && (
            <Flex align="center" justify="center" maxH="80dvh" minH="40dvh">
              <chakra.img
                src={src}
                alt={titulo}
                maxW="100%"
                maxH="80dvh"
                objectFit="contain"
                style={animEntrada(0)}
                className="vs-gr-anim"
              />
            </Flex>
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}

function CapaImagen({ src, alt }: { src: string; alt: string }) {
  return (
    <>
      <Box
        aria-hidden="true"
        position="absolute"
        inset="-10%"
        style={fondoDifuminado(src)}
      />
      <chakra.img
        src={src}
        alt={alt}
        position="absolute"
        inset="0"
        w="full"
        h="full"
        objectFit="contain"
        draggable={false}
      />
    </>
  );
}

/**
 * Comparador con deslizador: arrastrando se revela el "antes" sobre el
 * "después". El control real es un `<input type="range">` invisible, así que
 * también funciona con teclado y lectores de pantalla.
 */
export function ComparadorFotos({
  antesUrl,
  despuesUrl,
}: {
  antesUrl?: string | null;
  despuesUrl?: string | null;
}) {
  const antes = urlDeArchivo(antesUrl);
  const despues = urlDeArchivo(despuesUrl);
  const [posicion, setPosicion] = useState(50);

  if (!antes || !despues) return null;

  return (
    <Box
      position="relative"
      w="full"
      overflow="hidden"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="ink.200"
      bg="ink.100"
      userSelect="none"
      style={{ aspectRatio: "4 / 3", touchAction: "pan-y" }}
    >
      <CapaImagen src={despues} alt="Foto de después" />

      <Box
        position="absolute"
        inset="0"
        style={{ clipPath: `inset(0 ${100 - posicion}% 0 0)` }}
      >
        <CapaImagen src={antes} alt="Foto de antes" />
      </Box>

      <Badge
        position="absolute"
        top="2"
        left="2"
        bg="blackAlpha.700"
        color="white"
        size="sm"
        pointerEvents="none"
      >
        Antes
      </Badge>
      <Badge
        position="absolute"
        top="2"
        right="2"
        bg="blackAlpha.700"
        color="white"
        size="sm"
        pointerEvents="none"
      >
        Después
      </Badge>

      <Box
        aria-hidden="true"
        position="absolute"
        top="0"
        bottom="0"
        w="2px"
        bg="white"
        pointerEvents="none"
        style={{
          left: `${posicion}%`,
          transform: "translateX(-50%)",
          boxShadow: "0 0 0 1px rgba(0,0,0,.25)",
        }}
      />
      <Flex
        aria-hidden="true"
        position="absolute"
        top="50%"
        align="center"
        justify="center"
        w="9"
        h="9"
        borderRadius="full"
        bg="white"
        color="ink.700"
        pointerEvents="none"
        boxShadow="0 2px 10px rgba(0,0,0,.3)"
        style={{ left: `${posicion}%`, transform: "translate(-50%, -50%)" }}
      >
        <MoveHorizontal size={17} />
      </Flex>

      <chakra.input
        type="range"
        min={0}
        max={100}
        step={0.5}
        value={posicion}
        onChange={(evento) => setPosicion(Number(evento.target.value))}
        aria-label="Deslizá para comparar el antes y el después"
        position="absolute"
        inset="0"
        w="full"
        h="full"
        opacity="0"
        cursor="ew-resize"
        m="0"
      />
    </Box>
  );
}
