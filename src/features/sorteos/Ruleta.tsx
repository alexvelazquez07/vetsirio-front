import { Box, Button, Flex, Text } from "@chakra-ui/react";
import { Gift, PawPrint } from "lucide-react";
import { useEffect, useId, useRef, useState, type TransitionEvent } from "react";

import { urlFotoPaciente } from "./sorteos.service";
import type { ParticipanteSorteo, SorteoRealizado } from "@/types/dominio";

/**
 * Paleta de sectores.
 *
 * Colores saturados y bien separados entre sí: con 8–12 mascotas la ruleta
 * tiene que leerse de un vistazo desde lejos, como en una feria.
 */
const PALETA = [
  "#0D9E87",
  "#F59E0B",
  "#6366F1",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#8B5CF6",
  "#22C55E",
  "#EF4444",
  "#3B82F6",
  "#EAB308",
  "#D946EF",
];

const TAMANO = 420;
const CENTRO = TAMANO / 2;
const RADIO = 176;
const RADIO_EXTERIOR = 200;
const RADIO_AVATARES = RADIO * 0.66;
const DURACION_MS = 5600;

function aRad(angulo: number): number {
  return (angulo * Math.PI) / 180;
}

function punto(radio: number, angulo: number): { x: number; y: number } {
  const r = aRad(angulo);
  return {
    x: CENTRO + radio * Math.cos(r),
    y: CENTRO + radio * Math.sin(r),
  };
}

