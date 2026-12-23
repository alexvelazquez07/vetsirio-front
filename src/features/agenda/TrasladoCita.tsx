import {
  Badge, Box, Button, Card, Flex, Grid, HStack, Input, NativeSelect,
  RadioCard, Text, Timeline,
} from "@chakra-ui/react";
import {
  Car, Check, Home, MapPin, PackageCheck, Store, Truck, UserRound,
} from "lucide-react";
import { useState } from "react";

import {
  atencionIniciadaCita,
  citaListaParaRetirar,
  recepcionCompletadaCita,
  recogidaCompletadaCita,
  retiroCompletadoCita,
} from "./agenda.service";
import type {
  CitaAgenda,
  DatosTrasladoCita,
  EstadoTrasladoCita,
  ModoTrasladoCita,
  PersonalTrasladoAgenda,
} from "./agenda.service";

const fechaCorta = (iso: string) =>
  new Intl.DateTimeFormat("es-PY", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZone: "America/Asuncion",
  }).format(new Date(iso));

const nombre = (p: { nombre: string; apellido: string }) =>
  `${p.nombre} ${p.apellido}`.trim();

/* ───────────────────────── Piezas compartidas ───────────────────────── */

type Opcion = {
  value: ModoTrasladoCita;
  titulo: string;
  detalle: string;
  icono: typeof Car;
};

const OPCIONES_IDA: Opcion[] = [
  { value: "cliente", titulo: "La trae el dueño", detalle: "Llega al local", icono: UserRound },
  { value: "veterinaria", titulo: "La buscamos", detalle: "Vamos a su casa", icono: Car },
];

const OPCIONES_VUELTA: Opcion[] = [
  { value: "cliente", titulo: "La retira el dueño", detalle: "Pasa por el local", icono: Store },
  { value: "veterinaria", titulo: "La llevamos", detalle: "Entrega a domicilio", icono: Truck },
];

/** Dos tarjetas grandes para elegir: se entiende sin leer ayudas. */
function ElegirModo({
  titulo, opciones, valor, alCambiar, deshabilitado,
}: {
  titulo: string;
  opciones: Opcion[];
  valor: ModoTrasladoCita;
  alCambiar: (v: ModoTrasladoCita) => void;
  deshabilitado?: boolean;
}) {
  return (
    <RadioCard.Root
      value={valor}
      onValueChange={(d) => alCambiar(d.value as ModoTrasladoCita)}
      colorPalette="brand"
      size="sm"
      disabled={deshabilitado}
    >
      <RadioCard.Label fontSize="sm" fontWeight="semibold">{titulo}</RadioCard.Label>
      <Grid templateColumns="1fr 1fr" gap="2">
        {opciones.map(({ value, titulo, detalle, icono: Icono }) => (
          <RadioCard.Item key={value} value={value} bg="surface">
            <RadioCard.ItemHiddenInput />
            <RadioCard.ItemControl>
              <RadioCard.ItemContent gap="1">
                <Icono size={20} />
                <RadioCard.ItemText>{titulo}</RadioCard.ItemText>
                <RadioCard.ItemDescription fontSize="xs">{detalle}</RadioCard.ItemDescription>
              </RadioCard.ItemContent>
              <RadioCard.ItemIndicator />
            </RadioCard.ItemControl>
          </RadioCard.Item>
        ))}
      </Grid>
    </RadioCard.Root>
  );
}

function Etiquetado({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <Box as="label" display="block">
      <Text fontSize="xs" fontWeight="semibold" mb="1">{etiqueta}</Text>
      {children}
    </Box>
  );
}

/* ───────────────────────── Formulario de la cita ───────────────────────── */

export interface ValoresTraslado {
  ida: ModoTrasladoCita;
  vuelta: ModoTrasladoCita;
  direccion: string;
  referencia: string;
  horaRecogida: string;
  horaRetiro: string;
  personalRecogidaId: string;
  personalRetiroId: string;
}

