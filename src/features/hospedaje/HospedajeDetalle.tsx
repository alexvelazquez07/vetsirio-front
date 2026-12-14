import {
  Badge,
  Box,
  Button,
  Card,
  DataList,
  Field,
  Flex,
  Grid,
  Input,
  NativeSelect,
  Progress,
  Skeleton,
  Stack,
  Stat,
  Tabs,
  Text,
  Textarea,
  chakra,
} from "@chakra-ui/react";
import {
  Activity,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  DoorOpen,
  LogOut,
  MapPin,
  PawPrint,
  Pencil,
  Phone,
  Pill,
  Plus,
  Stethoscope,
  Thermometer,
  Utensils,
  Wallet,
  X,
  ZoomIn,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { FormDialog } from "@/components/data/FormDialog";
import { Alert } from "@/components/ui/alert";
import {
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import { urlFotoPaciente } from "@/features/patients/patients.service";
import { capitalizar, formatMoneda } from "@/lib/formato";
import type {
  Hospedaje,
  HospedajeCuidado,
  HospedajeDetalle as HospedajeDetalleData,
  TipoCuidadoHospedaje,
} from "@/types/dominio";
import {
  TIPOS_CUIDADO,
  colorEstadoHospedaje,
  etiquetaEstadoHospedaje,
  etiquetaTipoCuidado,
  etiquetaTipoHospedaje,
  useCambiarEstadoHospedaje,
  useDarAltaHospedaje,
  useHospedajeDetalle,
  useRegistrarCuidado,
  type CuidadoFormData,
} from "./hospedaje.service";
import {
  AvatarMascota,
  VisorFotoMascota,
  type FotoPaciente,
} from "@/components/data/FotoMascota";
import {
  fechaCalendario,
  fechaHora,
  nombreResponsable,
  textoEstadia,
} from "./hospedaje.utils";

interface HospedajeDetalleProps {
  hospedajeId: number | null;
  onClose: () => void;
  onEditar: (hospedaje: Hospedaje) => void;
}

const MS_DIA = 86_400_000;

export function HospedajeDetalle({
  hospedajeId,
  onClose,
  onEditar,
}: HospedajeDetalleProps) {
  const detalle = useHospedajeDetalle(hospedajeId ?? undefined);

  return (
    <DialogRoot
      open={hospedajeId !== null}
      onOpenChange={(cambio) => {
        if (!cambio.open) onClose();
      }}
      placement="center"
      motionPreset="slide-in-bottom"
    >
      <DialogContent
        maxW="64rem"
        borderRadius="lg"
        boxShadow="xl"
        p="0"
        overflow="hidden"
        position="relative"
        display="flex"
        flexDirection="column"
      >
        {detalle.isPending ? (
          <Box p="6">
            <Skeleton h="8" w="50%" mb="4" />
            <Skeleton h="24" mb="3" />
            <Skeleton h="40" />
          </Box>
        ) : detalle.isError ? (
          <Box p="6">
            <Alert status="error" title="No se pudo cargar la ficha">
              {mensajeDeError(detalle.error)}
            </Alert>
            <Button mt="4" onClick={onClose}>
              Cerrar
            </Button>
          </Box>
        ) : detalle.data ? (
          <Contenido
            hospedaje={detalle.data}
            onClose={onClose}
            onEditar={onEditar}
          />
        ) : null}
      </DialogContent>
    </DialogRoot>
  );
}

/** Avance de la estadía contra el alta prevista; sólo mientras sigue activa. */
function avanceEstadia(hospedaje: HospedajeDetalleData) {
  const activo =
    hospedaje.estado === "internado" || hospedaje.estado === "observacion";
  if (!activo || !hospedaje.altaPrevista) return null;

  const ingreso = new Date(hospedaje.fechaIngreso).getTime();
  const alta = new Date(hospedaje.altaPrevista).getTime();
  if (Number.isNaN(ingreso) || Number.isNaN(alta)) return null;

  const total = Math.max(1, Math.ceil((alta - ingreso) / MS_DIA));
  const transcurridos = Number(hospedaje.diasHospedado) || 0;
  const restantes = total - transcurridos;

  return {
    porcentaje: Math.min(100, Math.max(0, (transcurridos / total) * 100)),
    restantes,
    vencida: alta + MS_DIA < Date.now(),
  };
}

function Contenido({
  hospedaje,
  onClose,
  onEditar,
}: {
  hospedaje: HospedajeDetalleData;
  onClose: () => void;
  onEditar: (hospedaje: Hospedaje) => void;
}) {
  const { puede } = useAuth();
  const cambiarEstado = useCambiarEstadoHospedaje();
  const [pestana, setPestana] = useState("resumen");
  const [altaAbierta, setAltaAbierta] = useState(false);
  const [cancelarAbierta, setCancelarAbierta] = useState(false);
  const [fotoAmpliada, setFotoAmpliada] = useState<FotoPaciente | null>(null);

  const esActivo =
    hospedaje.estado === "internado" || hospedaje.estado === "observacion";
  const estaCerrado =
    hospedaje.estado === "alta" || hospedaje.estado === "fallecido";
  const puedeEditar = puede("hospedaje.editar");
  const paciente = hospedaje.paciente;
  const avance = avanceEstadia(hospedaje);

  function mostrarFoto() {
    setFotoAmpliada({
      nombre: paciente.nombre,
      fotoUrl: paciente.fotoUrl,
      detalle: [paciente.especie?.nombre, nombreResponsable(paciente)]
        .filter(Boolean)
        .join(" · "),
    });
  }

  async function alternarEstado() {
    try {
      await cambiarEstado.mutateAsync({
        id: hospedaje.id,
        estado:
          hospedaje.estado === "internado" ? "observacion" : "internado",
      });
      toaster.success({
        title:
          hospedaje.estado === "internado"
            ? "Paciente en observación"
            : "Paciente internado",
      });
    } catch (error) {
      toaster.error({
        title: "No se pudo cambiar el estado",
        description: mensajeDeError(error),
      });
    }
  }

  async function cancelarEstadia() {
    try {
      await cambiarEstado.mutateAsync({
        id: hospedaje.id,
        estado: "cancelado",
      });
      toaster.success({ title: "Estadía cancelada" });
      setCancelarAbierta(false);
      onClose();
    } catch (error) {
      toaster.error({
        title: "No se pudo cancelar",
        description: mensajeDeError(error),
      });
    }
  }

  return (
    <>
      <DialogHeader
        px={{ base: "4", md: "6" }}
        py="4"
        pr="14"
        bg="brand.800"
        borderBottomWidth="1px"
        borderColor="brand.900"
      >
        <Flex align="center" gap="3" wrap="wrap">
          <AvatarMascota
            nombre={paciente.nombre}
            fotoUrl={paciente.fotoUrl}
            size="lg"
            onAmpliar={mostrarFoto}
          />
          <Box minW={0} flex="1">
            <DialogTitle fontSize="lg" fontWeight="bold" color="white">
              {paciente.nombre}
            </DialogTitle>
            <Text fontSize="xs" color="brand.100" truncate>
              {paciente.especie?.nombre ?? "Especie sin registrar"} ·{" "}
              {nombreResponsable(paciente)}
            </Text>
          </Box>
          <Badge colorPalette={colorEstadoHospedaje(hospedaje.estado)} size="lg">
            {etiquetaEstadoHospedaje(hospedaje.estado)}
          </Badge>
        </Flex>
      </DialogHeader>

      <chakra.button
        type="button"
        onClick={onClose}
        position="absolute"
        top="2.5"
        right="2.5"
        zIndex="1"
        display="flex"
        alignItems="center"
        justifyContent="center"
        w="10"
        h="10"
        p="0"
        borderRadius="full"
        color="white"
        bg="brand.700"
        _hover={{ bg: "brand.600" }}
        aria-label="Cerrar"
      >
        <X size={18} />
      </chakra.button>

      <DialogBody
        px={{ base: "4", md: "6" }}
        py={{ base: "4", md: "5" }}
        bg="ink.50"
      >
        <Stack gap="4">
          <CardPaciente
            paciente={paciente}
            requiereAislamiento={hospedaje.requiereAislamiento}
            onAmpliar={mostrarFoto}
          />

          {(hospedaje.requiereAislamiento || paciente.alergias) && (
            <Alert status="warning" rounded="md" title="Alertas del paciente">
              <Stack gap="1">
                {hospedaje.requiereAislamiento && (
                  <Text fontSize="sm">
                    <strong>Aislamiento:</strong> mantener separado del resto
                    de los pacientes.
                  </Text>
                )}
                {paciente.alergias && (
                  <Text fontSize="sm">
                    <strong>Alergias:</strong> {paciente.alergias}
                  </Text>
                )}
              </Stack>
            </Alert>
          )}

          {/* Lo que más se consulta, siempre a la vista. */}
          <Grid
            templateColumns={{ base: "1fr", md: "repeat(3, minmax(0, 1fr))" }}
            gap="3"
          >
            <Indicador
              icono={BedDouble}
              etiqueta="Estadía"
              valor={textoEstadia(hospedaje.diasHospedado)}
              ayuda={`Desde ${fechaHora(hospedaje.fechaIngreso)}`}
            />

            <Indicador
              icono={DoorOpen}
              etiqueta="Alta prevista"
              valor={
                hospedaje.altaPrevista
                  ? fechaCalendario(hospedaje.altaPrevista)
                  : "Sin fecha"
              }
              ayuda={
                avance
                  ? avance.vencida
                    ? "La fecha prevista ya pasó"
                    : avance.restantes > 0
                      ? `Faltan ${avance.restantes} ${avance.restantes === 1 ? "día" : "días"}`
                      : "Corresponde dar el alta hoy"
                  : undefined
              }
              alerta={avance?.vencida}
            >
              {avance && (
                <Progress.Root
                  value={avance.porcentaje}
                  size="xs"
                  mt="2"
                  colorPalette={avance.vencida ? "orange" : "brand"}
                  aria-label="Avance de la estadía"
                >
                  <Progress.Track>
                    <Progress.Range />
                  </Progress.Track>
                </Progress.Root>
              )}
            </Indicador>

            <Indicador
              icono={Wallet}
              etiqueta="Total estimado"
              valor={
                hospedaje.totalEstimado != null
                  ? formatMoneda(hospedaje.totalEstimado)
                  : "Sin tarifa"
              }
              ayuda={
                hospedaje.tarifaDiaria != null
                  ? `${formatMoneda(hospedaje.tarifaDiaria)} por día`
                  : "No hay tarifa diaria cargada"
              }
            />
          </Grid>

          <Tabs.Root
            value={pestana}
            onValueChange={(cambio) => setPestana(cambio.value)}
            variant="line"
            size="md"
            lazyMount
          >
            <Tabs.List
              borderBottomWidth="1px"
              borderColor="ink.200"
              overflowX="auto"
              flexWrap="nowrap"
            >
              <Tabs.Trigger value="resumen">
                <ClipboardList size={15} /> Resumen
              </Tabs.Trigger>
              <Tabs.Trigger value="clinico">
                <Stethoscope size={15} /> Clínico y contacto
              </Tabs.Trigger>
              <Tabs.Trigger value="bitacora">
                <Activity size={15} /> Bitácora
                <Badge size="sm" variant="subtle" colorPalette="gray" ml="1.5">
                  {hospedaje.cuidados.length}
                </Badge>
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="resumen" pt="4">
              <Stack gap="4">
                <Bloque icono={ClipboardList} titulo="Datos de la estadía">
                  <ListaDatos columnas>
                    <DatoLista
                      icono={ClipboardList}
                      titulo="Motivo"
                      valor={hospedaje.motivo}
                    />
                    <DatoLista
                      icono={Stethoscope}
                      titulo="Tipo"
                      valor={etiquetaTipoHospedaje(hospedaje.tipo)}
                    />
                    <DatoLista
                      icono={CalendarDays}
                      titulo="Ingreso"
                      valor={fechaHora(hospedaje.fechaIngreso)}
                    />
                    <DatoLista
                      icono={MapPin}
                      titulo="Ubicación"
                      valor={
                        [hospedaje.sector, hospedaje.jaula]
                          .filter(Boolean)
                          .join(" · ") || "Sin asignar"
                      }
                    />
                    <DatoLista
                      icono={Stethoscope}
                      titulo="Responsable"
                      valor={
                        hospedaje.veterinario
                          ? `${hospedaje.veterinario.nombre} ${hospedaje.veterinario.apellido}`
                          : "Sin asignar"
                      }
                    />
                    <DatoLista
                      icono={Thermometer}
                      titulo="Signos al ingreso"
                      valor={signosIngreso(hospedaje)}
                    />
                  </ListaDatos>
                </Bloque>

                {estaCerrado && (
                  <Bloque icono={LogOut} titulo="Cierre de la estadía">
                    <ListaDatos columnas>
                      <DatoLista
                        icono={CalendarDays}
                        titulo="Fecha de cierre"
                        valor={fechaHora(hospedaje.fechaAlta)}
                      />
                      <DatoLista
                        icono={ClipboardList}
                        titulo="Motivo"
                        valor={hospedaje.motivoAlta || "Sin detalle"}
                      />
                      {hospedaje.indicacionesAlta && (
                        <DatoLista
                          icono={Pill}
                          titulo="Indicaciones al alta"
                          valor={hospedaje.indicacionesAlta}
                          ancho
                        />
                      )}
                    </ListaDatos>
                  </Bloque>
                )}
              </Stack>
            </Tabs.Content>

            <Tabs.Content value="clinico" pt="4">
              <Grid
                templateColumns={{ base: "1fr", lg: "repeat(2, minmax(0, 1fr))" }}
                gap="4"
                alignItems="start"
              >
                <Bloque icono={Stethoscope} titulo="Datos clínicos">
                  <ListaDatos>
                    <DatoLista titulo="Diagnóstico" valor={hospedaje.diagnostico} texto />
                    <DatoLista titulo="Indicaciones" valor={hospedaje.indicaciones} texto />
                    <DatoLista titulo="Observaciones" valor={hospedaje.observaciones} texto />
                  </ListaDatos>
                </Bloque>

                <Bloque icono={Phone} titulo="Contacto y logística">
                  <ListaDatos>
                    <DatoLista
                      titulo="Contacto de emergencia"
                      valor={
                        [
                          hospedaje.contactoEmergenciaNombre,
                          hospedaje.contactoEmergenciaTelefono,
                        ]
                          .filter(Boolean)
                          .join(" · ") || null
                      }
                      texto
                    />
                    <DatoLista
                      titulo="Autorizados a retirar"
                      valor={hospedaje.autorizaRetiro}
                      texto
                    />
                    <DatoLista titulo="Pertenencias" valor={hospedaje.pertenencias} texto />
                  </ListaDatos>
                </Bloque>
              </Grid>
            </Tabs.Content>

            <Tabs.Content value="bitacora" pt="4">
              <Bitacora
                hospedajeId={hospedaje.id}
                cuidados={hospedaje.cuidados}
                activo={esActivo}
              />
            </Tabs.Content>
          </Tabs.Root>
        </Stack>
      </DialogBody>

      <DialogFooter
        px={{ base: "4", md: "6" }}
        py="4"
        borderTopWidth="1px"
        borderColor="ink.200"
        bg="surface"
        gap="2"
        flexWrap="wrap"
      >
        <Button variant="outline" onClick={onClose} ml="auto">
          Cerrar
        </Button>

        {esActivo && puedeEditar && (
          <>
            <Button
              variant="outline"
              colorPalette="brand"
              onClick={() => onEditar(hospedaje)}
            >
              <Pencil size={15} /> Editar
            </Button>

            <Button
              variant="outline"
              colorPalette="orange"
              onClick={alternarEstado}
              loading={cambiarEstado.isPending}
            >
              {hospedaje.estado === "internado"
                ? "Pasar a observación"
                : "Marcar internado"}
            </Button>

            <Button colorPalette="brand" onClick={() => setAltaAbierta(true)}>
              <LogOut size={15} /> Dar alta
            </Button>
          </>
        )}

        {esActivo && !puedeEditar && (
          <Badge colorPalette="gray" variant="subtle">
            Solo lectura
          </Badge>
        )}

        {esActivo && puedeEditar && (
          <Button
            variant="ghost"
            colorPalette="red"
            onClick={() => setCancelarAbierta(true)}
          >
            Cancelar estadía
          </Button>
        )}
      </DialogFooter>

      <AltaDialog
        abierto={altaAbierta}
        hospedajeId={hospedaje.id}
        paciente={paciente.nombre}
        motivoInicial={hospedaje.diagnostico ?? ""}
        onClose={() => setAltaAbierta(false)}
      />

      <DialogRoot
        open={cancelarAbierta}
        onOpenChange={(cambio) => {
          if (!cambio.open) setCancelarAbierta(false);
        }}
        placement="center"
      >
        <DialogContent maxW="28rem" borderRadius="lg" p="5">
          <Stack gap="4">
            <Text fontWeight="bold" color="ink.900">
              ¿Cancelar la estadía de {paciente.nombre}?
            </Text>
            <Text fontSize="sm" color="ink.600">
              Se cierra el registro con estado cancelado. Si el paciente estuvo
              internado y se retira, usá “Dar alta” para conservar el motivo y
              las indicaciones.
            </Text>
            <Flex justify="flex-end" gap="2">
              <Button variant="ghost" onClick={() => setCancelarAbierta(false)}>
                Volver
              </Button>
              <Button
                colorPalette="red"
                loading={cambiarEstado.isPending}
                onClick={cancelarEstadia}
              >
                Sí, cancelar
              </Button>
            </Flex>
          </Stack>
        </DialogContent>
      </DialogRoot>

      <VisorFotoMascota
        paciente={fotoAmpliada}
        onCerrar={() => setFotoAmpliada(null)}
      />
    </>
  );
}

/** Indicador clave: una `Card` con un `Stat` y, si hace falta, algo debajo. */
function Indicador({
  icono: Icono,
  etiqueta,
  valor,
  ayuda,
  alerta = false,
  children,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  ayuda?: string;
  alerta?: boolean;
  children?: ReactNode;
}) {
  return (
    <Card.Root
      variant="outline"
      size="sm"
      bg="surface"
      borderColor={alerta ? "warning.emphasized" : "ink.200"}
    >
      <Card.Body>
        <Stat.Root gap="0.5">
          <Stat.Label
            display="flex"
            alignItems="center"
            gap="1.5"
            fontSize="xs"
            color="ink.500"
          >
            <Icono size={13} /> {etiqueta}
          </Stat.Label>
          <Stat.ValueText
            fontSize="lg"
            fontWeight="bold"
            color="ink.900"
            fontVariantNumeric="tabular-nums"
          >
            {valor}
          </Stat.ValueText>
          {ayuda && (
            <Stat.HelpText
              fontSize="xs"
              color={alerta ? "warning.fg" : "ink.500"}
              fontWeight={alerta ? "medium" : "normal"}
            >
              {ayuda}
            </Stat.HelpText>
          )}
        </Stat.Root>
        {children}
      </Card.Body>
    </Card.Root>
  );
}

/**
 * Card de la mascota con su foto: es lo primero que se ve al abrir la ficha y
 * la foto se amplía con un clic, igual que en el listado.
 */
function CardPaciente({
  paciente,
  requiereAislamiento,
  onAmpliar,
}: {
  paciente: Hospedaje["paciente"];
  requiereAislamiento: boolean;
  onAmpliar: () => void;
}) {
  const url = urlFotoPaciente(paciente.fotoUrl);
  const descripcion =
    [
      paciente.especie?.nombre ?? "Especie sin registrar",
      paciente.sexo ? capitalizar(paciente.sexo) : null,
      paciente.pesoKg != null ? `${paciente.pesoKg} kg` : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Sin datos";

  return (
    <Card.Root
      variant="outline"
      bg="surface"
      overflow="hidden"
      flexDirection={{ base: "column", sm: "row" }}
    >
      <Box
        w={{ base: "full", sm: "9.5rem" }}
        flexShrink={0}
        position="relative"
        bg="ink.100"
        aspectRatio={{ base: "16 / 9", sm: "auto" }}
      >
        {url ? (
          <chakra.button
            type="button"
            onClick={onAmpliar}
            position="absolute"
            inset="0"
            display="block"
            w="full"
            h="full"
            p="0"
            cursor="zoom-in"
            aria-label={`Ampliar foto de ${paciente.nombre}`}
            _hover={{ "& .vs-foto-lupa": { opacity: 1 } }}
          >
            <chakra.img
              src={url}
              alt={`Foto de ${paciente.nombre}`}
              w="full"
              h="full"
              objectFit="cover"
              display="block"
            />
            <Flex
              className="vs-foto-lupa"
              position="absolute"
              inset="0"
              align="center"
              justify="center"
              bg="blackAlpha.500"
              color="white"
              opacity="0"
              transition="opacity 0.15s ease"
              pointerEvents="none"
            >
              <ZoomIn size={20} />
            </Flex>
            <Flex
              position="absolute"
              bottom="2"
              right="2"
              align="center"
              justify="center"
              boxSize="6"
              borderRadius="full"
              bg="blackAlpha.600"
              color="white"
              pointerEvents="none"
              aria-hidden
            >
              <ZoomIn size={13} />
            </Flex>
          </chakra.button>
        ) : (
          <Flex
            align="center"
            justify="center"
            position="absolute"
            inset="0"
            color="ink.400"
            aria-label="Paciente sin foto"
          >
            <PawPrint size={36} />
          </Flex>
        )}
      </Box>

      <Card.Body p={{ base: "4", sm: "5" }} minW={0} flex="1" justifyContent="center">
        <Card.Title
          fontWeight="bold"
          color="ink.900"
          fontSize="lg"
          lineHeight="short"
          truncate
        >
          {paciente.nombre}
        </Card.Title>
        <Text fontSize="sm" color="ink.600" mt="0.5">
          {descripcion}
        </Text>
        <Text fontSize="xs" color="ink.500" mt="1">
          Responsable: {nombreResponsable(paciente)}
        </Text>

        {(requiereAislamiento || paciente.alergias) && (
          <Flex gap="1.5" wrap="wrap" mt="2.5">
            {requiereAislamiento && (
              <Badge colorPalette="orange" variant="subtle" size="sm">
                Requiere aislamiento
              </Badge>
            )}
            {paciente.alergias && (
              <Badge colorPalette="red" variant="subtle" size="sm">
                Alergias: {paciente.alergias}
              </Badge>
            )}
          </Flex>
        )}
      </Card.Body>
    </Card.Root>
  );
}

function AltaDialog({
  abierto,
  hospedajeId,
  paciente,
  motivoInicial,
  onClose,
}: {
  abierto: boolean;
  hospedajeId: number;
  paciente: string;
  motivoInicial: string;
  onClose: () => void;
}) {
  const alta = useDarAltaHospedaje();
  const [estado, setEstado] = useState<"alta" | "fallecido">("alta");
  const [motivoAlta, setMotivoAlta] = useState(motivoInicial);
  const [indicacionesAlta, setIndicacionesAlta] = useState("");
  const [error, setError] = useState("");

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");

    if (estado === "fallecido" && !motivoAlta.trim()) {
      setError("Indicá el motivo del fallecimiento.");
      return;
    }

    try {
      await alta.mutateAsync({
        id: hospedajeId,
        datos: {
          estado,
          motivoAlta: motivoAlta.trim() || null,
          indicacionesAlta: indicacionesAlta.trim() || null,
        },
      });
      toaster.success({
        title: estado === "alta" ? "Alta registrada" : "Estadía cerrada",
        description: `${paciente} salió del hospedaje.`,
      });
      onClose();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  return (
    <FormDialog
      abierto={abierto}
      onClose={onClose}
      titulo="Cerrar estadía"
      descripcion={`Registrá el alta de ${paciente}. Después de cerrar, la estadía queda sólo para consulta.`}
      textoConfirmar="Confirmar alta"
      guardando={alta.isPending}
      bloquearCierre={alta.isPending}
      onConfirmar={() => {
        const formulario = document.getElementById(
          "hospedaje-alta-form",
        ) as HTMLFormElement | null;
        formulario?.requestSubmit();
      }}
    >
      <form id="hospedaje-alta-form" onSubmit={enviar}>
        <Stack gap="4">
          {error && (
            <Alert status="error" title="No se pudo cerrar">
              {error}
            </Alert>
          )}

          <Field.Root ids={{ control: "hospedaje-alta-estado" }}>
            <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
              Resultado
            </Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field
                id="hospedaje-alta-estado"
                value={estado}
                onChange={(evento) =>
                  setEstado(evento.target.value as "alta" | "fallecido")
                }
              >
                <option value="alta">Alta</option>
                <option value="fallecido">Fallecimiento</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>

          <Field.Root ids={{ control: "hospedaje-alta-motivo" }}>
            <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
              Motivo
              {estado === "fallecido" && <Field.RequiredIndicator />}
            </Field.Label>
            <Textarea
              id="hospedaje-alta-motivo"
              value={motivoAlta}
              onChange={(evento) => setMotivoAlta(evento.target.value)}
              placeholder="Ej.: recuperación completa, traslado a otro centro, complicación..."
              rows={3}
              maxLength={10000}
            />
          </Field.Root>

          <Field.Root ids={{ control: "hospedaje-alta-indicaciones" }}>
            <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
              Indicaciones para el dueño
            </Field.Label>
            <Textarea
              id="hospedaje-alta-indicaciones"
              value={indicacionesAlta}
              onChange={(evento) => setIndicacionesAlta(evento.target.value)}
              placeholder="Medicación, controles, cuidados en casa."
              rows={3}
              maxLength={10000}
            />
          </Field.Root>
        </Stack>
      </form>
    </FormDialog>
  );
}

/* ───────────────────────────────── Bitácora ───────────────────────────────── */

type CampoNumerico =
  | "pesoKg"
  | "temperatura"
  | "frecuenciaCardiaca"
  | "frecuenciaRespiratoria";

/** Último control que midió ese signo (la lista no se asume ordenada). */
function ultimoRegistro(
  cuidados: HospedajeCuidado[],
  campo: CampoNumerico,
): HospedajeCuidado | null {
  return (
    [...cuidados]
      .filter((cuidado) => cuidado[campo] != null)
      .sort(
        (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
      )[0] ?? null
  );
}

function Bitacora({
  hospedajeId,
  cuidados,
  activo,
}: {
  hospedajeId: number;
  cuidados: HospedajeCuidado[];
  activo: boolean;
}) {
  const { puede } = useAuth();
  const registrar = useRegistrarCuidado(hospedajeId);
  const [abierta, setAbierta] = useState(false);
  const [tipo, setTipo] = useState<TipoCuidadoHospedaje>("control");
  const [peso, setPeso] = useState("");
  const [temperatura, setTemperatura] = useState("");
  const [frecuenciaCardiaca, setFrecuenciaCardiaca] = useState("");
  const [frecuenciaRespiratoria, setFrecuenciaRespiratoria] = useState("");
  const [estadoAnimo, setEstadoAnimo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [error, setError] = useState("");

  const puedeRegistrar = activo && puede("hospedaje.cuidados");

  const ordenados = [...cuidados].sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
  );
  const ultimos = [
    {
      campo: "pesoKg" as const,
      etiqueta: "Último peso",
      unidad: "kg",
      icono: Activity,
    },
    {
      campo: "temperatura" as const,
      etiqueta: "Última temperatura",
      unidad: "°C",
      icono: Thermometer,
    },
    {
      campo: "frecuenciaCardiaca" as const,
      etiqueta: "Frec. cardíaca",
      unidad: "lpm",
      icono: Activity,
    },
    {
      campo: "frecuenciaRespiratoria" as const,
      etiqueta: "Frec. respiratoria",
      unidad: "rpm",
      icono: Activity,
    },
  ]
    .map((item) => ({ ...item, registro: ultimoRegistro(cuidados, item.campo) }))
    .filter((item) => item.registro !== null);

  function numeroOpcional(valor: string) {
    const numero = Number(valor.replace(",", "."));
    return valor.trim() === "" || !Number.isFinite(numero) ? null : numero;
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError("");

    const datos: CuidadoFormData = {
      tipo,
      pesoKg: numeroOpcional(peso),
      temperatura: numeroOpcional(temperatura),
      frecuenciaCardiaca: numeroOpcional(frecuenciaCardiaca),
      frecuenciaRespiratoria: numeroOpcional(frecuenciaRespiratoria),
      estadoAnimo: estadoAnimo.trim() || null,
      descripcion: descripcion.trim() || null,
    };

    const tieneContenido =
      datos.descripcion ||
      datos.pesoKg != null ||
      datos.temperatura != null ||
      datos.frecuenciaCardiaca != null ||
      datos.frecuenciaRespiratoria != null ||
      datos.estadoAnimo;

    if (!tieneContenido) {
      setError("Registrá al menos una observación o un signo vital.");
      return;
    }

    try {
      await registrar.mutateAsync(datos);
      toaster.success({ title: "Control registrado" });
      setPeso("");
      setTemperatura("");
      setFrecuenciaCardiaca("");
      setFrecuenciaRespiratoria("");
      setEstadoAnimo("");
      setDescripcion("");
      setAbierta(false);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  return (
    <Stack gap="4">
      {ultimos.length > 0 && (
        <Grid
          templateColumns={{
            base: "repeat(2, minmax(0, 1fr))",
            md: `repeat(${Math.min(ultimos.length, 4)}, minmax(0, 1fr))`,
          }}
          gap="3"
        >
          {ultimos.map(({ campo, etiqueta, unidad, icono, registro }) => (
            <Indicador
              key={campo}
              icono={icono}
              etiqueta={etiqueta}
              valor={`${registro![campo]} ${unidad}`}
              ayuda={fechaHora(registro!.fecha)}
            />
          ))}
        </Grid>
      )}

      <Bloque
        icono={Activity}
        titulo="Bitácora de cuidados"
        acciones={
          puedeRegistrar ? (
            <Button
              size="xs"
              variant="outline"
              colorPalette="brand"
              onClick={() => setAbierta((valor) => !valor)}
            >
              <Plus size={14} /> Registrar control
            </Button>
          ) : null
        }
      >
        {puedeRegistrar && abierta && (
          <Card.Root
            asChild
            variant="subtle"
            bg="brand.subtle"
            borderWidth="1px"
            borderColor="brand.emphasized"
            mb="4"
          >
            <form onSubmit={enviar}>
              <Card.Body p="3.5">
                <Stack gap="3">
                  {error && (
                    <Alert status="error" title="No se pudo registrar">
                      {error}
                    </Alert>
                  )}

                  <Grid
                    templateColumns={{
                      base: "1fr",
                      md: "repeat(3, minmax(0, 1fr))",
                    }}
                    gap="3"
                  >
                    <Campo id="cuidado-tipo" etiqueta="Tipo">
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          id="cuidado-tipo"
                          value={tipo}
                          onChange={(evento) =>
                            setTipo(evento.target.value as TipoCuidadoHospedaje)
                          }
                        >
                          {TIPOS_CUIDADO.map((item) => (
                            <option key={item.valor} value={item.valor}>
                              {item.etiqueta}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </Campo>
                    <Campo id="cuidado-peso" etiqueta="Peso (kg)">
                      <Input
                        id="cuidado-peso"
                        type="number"
                        inputMode="decimal"
                        step="0.001"
                        min="0"
                        value={peso}
                        onChange={(evento) => setPeso(evento.target.value)}
                      />
                    </Campo>
                    <Campo id="cuidado-temperatura" etiqueta="Temperatura (°C)">
                      <Input
                        id="cuidado-temperatura"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        value={temperatura}
                        onChange={(evento) => setTemperatura(evento.target.value)}
                      />
                    </Campo>
                    <Campo id="cuidado-fc" etiqueta="Frec. cardíaca">
                      <Input
                        id="cuidado-fc"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={frecuenciaCardiaca}
                        onChange={(evento) =>
                          setFrecuenciaCardiaca(evento.target.value)
                        }
                      />
                    </Campo>
                    <Campo id="cuidado-fr" etiqueta="Frec. respiratoria">
                      <Input
                        id="cuidado-fr"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={frecuenciaRespiratoria}
                        onChange={(evento) =>
                          setFrecuenciaRespiratoria(evento.target.value)
                        }
                      />
                    </Campo>
                    <Campo id="cuidado-animo" etiqueta="Estado de ánimo">
                      <Input
                        id="cuidado-animo"
                        value={estadoAnimo}
                        onChange={(evento) => setEstadoAnimo(evento.target.value)}
                        placeholder="Ej.: tranquilo, decaído"
                        maxLength={40}
                      />
                    </Campo>
                  </Grid>

                  <Campo id="cuidado-descripcion" etiqueta="Observación">
                    <Textarea
                      id="cuidado-descripcion"
                      value={descripcion}
                      onChange={(evento) => setDescripcion(evento.target.value)}
                      placeholder="Qué se controló, qué comió, qué medicación se aplicó."
                      rows={2}
                      maxLength={10000}
                    />
                  </Campo>

                  <Flex justify="flex-end" gap="2">
                    <Button
                      size="sm"
                      variant="ghost"
                      type="button"
                      onClick={() => setAbierta(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      colorPalette="brand"
                      type="submit"
                      loading={registrar.isPending}
                    >
                      Guardar control
                    </Button>
                  </Flex>
                </Stack>
              </Card.Body>
            </form>
          </Card.Root>
        )}

        {ordenados.length === 0 ? (
          <Text fontSize="sm" color="ink.500">
            Todavía no hay controles registrados. La bitácora queda disponible
            mientras la estadía esté activa.
          </Text>
        ) : (
          <Box>
            {ordenados.map((cuidado, indice) => (
              <CuidadoItem
                key={cuidado.id}
                cuidado={cuidado}
                ultimo={indice === ordenados.length - 1}
              />
            ))}
          </Box>
        )}
      </Bloque>
    </Stack>
  );
}

const TONO_CUIDADO: Record<string, "warning" | "info" | "brand"> = {
  alimentacion: "warning",
  medicacion: "info",
  control: "brand",
};

/** Un registro de la bitácora, colgado de una línea de tiempo vertical. */
function CuidadoItem({
  cuidado,
  ultimo,
}: {
  cuidado: HospedajeCuidado;
  ultimo: boolean;
}) {
  const Icono =
    cuidado.tipo === "alimentacion"
      ? Utensils
      : cuidado.tipo === "medicacion"
        ? Pill
        : cuidado.tipo === "control"
          ? Activity
          : ClipboardList;
  const tono = TONO_CUIDADO[cuidado.tipo];

  return (
    <Flex gap="3" align="stretch">
      <Flex direction="column" align="center" flexShrink={0}>
        <Flex
          align="center"
          justify="center"
          w="8"
          h="8"
          borderRadius="full"
          bg={tono ? `${tono}.subtle` : "ink.100"}
          color={tono ? `${tono}.fg` : "ink.600"}
        >
          <Icono size={15} />
        </Flex>
        {!ultimo && <Box flex="1" w="2px" bg="ink.100" my="1" />}
      </Flex>

      <Box flex="1" minW={0} pb={ultimo ? "0" : "4"}>
        <Flex align="center" gap="2" wrap="wrap">
          <Text fontSize="sm" fontWeight="semibold" color="ink.900">
            {etiquetaTipoCuidado(cuidado.tipo)}
          </Text>
          <Text fontSize="xs" color="ink.500">
            {fechaHora(cuidado.fecha)}
          </Text>
          <Text fontSize="xs" color="ink.400">
            · {cuidado.usuario.nombre} {cuidado.usuario.apellido}
          </Text>
        </Flex>

        <Flex gap="1.5" wrap="wrap" mt="1">
          <Signo etiqueta="Peso" valor={cuidado.pesoKg} unidad="kg" />
          <Signo etiqueta="Temp." valor={cuidado.temperatura} unidad="°C" />
          <Signo etiqueta="FC" valor={cuidado.frecuenciaCardiaca} unidad="lpm" />
          <Signo etiqueta="FR" valor={cuidado.frecuenciaRespiratoria} unidad="rpm" />
          {cuidado.estadoAnimo && (
            <Badge size="sm" variant="subtle" colorPalette="gray">
              {cuidado.estadoAnimo}
            </Badge>
          )}
        </Flex>

        {cuidado.descripcion && (
          <Text fontSize="sm" color="ink.700" mt="1.5" whiteSpace="pre-wrap">
            {cuidado.descripcion}
          </Text>
        )}
      </Box>
    </Flex>
  );
}

function Signo({
  etiqueta,
  valor,
  unidad,
}: {
  etiqueta: string;
  valor: string | number | null;
  unidad: string;
}) {
  if (valor == null) return null;
  return (
    <Badge size="sm" variant="subtle" colorPalette="brand">
      {etiqueta}: {valor} {unidad}
    </Badge>
  );
}

/* ───────────────────────────── Piezas de presentación ───────────────────────────── */

/** Bloque de contenido: `Card` con un encabezado de icono, título y acciones. */
function Bloque({
  icono: Icono,
  titulo,
  acciones,
  children,
}: {
  icono: LucideIcon;
  titulo: string;
  acciones?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root variant="outline" bg="surface">
      <Card.Header pb="0">
        <Flex align="center" gap="2.5" wrap="wrap">
          <Flex
            align="center"
            justify="center"
            w="8"
            h="8"
            borderRadius="lg"
            bg="brand.subtle"
            color="brand.fg"
          >
            <Icono size={16} />
          </Flex>
          <Card.Title fontSize="sm" fontWeight="semibold" color="ink.900" flex="1">
            {titulo}
          </Card.Title>
          {acciones}
        </Flex>
      </Card.Header>
      <Card.Body pt="4">{children}</Card.Body>
    </Card.Root>
  );
}

/** Lista de datos (`DataList`): etiqueta arriba, valor abajo. */
function ListaDatos({
  columnas = false,
  children,
}: {
  columnas?: boolean;
  children: ReactNode;
}) {
  return (
    <DataList.Root
      orientation="vertical"
      gap="4"
      display={columnas ? "grid" : "flex"}
      gridTemplateColumns={
        columnas
          ? {
              base: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              lg: "repeat(3, minmax(0, 1fr))",
            }
          : undefined
      }
    >
      {children}
    </DataList.Root>
  );
}

function DatoLista({
  icono: Icono,
  titulo,
  valor,
  texto = false,
  ancho = false,
}: {
  icono?: LucideIcon;
  titulo: string;
  valor: string | null | undefined;
  /** Texto largo: respeta saltos de línea y muestra "Sin registrar" si falta. */
  texto?: boolean;
  ancho?: boolean;
}) {
  return (
    <DataList.Item gridColumn={ancho ? "1 / -1" : undefined} minW={0}>
      <DataList.ItemLabel
        display="flex"
        alignItems="center"
        gap="1.5"
        fontSize="xs"
        color="ink.500"
      >
        {Icono && <Icono size={13} />}
        {titulo}
      </DataList.ItemLabel>
      <DataList.ItemValue
        fontSize="sm"
        fontWeight={texto ? "normal" : "medium"}
        color={valor ? "ink.900" : "ink.400"}
        whiteSpace={texto ? "pre-wrap" : undefined}
        wordBreak="break-word"
      >
        {valor || (texto ? "Sin registrar" : "Sin datos")}
      </DataList.ItemValue>
    </DataList.Item>
  );
}

function Campo({
  id,
  etiqueta,
  children,
}: {
  id: string;
  etiqueta: string;
  children: ReactNode;
}) {
  return (
    <Field.Root ids={{ control: id }}>
      <Field.Label fontSize="xs" fontWeight="medium" color="ink.700">
        {etiqueta}
      </Field.Label>
      {children}
    </Field.Root>
  );
}

function signosIngreso(hospedaje: {
  pesoIngresoKg: string | number | null;
  temperaturaIngreso: string | number | null;
}) {
  const partes = [
    hospedaje.pesoIngresoKg != null ? `${hospedaje.pesoIngresoKg} kg` : null,
    hospedaje.temperaturaIngreso != null
      ? `${hospedaje.temperaturaIngreso} °C`
      : null,
  ].filter(Boolean);

  return partes.length ? partes.join(" · ") : "Sin registrar";
}