function arcoSector(inicio: number, fin: number): string {
  const p1 = punto(RADIO, inicio);
  const p2 = punto(RADIO, fin);
  const grande = fin - inicio > 180 ? 1 : 0;
  return [
    `M ${CENTRO} ${CENTRO}`,
    `L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${RADIO} ${RADIO} 0 ${grande} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function colorSector(indice: number, total: number): string {
  const color = PALETA[indice % PALETA.length];
  // Evita que el último sector repita el color del primero cuando el total no
  // es múltiplo de la paleta: quedarían pegados y se verían como uno solo.
  if (indice === total - 1 && color === PALETA[0] && total > 1) {
    return PALETA[1 % PALETA.length];
  }
  return color;
}

function inicial(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase() || "?";
}

export interface RuletaProps {
  participantes: ParticipanteSorteo[];
  premio: string;
  resultado: SorteoRealizado | null;
  /** Verdadero desde que se pulsa Girar hasta que termina la animación. */
  girando: boolean;
  enviando: boolean;
  puedeGirar: boolean;
  /** Modo presentación: agranda la ruleta y oculta el resto de la pantalla. */
  expandida?: boolean;
  onGirar: () => void;
  onFinGiro: () => void;
}

export function Ruleta({
  participantes,
  premio,
  resultado,
  girando,
  enviando,
  puedeGirar,
  expandida = false,
  onGirar,
  onFinGiro,
}: RuletaProps) {
  const idClip = useId().replace(/:/g, "");
  const [rotacion, setRotacion] = useState(0);
  const ultimoSorteoRef = useRef<number | null>(null);
  const finNotificadoRef = useRef(false);
  const onFinGiroRef = useRef(onFinGiro);

  useEffect(() => {
    onFinGiroRef.current = onFinGiro;
  }, [onFinGiro]);

  /**
   * Dispara el giro cuando llega el resultado del servidor.
   *
   * El backend ya eligió el índice ganador. Acá sólo se calcula cuánto girar
   * para que el centro de ese sector (con un pequeño margen aleatorio dentro
   * del propio sector) quede debajo de la aguja superior.
   */
  useEffect(() => {
    // Si la ruleta se monta (p. ej. al entrar en pantalla completa) cuando ya
    // hay un resultado viejo y no está girando, no debe volver a girar.
    if (!resultado || !girando) return;
    if (ultimoSorteoRef.current === resultado.id) return;
    ultimoSorteoRef.current = resultado.id;
    finNotificadoRef.current = false;

    const total = Math.max(resultado.participantes.length, 1);
    const segmento = 360 / total;
    const centroSector = (resultado.indiceGanador + 0.5) * segmento;
    const margen = (Math.random() - 0.5) * segmento * 0.55;

    setRotacion((actual) => {
      const actualMod = ((actual % 360) + 360) % 360;
      const deseadoMod = ((-90 - centroSector) % 360 + 360) % 360;
      let delta = deseadoMod - actualMod - margen;
      delta = ((delta % 360) + 360) % 360;
      const vueltas = 6 + Math.floor(Math.random() * 2);
      return actual + vueltas * 360 + delta;
    });

    const temporizador = setTimeout(() => {
      if (finNotificadoRef.current) return;
      finNotificadoRef.current = true;
      onFinGiroRef.current();
    }, DURACION_MS + 700);
    return () => clearTimeout(temporizador);
  }, [resultado, girando]);

  const manejarFinTransicion = (evento: TransitionEvent<HTMLDivElement>) => {
    if (evento.target !== evento.currentTarget) return;
    if (evento.propertyName !== "transform") return;
    if (!girando || finNotificadoRef.current) return;
    finNotificadoRef.current = true;
    onFinGiroRef.current();
  };

  const total = participantes.length;
  const haySectores = total > 0;
  const sectores = haySectores ? total : 6;
  const segmento = 360 / sectores;
  const radioAvatar = Math.min(26, Math.max(8, ((Math.PI * RADIO_AVATARES) / sectores) * 0.72));

  const bombillas = Array.from({ length: 28 }, (_, indice) => {
    const angulo = (360 / 28) * indice;
    const posicion = punto(RADIO_EXTERIOR - 10, angulo);
    return {
      x: posicion.x,
      y: posicion.y,
      color: indice % 2 === 0 ? "#FDE68A" : "#FFFFFF",
    };
  });

  const girandoConResultado = girando && resultado !== null;

  return (
    <Box w="100%">
      <Box
        position="relative"
        mx="auto"
        w="100%"
        maxW={expandida ? "min(76vh, 80vw, 760px)" : "460px"}
        aspectRatio="1 / 1"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        {/* Halo de luz detrás de la ruleta */}
        <Box
          position="absolute"
          inset="2%"
          borderRadius="full"
          bg="radial-gradient(circle, rgba(13, 158, 135, 0.28) 0%, rgba(13, 158, 135, 0) 68%)"
          filter="blur(6px)"
          pointerEvents="none"
        />

        <Box
          position="relative"
          w="100%"
          h="100%"
          borderRadius="full"
          onTransitionEnd={manejarFinTransicion}
          style={{
            transform: `rotate(${rotacion}deg)`,
            transition: girandoConResultado
              ? `transform ${DURACION_MS}ms cubic-bezier(0.12, 0.72, 0.08, 1)`
              : undefined,
            willChange: "transform",
          }}
        >
          <svg
            viewBox={`0 0 ${TAMANO} ${TAMANO}`}
            width="100%"
            height="100%"
            role="img"
            aria-label={
              premio.trim()
                ? `Ruleta del sorteo: ${premio}`
                : "Ruleta de mascotas"
            }
          >
            <defs>
              {participantes.map((participante, indice) => {
                const angulo = (indice + 0.5) * segmento;
                const posicion = punto(RADIO_AVATARES, angulo);
                return (
                  <clipPath key={participante.pacienteId} id={`${idClip}-${indice}`}>
                    <circle cx={posicion.x} cy={posicion.y} r={radioAvatar} />
                  </clipPath>
                );
              })}
              <radialGradient id={`${idClip}-brillo`} cx="35%" cy="30%" r="75%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
              </radialGradient>
            </defs>

            {/* Aro exterior con bombillas */}
            <circle cx={CENTRO} cy={CENTRO} r={RADIO_EXTERIOR} fill="#0F172A" />
            {bombillas.map((bombilla, indice) => (
              <circle
                key={indice}
                cx={bombilla.x}
                cy={bombilla.y}
                r={3.2}
                fill={bombilla.color}
                opacity={0.92}
              />
            ))}
            <circle
              cx={CENTRO}
              cy={CENTRO}
              r={RADIO + 4}
              fill="none"
              stroke="#FDE68A"
              strokeWidth={2}
              opacity={0.75}
            />

            {/* Sectores */}
            {haySectores && total === 1 ? (
              <circle cx={CENTRO} cy={CENTRO} r={RADIO} fill={PALETA[0]} />
            ) : (
              Array.from({ length: sectores }, (_, indice) => {
                const inicio = indice * segmento;
                const fin = (indice + 1) * segmento;
                const color = haySectores
                  ? colorSector(indice, total)
                  : PALETA[indice % PALETA.length];
                return (
                  <path
                    key={indice}
                    d={arcoSector(inicio, fin)}
                    fill={color}
                    fillOpacity={haySectores ? 1 : 0.4}
                    stroke="rgba(255,255,255,0.42)"
                    strokeWidth={1.4}
                  />
                );
              })
            )}

            {/* Brillos y fotos de cada mascota dentro de su sector */}
            <circle
              cx={CENTRO}
              cy={CENTRO}
              r={RADIO}
              fill={`url(#${idClip}-brillo)`}
              pointerEvents="none"
            />

            {participantes.map((participante, indice) => {
              const angulo =
                total === 1 ? -90 : (indice + 0.5) * segmento;
              const posicion = punto(RADIO_AVATARES, angulo);
              const url = urlFotoPaciente(participante.fotoUrl);

              return (
                <g key={participante.pacienteId}>
                  {url ? (
                    <>
                      <circle
                        cx={posicion.x}
                        cy={posicion.y}
                        r={radioAvatar + 2.5}
                        fill="#FFFFFF"
                        opacity={0.95}
                      />
                      <image
                        href={url}
                        x={posicion.x - radioAvatar}
                        y={posicion.y - radioAvatar}
                        width={radioAvatar * 2}
                        height={radioAvatar * 2}
                        preserveAspectRatio="xMidYMid slice"
                        clipPath={`url(#${idClip}-${indice})`}
                      />
                    </>
                  ) : (
                    <>
                      <circle
                        cx={posicion.x}
                        cy={posicion.y}
                        r={radioAvatar + 2.5}
                        fill="#FFFFFF"
                        opacity={0.95}
                      />
                      <circle
                        cx={posicion.x}
                        cy={posicion.y}
                        r={radioAvatar}
                        fill="#F1F5F9"
                      />
                      <text
                        x={posicion.x}
                        y={posicion.y + radioAvatar * 0.36}
                        textAnchor="middle"
                        fontSize={radioAvatar * 1.05}
                        fontWeight={800}
                        fill="#0F172A"
                      >
                        {inicial(participante.nombre)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}
          </svg>
        </Box>

        {/* Aguja fija en la parte superior */}
        <Box
          position="absolute"
          top="-3%"
          left="50%"
          transform={
            expandida
              ? "translateX(-50%) scale(1.35)"
              : "translateX(-50%)"
          }
          transformOrigin="top center"
          zIndex={3}
          pointerEvents="none"
          filter="drop-shadow(0 3px 4px rgba(15, 23, 42, 0.35))"
        >
          <svg width="42" height="54" viewBox="0 0 42 54" aria-hidden="true">
            <circle cx="21" cy="13" r="11" fill="#FDE68A" stroke="#0F172A" strokeWidth="3" />
            <circle cx="21" cy="13" r="4" fill="#0F172A" />
            <polygon points="9,19 33,19 21,50" fill="#FACC15" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </Box>

        {/* Centro de la ruleta */}
        <Box
          position="absolute"
          top="50%"
          left="50%"
          transform="translate(-50%, -50%)"
          zIndex={2}
          w={
            expandida
              ? "clamp(96px, 19%, 150px)"
              : { base: "76px", md: "92px" }
          }
          h={
            expandida
              ? "clamp(96px, 19%, 150px)"
              : { base: "76px", md: "92px" }
          }
          borderRadius="full"
          bg="radial-gradient(circle at 32% 28%, #FFFFFF 0%, #E2E8F0 62%, #CBD5E1 100%)"
          borderWidth={expandida ? "6px" : "5px"}
          borderColor="#FACC15"
          boxShadow="0 6px 16px rgba(15, 23, 42, 0.35)"
          display="flex"
          alignItems="center"
          justifyContent="center"
          pointerEvents="none"
        >
          <Box textAlign="center" lineHeight="1">
            <PawPrint
              size={expandida ? 42 : 26}
              style={{ margin: "0 auto 2px", color: "#0D9E87" }}
            />
            <Text
              fontSize={expandida ? "12px" : "9px"}
              fontWeight={800}
              letterSpacing="0.08em"
              color="#0F172A"
            >
              SORTEO
            </Text>
          </Box>
        </Box>
      </Box>

      <Flex justify="center" mt={expandida ? "7" : "5"}>
        <Button
          colorPalette="brand"
          size={expandida ? "xl" : "lg"}
          fontSize={expandida ? "xl" : undefined}
          borderRadius="full"
          px={expandida ? "14" : "10"}
          boxShadow="0 10px 24px -10px rgba(13, 158, 135, 0.8)"
          onClick={onGirar}
          loading={enviando}
          disabled={!puedeGirar || girando || enviando}
        >
          <Gift size={expandida ? 24 : 20} />
          Girar ruleta
        </Button>
      </Flex>

      {total < 2 && (
        <Text textAlign="center" fontSize="sm" color="ink.500" mt="3">
          Elegí al menos dos mascotas participantes para poder girar.
        </Text>
      )}
    </Box>
  );
}
