import { Avatar, Box, chakra, Flex, Text } from "@chakra-ui/react";
import { PawPrint, X, ZoomIn } from "lucide-react";
import { useState } from "react";

import {
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { urlDeArchivo } from "@/services/api";

const TAMANO_ICONO = {
  "2xs": 10,
  xs: 12,
  sm: 14,
  md: 18,
  lg: 24,
  xl: 28,
  "2xl": 34,
} as const;

export interface FotoPaciente {
  nombre: string;
  fotoUrl?: string | null;
  /** Especie, responsable u otro dato corto bajo el nombre en el visor. */
  detalle?: string | null;
}

/**
 * Foto de la mascota con el mismo criterio que Pacientes: imagen si existe y
 * huella si no. Si hay foto, el avatar se vuelve un botón con lupa y abre el
 * visor ampliado (salvo que se pase `onAmpliar`, que delega la apertura).
 */
export function AvatarMascota({
  nombre,
  fotoUrl,
  detalle,
  size = "md",
  ampliable = true,
  onAmpliar,
}: {
  nombre: string;
  fotoUrl?: string | null;
  detalle?: string | null;
  size?: keyof typeof TAMANO_ICONO;
  /** Desactiva la lupa; se usa dentro del propio visor para no anidar diálogos. */
  ampliable?: boolean;
  /** Si se provee, la página controla el visor en lugar del propio avatar. */
  onAmpliar?: () => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const url = urlDeArchivo(fotoUrl);

  const avatar = (
    <Avatar.Root size={size} colorPalette="brand" flexShrink={0}>
      {url && <Avatar.Image src={url} alt="" />}
      <Avatar.Fallback>
        <PawPrint size={TAMANO_ICONO[size]} />
      </Avatar.Fallback>
    </Avatar.Root>
  );

  if (!url || !ampliable) return avatar;

  return (
    <>
      <chakra.button
        type="button"
        position="relative"
        flexShrink={0}
        borderRadius="full"
        cursor="zoom-in"
        aria-label={`Ampliar foto de ${nombre}`}
        onClick={(evento) => {
          evento.stopPropagation();
          if (onAmpliar) onAmpliar();
          else setAbierta(true);
        }}
        _hover={{ "& .vs-foto-lupa": { opacity: 1 } }}
      >
        {avatar}
        <Flex
          className="vs-foto-lupa"
          position="absolute"
          inset="0"
          align="center"
          justify="center"
          borderRadius="full"
          bg="blackAlpha.500"
          color="white"
          opacity="0"
          transition="opacity 0.15s ease"
          pointerEvents="none"
        >
          <ZoomIn size={Math.max(12, TAMANO_ICONO[size] - 4)} />
        </Flex>
        <Flex
          position="absolute"
          bottom="-0.5"
          right="-0.5"
          align="center"
          justify="center"
          boxSize="4.5"
          borderRadius="full"
          bg="surface"
          borderWidth="1px"
          borderColor="ink.200"
          color="ink.600"
          boxShadow="sm"
          pointerEvents="none"
          aria-hidden
        >
          <ZoomIn size={10} />
        </Flex>
      </chakra.button>

      {!onAmpliar && (
        <VisorFotoMascota
          paciente={abierta ? { nombre, fotoUrl, detalle } : null}
          onCerrar={() => setAbierta(false)}
        />
      )}
    </>
  );
}

/**
 * Visor de la foto de la mascota en grande, completa y sin recortar.
 * Se cierra con Escape, con un clic fuera del diálogo o con la X de la esquina.
 */
export function VisorFotoMascota({
  paciente,
  onCerrar,
}: {
  paciente: FotoPaciente | null;
  onCerrar: () => void;
}) {
  const url = urlDeArchivo(paciente?.fotoUrl);

  return (
    <DialogRoot
      open={paciente !== null && !!url}
      onOpenChange={({ open }) => {
        if (!open) onCerrar();
      }}
      size="xl"
    >
      <DialogContent maxW="min(92vw, 56rem)" p="4" position="relative">
        <chakra.button
          type="button"
          onClick={onCerrar}
          position="absolute"
          top="3"
          right="3"
          zIndex="2"
          display="flex"
          alignItems="center"
          justifyContent="center"
          w="10"
          h="10"
          p="0"
          borderRadius="full"
          color="white"
          bg="blackAlpha.600"
          _hover={{ bg: "blackAlpha.700" }}
          aria-label="Cerrar vista ampliada"
        >
          <X size={18} />
        </chakra.button>
        <DialogHeader pr="12">
          <Flex align="center" gap="3" minW={0}>
            {paciente && (
              <AvatarMascota
                nombre={paciente.nombre}
                fotoUrl={paciente.fotoUrl}
                size="sm"
                ampliable={false}
              />
            )}
            <Box minW={0}>
              <DialogTitle truncate>{paciente?.nombre}</DialogTitle>
              {paciente?.detalle && (
                <Text fontSize="xs" color="ink.500" truncate>
                  {paciente.detalle}
                </Text>
              )}
            </Box>
          </Flex>
        </DialogHeader>
        <DialogBody>
          {url && (
            <chakra.img
              src={url}
              alt={`Foto ampliada de ${paciente?.nombre ?? "la mascota"}`}
              w="full"
              maxH="75vh"
              objectFit="contain"
              borderRadius="md"
            />
          )}
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}