export function FormularioTraslado({
  valores,
  cambiar,
  personal,
  errorPersonal,
}: {
  valores: ValoresTraslado;
  cambiar: { [K in keyof ValoresTraslado]: (v: ValoresTraslado[K]) => void };
  personal: PersonalTrasladoAgenda[];
  errorPersonal?: string;
}) {
  const buscamos = valores.ida === "veterinaria";
  const llevamos = valores.vuelta === "veterinaria";

  const campo = (
    clave: "direccion" | "referencia" | "horaRecogida" | "horaRetiro",
    etiqueta: string,
    extra: React.ComponentProps<typeof Input> = {},
  ) => (
    <Etiquetado etiqueta={etiqueta}>
      <Input
        size="sm"
        bg="surface"
        value={valores[clave]}
        onChange={(e) => cambiar[clave](e.target.value)}
        {...extra}
      />
    </Etiquetado>
  );

  const selectorPersonal = (
    clave: "personalRecogidaId" | "personalRetiroId",
    etiqueta: string,
  ) => (
    <Etiquetado etiqueta={etiqueta}>
      <NativeSelect.Root size="sm">
        <NativeSelect.Field
          bg="surface"
          value={valores[clave]}
          onChange={(e) => cambiar[clave](e.target.value)}
        >
          <option value="">Sin asignar</option>
          {personal.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {nombre(p)}{p.rol?.nombre ? ` · ${p.rol.nombre}` : ""}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </Etiquetado>
  );

  return (
    <Card.Root variant="outline" size="sm" bg="ink.50">
      <Card.Body gap="4">
        <ElegirModo titulo="1. ¿Cómo llega?" opciones={OPCIONES_IDA} valor={valores.ida} alCambiar={cambiar.ida} />
        {buscamos && (
          <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="3">
            {campo("horaRecogida", "¿Cuándo la buscamos?", { type: "datetime-local" })}
            {selectorPersonal("personalRecogidaId", "¿Quién la busca?")}
          </Grid>
        )}

        <ElegirModo titulo="2. ¿Cómo vuelve a casa?" opciones={OPCIONES_VUELTA} valor={valores.vuelta} alCambiar={cambiar.vuelta} />
        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="3">
          {campo("horaRetiro", llevamos ? "Hora de entrega" : "Hora estimada de retiro", { type: "datetime-local" })}
          {llevamos && selectorPersonal("personalRetiroId", "¿Quién la lleva?")}
        </Grid>

        {(buscamos || llevamos) && (
          <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="3" pt="3" borderTopWidth="1px">
            {campo("direccion", "Dirección *", { placeholder: "Calle, número, barrio", maxLength: 255 })}
            {campo("referencia", "Referencia", { placeholder: "Portón verde, timbre…", maxLength: 255 })}
          </Grid>
        )}
        {errorPersonal && (
          <Text fontSize="xs" color="danger.fg" role="alert">
            No se pudo cargar el personal: {errorPersonal}
          </Text>
        )}
      </Card.Body>
    </Card.Root>
  );
}

/* ───────────────────────── Seguimiento (detalle) ───────────────────────── */

type Estado = "hecho" | "actual" | "espera";

function Paso({
  estado, icono: Icono, titulo, detalle, children,
}: {
  estado: Estado;
  icono: typeof Car;
  titulo: string;
  detalle: string;
  children?: React.ReactNode;
}) {
  const paleta = estado === "hecho" ? "success" : estado === "actual" ? "brand" : "gray";

  return (
    <Timeline.Item>
      <Timeline.Connector>
        <Timeline.Separator />
        <Timeline.Indicator
          colorPalette={paleta}
          bg={estado === "espera" ? "ink.100" : "colorPalette.solid"}
          color={estado === "espera" ? "ink.500" : "white"}
        >
          {estado === "hecho" ? <Check size={14} /> : <Icono size={14} />}
        </Timeline.Indicator>
      </Timeline.Connector>
      <Timeline.Content pb="4">
        <Timeline.Title color={estado === "espera" ? "ink.500" : "ink.900"}>{titulo}</Timeline.Title>
        <Timeline.Description>{detalle}</Timeline.Description>
        {children && <HStack wrap="wrap" mt="1">{children}</HStack>}
      </Timeline.Content>
    </Timeline.Item>
  );
}

export function DetalleTrasladoCita({
  cita,
  puedeEditar,
  guardando,
  alActualizarTraslado,
  alCambiarEstadoTraslado,
  alMarcarLista,
  alRecibir,
  recibiendo,
}: {
  cita: CitaAgenda;
  puedeEditar: boolean;
  guardando: boolean;
  alActualizarTraslado: (datos: Partial<DatosTrasladoCita>) => void;
  alCambiarEstadoTraslado: (
    tramo: "recogida" | "retiro",
    estado: Exclude<EstadoTrasladoCita, "no_aplica">,
  ) => void;
  alMarcarLista: (listo: boolean) => void;
  alRecibir: () => void;
  recibiendo: boolean;
}) {
  const [pidiendoDireccion, setPidiendoDireccion] = useState(false);
  const [direccion, setDireccion] = useState(cita.trasladoDireccion ?? "");

  const suspendida = cita.estado === "cancelada" || cita.estado === "no_asistio";
  const puedeTocar = puedeEditar && !suspendida;
  const buscamos = cita.trasladoIda === "veterinaria";
  const llevamos = cita.trasladoVuelta === "veterinaria";
  const atencionIniciada = atencionIniciadaCita(cita);
  const atendida = cita.estado === "atendida";
  const retirada = retiroCompletadoCita(cita);
  const lista = retirada || citaListaParaRetirar(cita);
  const recepcionada = recepcionCompletadaCita(cita);
  const llego = buscamos ? recogidaCompletadaCita(cita) : recepcionada;
  const avisoParaContinuar =
    cita.estado === "pendiente"
      ? buscamos
        ? "Confirmá la cita, iniciá la atención y marcala como atendida para continuar."
        : "Confirmá la cita, recibí la mascota y marcala como atendida para continuar."
      : cita.estado === "confirmada"
        ? buscamos
          ? "Presioná «Iniciar atención» y luego «Marcar atendida» para continuar."
          : "Recibí la mascota y luego presioná «Marcar atendida» para continuar."
        : "Presioná «Marcar atendida» para continuar.";

  // Un solo mensaje grande que responde "¿en qué está la mascota?".
  const [mensaje, tono] = suspendida
    ? ["Traslado suspendido", "gray"]
    : retirada
      ? [llevamos ? "Entregada en su casa" : "Ya fue retirada", "success"]
      : cita.estadoRetiro === "en_camino"
        ? ["En camino a casa", "info"]
        : lista
          ? [llevamos ? "Lista: hay que llevarla" : "Lista: esperando al dueño", "warning"]
          : cita.estadoRecogida === "en_camino"
            ? ["Vamos a buscarla", "info"]
            : buscamos && !llego
              ? ["Falta ir a buscarla", "warning"]
              : llego
                ? [buscamos ? "En la veterinaria" : "Recepcionada en el local", "info"]
                : ["Esperando que llegue", "gray"];

  const accion = (
    texto: string,
    alHacer: () => void,
    variante: "solid" | "outline" | "ghost" = "solid",
    cargando = guardando,
  ) => (
    <Button
      size="xs"
      variant={variante}
      colorPalette="brand"
      loading={cargando}
      disabled={cargando}
      onClick={alHacer}
    >
      {texto}
    </Button>
  );

  function elegirVuelta(vuelta: ModoTrasladoCita) {
    setPidiendoDireccion(false);
    if (vuelta === cita.trasladoVuelta) return;
    if (vuelta === "veterinaria" && !cita.trasladoDireccion) {
      setPidiendoDireccion(true);
      return;
    }
    alActualizarTraslado({ vuelta });
  }

  return (
    <Card.Root variant="outline" size="sm" mb="4" overflow="hidden">
      <Flex bg={`${tono}.subtle`} color={`${tono}.fg`} align="center" gap="2" px="4" py="3" role="status">
        <PackageCheck size={20} />
        <Text fontWeight="bold">{mensaje}</Text>
      </Flex>

      <Card.Body gap="3">
        {(buscamos || llevamos) && cita.trasladoDireccion && (
          <HStack align="flex-start" fontSize="xs" color="ink.600">
            <MapPin size={14} />
            <Text>
              {cita.trasladoDireccion}
              {cita.trasladoReferencia ? ` · ${cita.trasladoReferencia}` : ""}
            </Text>
          </HStack>
        )}

        <Timeline.Root size="md">
          <Paso
            estado={llego ? "hecho" : "actual"}
            icono={buscamos ? Car : recepcionada ? Check : Home}
            titulo={buscamos ? "Recogida a domicilio" : recepcionada ? "Recepcionada" : "La trae el dueño"}
            detalle={[
              cita.recogidaEn
                ? `Recogida ${fechaCorta(cita.recogidaEn)}`
                : buscamos && cita.trasladoHoraRecogida
                  ? `Programada ${fechaCorta(cita.trasladoHoraRecogida)}`
                  : llego ? "En el local" : "Pendiente",
              cita.trasladoPersonalRecogida && nombre(cita.trasladoPersonalRecogida),
            ].filter(Boolean).join(" · ")}
          >
            {recepcionada && (
              <Badge size="xs" variant="subtle" colorPalette="success" gap="1">
                <Check size={11} />
                Recepcionada
              </Badge>
            )}
            {puedeTocar && !buscamos && !llego &&
              (cita.estado === "confirmada" ? (
                accion("Recibir mascota", alRecibir, "solid", recibiendo)
              ) : (
                <Text fontSize="xs" color="ink.500">
                  Confirmá la cita para poder recibirla.
                </Text>
              ))}
            {puedeTocar && buscamos && (
              <>
                {cita.estadoRecogida === "pendiente" &&
                  accion("Salir a buscar", () => alCambiarEstadoTraslado("recogida", "en_camino"))}
                {cita.estadoRecogida === "en_camino" &&
                  accion("Ya la tenemos", () => alCambiarEstadoTraslado("recogida", "completado"))}
                {cita.estadoRecogida === "completado" &&
                  accion("Deshacer", () => alCambiarEstadoTraslado("recogida", "pendiente"), "ghost")}
              </>
            )}
          </Paso>

          <Paso
            estado={lista ? "hecho" : atendida ? "actual" : "espera"}
            icono={PackageCheck}
            titulo="Lista para retirar"
            detalle={
              cita.listoEn
                ? `Desde ${fechaCorta(cita.listoEn)}`
                : atendida
                  ? "Marcala como lista para retirar"
                  : !atencionIniciada
                    ? "Pendiente de iniciar la atención"
                    : "En atención"
            }
          >
            {puedeTocar && !retirada &&
              (atendida ? (
                cita.listoEn
                  ? accion("Quitar marca", () => alMarcarLista(false), "ghost")
                  : accion("Marcar como lista", () => alMarcarLista(true), "solid")
              ) : (
                <Text fontSize="xs" color="ink.500">
                  {avisoParaContinuar}
                </Text>
              ))}
          </Paso>

          <Paso
            estado={retirada ? "hecho" : lista ? "actual" : "espera"}
            icono={llevamos ? Truck : Store}
            titulo={llevamos ? "Entrega a domicilio" : "Retiro en el local"}
            detalle={[
              cita.retiradaEn
                ? `${llevamos ? "Entregada" : "Retirada"} ${fechaCorta(cita.retiradaEn)}`
                : cita.trasladoHoraRetiro
                  ? `Programado ${fechaCorta(cita.trasladoHoraRetiro)}`
                  : "Sin hora definida",
              llevamos && cita.trasladoPersonalRetiro && nombre(cita.trasladoPersonalRetiro),
            ].filter(Boolean).join(" · ")}
          >
            {puedeTocar && atendida && (lista || cita.estadoRetiro === "en_camino") && !retirada && (
              <>
                {llevamos && cita.estadoRetiro === "pendiente" &&
                  accion("Salir a entregar", () => alCambiarEstadoTraslado("retiro", "en_camino"))}
                {cita.estadoRetiro !== "no_aplica" &&
                  accion(
                    llevamos ? "Ya la entregamos" : "El dueño la retiró",
                    () => alCambiarEstadoTraslado("retiro", "completado"),
                    llevamos && cita.estadoRetiro === "pendiente" ? "outline" : "solid",
                  )}
              </>
            )}
            {puedeTocar && retirada &&
              accion("Deshacer", () => alCambiarEstadoTraslado("retiro", "pendiente"), "ghost")}
          </Paso>
        </Timeline.Root>

        {puedeTocar && !retirada && (
          <ElegirModo
            titulo="¿Cambió el plan de vuelta?"
            opciones={OPCIONES_VUELTA}
            valor={pidiendoDireccion ? "veterinaria" : cita.trasladoVuelta}
            alCambiar={elegirVuelta}
            deshabilitado={guardando || recibiendo}
          />
        )}

        {pidiendoDireccion && (
          <Flex gap="2" align="flex-end">
            <Box flex="1">
              <Etiquetado etiqueta="Dirección de entrega">
                <Input size="sm" maxLength={255} value={direccion} onChange={(e) => setDireccion(e.target.value)} />
              </Etiquetado>
            </Box>
            <Button
              size="sm"
              colorPalette="brand"
              disabled={!direccion.trim()}
              loading={guardando}
              onClick={() => {
                alActualizarTraslado({ vuelta: "veterinaria", direccion: direccion.trim() });
                setPidiendoDireccion(false);
              }}
            >
              Confirmar
            </Button>
          </Flex>
        )}
        {suspendida && <Badge alignSelf="flex-start">Cita sin traslado activo</Badge>}
      </Card.Body>
    </Card.Root>
  );
}