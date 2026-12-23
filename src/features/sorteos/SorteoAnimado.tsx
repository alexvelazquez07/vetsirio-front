import {
  Badge, Box, Button, CheckboxCard, Dialog, EmptyState, Flex, Portal,
  Progress, Skeleton, Stack, Steps, Text, Wrap,
} from "@chakra-ui/react";
import { PawPrint, Trophy, X } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { formatFechaCalendario, formatFechaHora } from "@/lib/formato";
import type { CandidatoSorteo, SorteoRealizado } from "@/types/dominio";
import { urlFotoPaciente } from "./sorteos.service";

const sinMovimiento = { animation: "none" };

/* ── Guía de 3 pasos ─────────────────────────────────────────────── */
export function PasosSorteo({ premio, cantidad }: { premio: string; cantidad: number }) {
  const paso = !premio.trim() ? 0 : cantidad < 2 ? 1 : 2;

  return (
    <Steps.Root step={paso} count={3} colorPalette="brand" size="sm" mb="5">
      <Steps.List>
        {["Definí el premio", "Elegí mascotas", "¡Girá la ruleta!"].map((titulo, i) => (
          <Steps.Item key={titulo} index={i}>
            <Steps.Indicator />
            <Steps.Title hideBelow="md">{titulo}</Steps.Title>
            <Steps.Separator />
          </Steps.Item>
        ))}
      </Steps.List>
    </Steps.Root>
  );
}

/* ── Participantes en la ruleta ──────────────────────────────────── */
export function ParticipantesRuleta({
  seleccionados, maximo, bloqueado, onQuitar,
}: {
  seleccionados: CandidatoSorteo[];
  maximo: number;
  bloqueado: boolean;
  onQuitar: (id: number) => void;
}) {
  if (seleccionados.length === 0) return null;

  return (
    <Box mt="5">
      <Progress.Root value={seleccionados.length} max={maximo} size="xs" colorPalette="brand" mb="3">
        <Flex justify="space-between" mb="1">
          <Progress.Label fontSize="xs">En la ruleta</Progress.Label>
          <Text fontSize="xs" color="ink.500">{seleccionados.length}/{maximo}</Text>
        </Flex>
        <Progress.Track borderRadius="full">
          <Progress.Range transition="width 0.4s ease" />
        </Progress.Track>
      </Progress.Root>

      <Wrap gap="2">
        {seleccionados.map((p) => (
          <Flex
            key={p.id}
            align="center"
            gap="2"
            ps="1"
            pe="1"
            py="1"
            borderRadius="full"
            borderWidth="1px"
            borderColor="brand.muted"
            bg="brand.subtle"
            animationName="scale-in, fade-in"
            animationDuration="moderate"
            _motionReduce={sinMovimiento}
          >
            <Avatar name={p.nombre} src={urlFotoPaciente(p.fotoUrl)} size="xs" />
            <Text fontSize="xs" fontWeight="semibold" title={`Dueño: ${p.duenio}`}>
              {p.nombre}
            </Text>
            <Button
              size="2xs"
              variant="ghost"
              borderRadius="full"
              px="0"
              aria-label={`Quitar a ${p.nombre}`}
              disabled={bloqueado}
              onClick={() => onQuitar(p.id)}
            >
              <X size={12} />
            </Button>
          </Flex>
        ))}
      </Wrap>
    </Box>
  );
}

/* ── Lista de candidatos ─────────────────────────────────────────── */
export function ListaCandidatos({
  items, seleccionados, cargando, ocupado, maximo, hayBusqueda, onAgregar, onQuitar,
}: {
  items: CandidatoSorteo[];
  seleccionados: CandidatoSorteo[];
  cargando: boolean;
  ocupado: boolean;
  maximo: number;
  hayBusqueda: boolean;
  onAgregar: (c: CandidatoSorteo) => void;
  onQuitar: (id: number) => void;
}) {
  if (cargando) {
    return (
      <Stack mt="3" gap="2">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} h="14" borderRadius="lg" />)}
      </Stack>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState.Root size="sm">
        <EmptyState.Content>
          <EmptyState.Indicator><PawPrint /></EmptyState.Indicator>
          <EmptyState.Title>
            {hayBusqueda ? "Sin resultados" : "Todavía no hay mascotas activas"}
          </EmptyState.Title>
          <EmptyState.Description>
            {hayBusqueda ? "Probá con otro nombre." : "Cargalas en el módulo de Pacientes."}
          </EmptyState.Description>
        </EmptyState.Content>
      </EmptyState.Root>
    );
  }

  return (
    <Stack mt="3" gap="2" maxH="420px" overflowY="auto" p="1">
      {items.map((c, i) => {
        const marcado = seleccionados.some((s) => s.id === c.id);
        return (
          <CheckboxCard.Root
            key={c.id}
            checked={marcado}
            disabled={ocupado || (!marcado && seleccionados.length >= maximo)}
            onCheckedChange={(d) => (d.checked === true ? onAgregar(c) : onQuitar(c.id))}
            colorPalette="brand"
            size="sm"
            flexShrink={0}
            cursor="pointer"
            transition="transform 0.15s ease, border-color 0.15s ease"
            _hover={{ transform: "translateX(4px)" }}
            animationName="slide-from-bottom, fade-in"
            animationDuration="slow"
            animationFillMode="backwards"
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
            _motionReduce={sinMovimiento}
          >
            <CheckboxCard.HiddenInput />
            <CheckboxCard.Control alignItems="center" gap="3">
              <CheckboxCard.Indicator />
              <Avatar name={c.nombre} src={urlFotoPaciente(c.fotoUrl)} size="sm" />
              <CheckboxCard.Content minW="0">
                <CheckboxCard.Label>{c.nombre}</CheckboxCard.Label>
                <CheckboxCard.Description fontSize="xs">
                  {c.duenio}{c.especie ? ` · ${c.especie}` : ""}
                </CheckboxCard.Description>
              </CheckboxCard.Content>
              <Box textAlign="right">
                <Badge colorPalette={c.asistencia > 0 ? "brand" : "gray"} variant="subtle">
                  {c.asistencia} {c.asistencia === 1 ? "visita" : "visitas"}
                </Badge>
                {c.ultimaAsistencia && (
                  <Text fontSize="10px" color="ink.400" mt="1">
                    {formatFechaCalendario(c.ultimaAsistencia)}
                  </Text>
                )}
              </Box>
            </CheckboxCard.Control>
          </CheckboxCard.Root>
        );
      })}
    </Stack>
  );
}

/* ── Modal del ganador ───────────────────────────────────────────── */
export function DialogoGanador({
  abierto, resultado, onCerrar,
}: {
  abierto: boolean;
  resultado: SorteoRealizado | null;
  onCerrar: () => void;
}) {
  return (
    <Dialog.Root
      open={abierto && resultado !== null}
      onOpenChange={(d) => !d.open && onCerrar()}
      motionPreset="scale"
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop backdropFilter="blur(4px)" />
        <Dialog.Positioner>
          <Dialog.Content borderRadius="2xl" overflow="hidden" textAlign="center">
            {resultado && (
              <>
                <Box bg="linear-gradient(135deg, #0D9E87, #14B8A6, #F59E0B)" color="white" px="6" py="6">
                  <Box display="inline-block" animation="bounce" _motionReduce={sinMovimiento}>
                    <Trophy size={44} />
                  </Box>
                  <Text fontSize="xs" fontWeight="bold" letterSpacing="0.12em">¡TENEMOS GANADOR!</Text>
                  <Text fontSize="2xl" fontWeight="extrabold">{resultado.premio}</Text>
                  {resultado.descripcionPremio && (
                    <Text fontSize="sm">{resultado.descripcionPremio}</Text>
                  )}
                </Box>

                <Dialog.Body py="6">
                  <Box position="relative" display="inline-block">
                    <Box
                      position="absolute"
                      inset="0"
                      borderRadius="full"
                      bg="orange.300"
                      animation="ping"
                      _motionReduce={sinMovimiento}
                    />
                    <Avatar
                      name={resultado.ganador.nombre}
                      src={urlFotoPaciente(resultado.ganador.fotoUrl)}
                      size="2xl"
                      position="relative"
                    />
                  </Box>
                  <Box
                    animationName="slide-from-bottom, fade-in"
                    animationDuration="0.6s"
                    _motionReduce={sinMovimiento}
                  >
                    <Text fontSize="2xl" fontWeight="extrabold" mt="3">{resultado.ganador.nombre}</Text>
                    <Text fontSize="sm" color="ink.600">Dueño: {resultado.ganador.duenio}</Text>
                    <Text fontSize="xs" color="ink.500" mt="3">
                      Sorteo entre {resultado.participantes.length} mascotas ·{" "}
                      {formatFechaHora(resultado.realizadoEn)}
                    </Text>
                  </Box>
                </Dialog.Body>

                <Dialog.Footer justifyContent="center" pb="6">
                  <Button colorPalette="brand" onClick={onCerrar}>¡Genial!</Button>
                </Dialog.Footer>
              </>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
