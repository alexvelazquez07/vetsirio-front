import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Input,
  NativeSelect,
  Skeleton,
  Stack,
  Switch,
  Text,
  Textarea,
  chakra,
} from "@chakra-ui/react";
import {
  ClipboardList,
  MapPin,
  PawPrint,
  Phone,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { FormDialog } from "@/components/data/FormDialog";
import { Alert } from "@/components/ui/alert";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import { MoneyInput } from "@/components/fields/MoneyInput";
import { formatMoneda } from "@/lib/formato";
import type { Hospedaje, TipoHospedaje } from "@/types/dominio";
import {
  TIPOS_HOSPEDAJE,
  diasEstimados,
  useActualizarHospedaje,
  useBuscarPacientesHospedaje,
  useCrearHospedaje,
  useResponsablesHospedaje,
  type HospedajeActualizacion,
  type HospedajeFormData,
  type PacienteHospedaje,
} from "./hospedaje.service";
import { AvatarMascota } from "@/components/data/FotoMascota";
import {
  desdeISOFechaHora,
  nombreResponsable,
  paraInputFecha,
  paraInputFechaHora,
} from "./hospedaje.utils";

interface Errores {
  pacienteId?: string;
  motivo?: string;
  fechaIngreso?: string;
  altaPrevista?: string;
}

interface HospedajeFormProps {
  abierto: boolean;
  hospedaje?: Hospedaje | null;
  onClose: () => void;
  onGuardado?: (hospedaje: Hospedaje) => void;
}

const ID_PACIENTE = "hospedaje-paciente";
const LISTA_PACIENTES = "hospedaje-lista-pacientes";
const ID_FORMULARIO = "hospedaje-form";

export function HospedajeForm({
  abierto,
  hospedaje,
  onClose,
  onGuardado,
}: HospedajeFormProps) {
  const { puede } = useAuth();
  const crear = useCrearHospedaje();
  const actualizar = useActualizarHospedaje();
  const responsables = useResponsablesHospedaje();

  const [pacienteSeleccionado, setPacienteSeleccionado] =
    useState<PacienteHospedaje | null>(null);
  const [textoPaciente, setTextoPaciente] = useState("");
  const [listaAbierta, setListaAbierta] = useState(false);

  const [tipo, setTipo] = useState<TipoHospedaje>("hospedaje");
  const [estadoInicial, setEstadoInicial] = useState<
    "internado" | "observacion"
  >("internado");
  const [veterinarioId, setVeterinarioId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [diagnostico, setDiagnostico] = useState("");
  const [fechaIngreso, setFechaIngreso] = useState(paraInputFechaHora(new Date()));
  const [altaPrevista, setAltaPrevista] = useState("");
  const [sector, setSector] = useState("");
  const [jaula, setJaula] = useState("");
  const [requiereAislamiento, setRequiereAislamiento] = useState(false);
  const [pesoIngreso, setPesoIngreso] = useState("");
  const [temperaturaIngreso, setTemperaturaIngreso] = useState("");
  const [tarifaDiaria, setTarifaDiaria] = useState<number | null>(null);
  const [contactoNombre, setContactoNombre] = useState("");
  const [contactoTelefono, setContactoTelefono] = useState("");
  const [autorizaRetiro, setAutorizaRetiro] = useState("");
  const [pertenencias, setPertenencias] = useState("");
  const [indicaciones, setIndicaciones] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [errores, setErrores] = useState<Errores>({});
  const [errorFormulario, setErrorFormulario] = useState("");

  const busquedaPacientes = useBuscarPacientesHospedaje(textoPaciente);
  const resultados = busquedaPacientes.data ?? [];
  const mostrarLista =
    listaAbierta && textoPaciente.trim().length >= 2 && !pacienteSeleccionado;

  const guardando = crear.isPending || actualizar.isPending;
  const dias = diasEstimados(fechaIngreso, altaPrevista || null);
  const totalEstimado =
    tarifaDiaria != null && dias > 0 ? tarifaDiaria * dias : null;

  useEffect(() => {
    if (!abierto) return;

    setErrores({});
    setErrorFormulario("");
    setListaAbierta(false);

    if (!hospedaje) {
      setPacienteSeleccionado(null);
      setTextoPaciente("");
      setTipo("hospedaje");
      setEstadoInicial("internado");
      setVeterinarioId("");
      setMotivo("");
      setDiagnostico("");
      setFechaIngreso(paraInputFechaHora(new Date()));
      setAltaPrevista("");
      setSector("");
      setJaula("");
      setRequiereAislamiento(false);
      setPesoIngreso("");
      setTemperaturaIngreso("");
      setTarifaDiaria(null);
      setContactoNombre("");
      setContactoTelefono("");
      setAutorizaRetiro("");
      setPertenencias("");
      setIndicaciones("");
      setObservaciones("");
      return;
    }

    setPacienteSeleccionado(hospedaje.paciente);
    setTextoPaciente(hospedaje.paciente.nombre);
    setTipo(hospedaje.tipo);
    setEstadoInicial(
      hospedaje.estado === "observacion" ? "observacion" : "internado",
    );
    setVeterinarioId(
      hospedaje.veterinarioId ? String(hospedaje.veterinarioId) : "",
    );
    setMotivo(hospedaje.motivo);
    setDiagnostico(hospedaje.diagnostico ?? "");
    setFechaIngreso(desdeISOFechaHora(hospedaje.fechaIngreso));
    setAltaPrevista(paraInputFecha(hospedaje.altaPrevista));
    setSector(hospedaje.sector ?? "");
    setJaula(hospedaje.jaula ?? "");
    setRequiereAislamiento(hospedaje.requiereAislamiento);
    setPesoIngreso(
      hospedaje.pesoIngresoKg != null ? String(hospedaje.pesoIngresoKg) : "",
    );
    setTemperaturaIngreso(
      hospedaje.temperaturaIngreso != null
        ? String(hospedaje.temperaturaIngreso)
        : "",
    );
    setTarifaDiaria(
      hospedaje.tarifaDiaria != null ? Number(hospedaje.tarifaDiaria) : null,
    );
    setContactoNombre(hospedaje.contactoEmergenciaNombre ?? "");
    setContactoTelefono(hospedaje.contactoEmergenciaTelefono ?? "");
    setAutorizaRetiro(hospedaje.autorizaRetiro ?? "");
    setPertenencias(hospedaje.pertenencias ?? "");
    setIndicaciones(hospedaje.indicaciones ?? "");
    setObservaciones(hospedaje.observaciones ?? "");
  }, [abierto, hospedaje]);

  function limpiarError(campo: keyof Errores) {
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
    setErrorFormulario("");
  }

  function elegirPaciente(paciente: PacienteHospedaje) {
    setPacienteSeleccionado(paciente);
    setTextoPaciente(paciente.nombre);
    setListaAbierta(false);
    limpiarError("pacienteId");
  }

  function quitarPaciente() {
    setPacienteSeleccionado(null);
    setTextoPaciente("");
  }

  function numeroOpcional(valor: string) {
    const numero = Number(valor.replace(",", "."));
    return valor.trim() === "" || !Number.isFinite(numero) ? null : numero;
  }

  function validar(): Errores {
    const nuevos: Errores = {};

    if (!pacienteSeleccionado) {
      nuevos.pacienteId = "Seleccioná el paciente que queda en hospedaje.";
    }
    if (!motivo.trim()) {
      nuevos.motivo = "Indicá el motivo del ingreso.";
    }
    if (!fechaIngreso || Number.isNaN(new Date(fechaIngreso).getTime())) {
      nuevos.fechaIngreso = "Ingresá una fecha de ingreso válida.";
    }
    if (
      altaPrevista &&
      fechaIngreso &&
      new Date(`${altaPrevista}T12:00:00`) < new Date(fechaIngreso)
    ) {
      nuevos.altaPrevista =
        "La fecha prevista de alta no puede ser anterior al ingreso.";
    }

    return nuevos;
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorFormulario("");

    if (!puede(hospedaje ? "hospedaje.editar" : "hospedaje.crear")) {
      setErrorFormulario("Tu rol no tiene permiso para guardar hospedajes.");
      return;
    }

    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    if (!pacienteSeleccionado) return;

    const base: HospedajeActualizacion = {
      veterinarioId: veterinarioId ? Number(veterinarioId) : null,
      tipo,
      motivo: motivo.trim(),
      diagnostico: diagnostico.trim() || null,
      fechaIngreso: new Date(fechaIngreso).toISOString(),
      altaPrevista: altaPrevista || null,
      jaula: jaula.trim() || null,
      sector: sector.trim() || null,
      requiereAislamiento,
      pesoIngresoKg: numeroOpcional(pesoIngreso),
      temperaturaIngreso: numeroOpcional(temperaturaIngreso),
      tarifaDiaria,
      contactoEmergenciaNombre: contactoNombre.trim() || null,
      contactoEmergenciaTelefono: contactoTelefono.trim() || null,
      autorizaRetiro: autorizaRetiro.trim() || null,
      pertenencias: pertenencias.trim() || null,
      indicaciones: indicaciones.trim() || null,
      observaciones: observaciones.trim() || null,
    };

    try {
      const guardado = hospedaje
        ? await actualizar.mutateAsync({ id: hospedaje.id, datos: base })
        : await crear.mutateAsync({
            ...base,
            pacienteId: pacienteSeleccionado.id,
            estado: estadoInicial,
          } satisfies HospedajeFormData);

      toaster.success({
        title: hospedaje ? "Hospedaje actualizado" : "Ingreso registrado",
        description: `${pacienteSeleccionado.nombre} quedó registrado correctamente.`,
      });
      onGuardado?.(guardado);
      onClose();
    } catch (error) {
      setErrorFormulario(mensajeDeError(error));
    }
  }

  return (
    <FormDialog
      abierto={abierto}
      onClose={onClose}
      titulo={hospedaje ? "Editar hospedaje" : "Nuevo ingreso"}
      descripcion={
        hospedaje
          ? "Actualizá los datos de la estadía. La bitácora se registra desde el detalle."
          : "Registrá el ingreso del paciente y las indicaciones para el turno."
      }
      textoConfirmar={hospedaje ? "Guardar cambios" : "Registrar ingreso"}
      guardando={guardando}
      bloquearCierre={guardando}
      onConfirmar={() => {
        const formulario = document.getElementById(
          ID_FORMULARIO,
        ) as HTMLFormElement | null;
        formulario?.requestSubmit();
      }}
      ancho="2xl"
    >
      <form id={ID_FORMULARIO} onSubmit={enviar}>
        <Stack gap="5">
          {errorFormulario && (
            <Alert status="error" rounded="md" title="No se pudo guardar">
              {errorFormulario}
            </Alert>
          )}

          <Alert status="info" rounded="md">
            <Wallet size={16} />
            <Text fontSize="xs">
              La tarifa diaria es informativa: el cobro real se hace emitiendo
              una venta desde Ventas.
            </Text>
          </Alert>

          <Seccion
            icono={PawPrint}
            titulo="Paciente"
            descripcion="¿Quién queda internado o en hospedaje?"
          >
            {pacienteSeleccionado ? (
              <Flex
                align="center"
                gap="3"
                p="3"
                borderWidth="1px"
                borderColor="brand.emphasized"
                bg="brand.subtle"
                borderRadius="lg"
                wrap="wrap"
              >
                <AvatarMascota
                  nombre={pacienteSeleccionado.nombre}
                  fotoUrl={pacienteSeleccionado.fotoUrl}
                  size="md"
                />
                <Box minW="0" flex="1">
                  <Flex align="center" gap="2" wrap="wrap">
                    <Text fontWeight="semibold" color="brand.fg" truncate>
                      {pacienteSeleccionado.nombre}
                    </Text>
                    {pacienteSeleccionado.especie?.nombre && (
                      <Badge colorPalette="brand" variant="subtle" size="sm">
                        {pacienteSeleccionado.especie.nombre}
                      </Badge>
                    )}
                    {pacienteSeleccionado.alergias && (
                      <Badge colorPalette="red" variant="subtle" size="sm">
                        Alergias
                      </Badge>
                    )}
                  </Flex>
                  <Text fontSize="xs" color="brand.fg" mt="0.5" truncate>
                    Responsable: {nombreResponsable(pacienteSeleccionado)}
                  </Text>
                </Box>
                {!hospedaje && (
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    colorPalette="brand"
                    onClick={quitarPaciente}
                  >
                    Cambiar
                  </Button>
                )}
              </Flex>
            ) : (
              <Campo
                id={ID_PACIENTE}
                etiqueta="Buscar paciente"
                requerido
                error={errores.pacienteId}
                ayuda="Escribí al menos 2 letras del nombre del paciente o de su responsable."
              >
                <Box
                  position="relative"
                  w="full"
                  onBlur={(evento: React.FocusEvent<HTMLElement>) => {
                    if (
                      !evento.currentTarget.contains(
                        evento.relatedTarget as Node | null,
                      )
                    ) {
                      setListaAbierta(false);
                    }
                  }}
                >
                  <Input
                    id={ID_PACIENTE}
                    value={textoPaciente}
                    onChange={(evento) => {
                      setTextoPaciente(evento.target.value);
                      setListaAbierta(true);
                      setPacienteSeleccionado(null);
                      limpiarError("pacienteId");
                    }}
                    onFocus={() => setListaAbierta(true)}
                    onKeyDown={(evento) => {
                      if (evento.key === "Escape") {
                        evento.stopPropagation();
                        setListaAbierta(false);
                      }
                      if (evento.key === "Enter" && mostrarLista) {
                        evento.preventDefault();
                        const primero = resultados[0];
                        if (primero) elegirPaciente(primero);
                      }
                    }}
                    placeholder="Ej.: Luna, o el nombre del responsable"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={mostrarLista}
                    aria-controls={LISTA_PACIENTES}
                    aria-autocomplete="list"
                    ps="9"
                  />
                  <Box
                    position="absolute"
                    left="3"
                    top="50%"
                    transform="translateY(-50%)"
                    color="ink.400"
                    pointerEvents="none"
                  >
                    <Search size={16} />
                  </Box>

                  {mostrarLista && (
                    <Box
                      id={LISTA_PACIENTES}
                      role="listbox"
                      position="absolute"
                      zIndex="5"
                      left="0"
                      right="0"
                      top="calc(100% + 4px)"
                      bg="surface"
                      borderWidth="1px"
                      borderColor="ink.200"
                      borderRadius="lg"
                      boxShadow="lg"
                      maxH="15rem"
                      overflowY="auto"
                      p="1"
                    >
                      {busquedaPacientes.isError ? (
                        <Text p="3" fontSize="sm" color="danger.fg">
                          No se pudo buscar pacientes:{" "}
                          {mensajeDeError(busquedaPacientes.error)}
                        </Text>
                      ) : busquedaPacientes.isFetching ? (
                        <Stack gap="2" p="2" aria-label="Buscando pacientes">
                          <Skeleton h="10" borderRadius="md" />
                          <Skeleton h="10" borderRadius="md" />
                        </Stack>
                      ) : resultados.length ? (
                        resultados.map((paciente) => (
                          <chakra.button
                            key={paciente.id}
                            type="button"
                            role="option"
                            tabIndex={-1}
                            onMouseDown={(evento: React.MouseEvent) =>
                              evento.preventDefault()
                            }
                            onClick={() => elegirPaciente(paciente)}
                            display="flex"
                            alignItems="center"
                            gap="3"
                            textAlign="left"
                            w="full"
                            px="3"
                            py="2"
                            borderRadius="md"
                            _hover={{ bg: "brand.subtle" }}
                          >
                            <AvatarMascota
                              nombre={paciente.nombre}
                              fotoUrl={paciente.fotoUrl}
                              size="sm"
                            />
                            <Box minW="0">
                              <Text
                                fontSize="sm"
                                fontWeight="semibold"
                                color="ink.900"
                                truncate
                              >
                                {paciente.nombre}
                              </Text>
                              <Text fontSize="xs" color="ink.600" truncate>
                                {paciente.especie?.nombre ??
                                  "Especie sin registrar"}{" "}
                                · {nombreResponsable(paciente)}
                              </Text>
                            </Box>
                          </chakra.button>
                        ))
                      ) : (
                        <Text p="3" fontSize="sm" color="ink.600">
                          No encontramos pacientes activos con ese nombre.
                        </Text>
                      )}
                    </Box>
                  )}
                </Box>
              </Campo>
            )}
          </Seccion>

          <Seccion
            icono={ClipboardList}
            titulo="Ingreso"
            descripcion="Motivo, tipo de estadía y responsable clínico."
          >
            <Grid
              templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }}
              gap="4"
            >
              <Campo
                id="hospedaje-motivo"
                etiqueta="Motivo del ingreso"
                requerido
                error={errores.motivo}
                anchoCompleto
              >
                <Input
                  id="hospedaje-motivo"
                  value={motivo}
                  onChange={(evento) => {
                    setMotivo(evento.target.value);
                    limpiarError("motivo");
                  }}
                  placeholder="Ej.: Postoperatorio de castración"
                  maxLength={255}
                />
              </Campo>

              <Campo id="hospedaje-tipo" etiqueta="Tipo de estadía">
                <NativeSelect.Root>
                  <NativeSelect.Field
                    id="hospedaje-tipo"
                    value={tipo}
                    onChange={(evento) =>
                      setTipo(evento.target.value as TipoHospedaje)
                    }
                  >
                    {TIPOS_HOSPEDAJE.map((item) => (
                      <option key={item.valor} value={item.valor}>
                        {item.etiqueta}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Campo>

              <Campo
                id="hospedaje-estado"
                etiqueta="Estado inicial"
                ayuda={
                  hospedaje
                    ? "Para dar el alta usá el botón de la ficha."
                    : undefined
                }
              >
                <NativeSelect.Root disabled={!!hospedaje}>
                  <NativeSelect.Field
                    id="hospedaje-estado"
                    value={estadoInicial}
                    onChange={(evento) =>
                      setEstadoInicial(
                        evento.target.value as "internado" | "observacion",
                      )
                    }
                  >
                    <option value="internado">Internado</option>
                    <option value="observacion">En observación</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Campo>

              <Campo
                id="hospedaje-responsable"
                etiqueta="Responsable"
                ayuda="Opcional. Podés asignarlo más adelante."
              >
                <NativeSelect.Root disabled={responsables.isPending}>
                  <NativeSelect.Field
                    id="hospedaje-responsable"
                    value={veterinarioId}
                    onChange={(evento) => setVeterinarioId(evento.target.value)}
                  >
                    <option value="">Sin asignar</option>
                    {(responsables.data ?? []).map((persona) => (
                      <option key={persona.id} value={persona.id}>
                        {persona.nombre} {persona.apellido}
                        {persona.especialidad ? ` · ${persona.especialidad}` : ""}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Campo>

              <Campo
                id="hospedaje-fecha-ingreso"
                etiqueta="Fecha de ingreso"
                requerido
                error={errores.fechaIngreso}
              >
                <Input
                  id="hospedaje-fecha-ingreso"
                  type="datetime-local"
                  value={fechaIngreso}
                  onChange={(evento) => {
                    setFechaIngreso(evento.target.value);
                    limpiarError("fechaIngreso");
                  }}
                />
              </Campo>

              <Campo
                id="hospedaje-alta-prevista"
                etiqueta="Alta prevista"
                error={errores.altaPrevista}
                ayuda="Opcional. Sirve para planificar las jaulas."
              >
                <Input
                  id="hospedaje-alta-prevista"
                  type="date"
                  value={altaPrevista}
                  onChange={(evento) => {
                    setAltaPrevista(evento.target.value);
                    limpiarError("altaPrevista");
                  }}
                />
              </Campo>

              <Campo
                id="hospedaje-diagnostico"
                etiqueta="Diagnóstico"
                anchoCompleto
              >
                <Textarea
                  id="hospedaje-diagnostico"
                  value={diagnostico}
                  onChange={(evento) => setDiagnostico(evento.target.value)}
                  placeholder="Diagnóstico de ingreso, procedimiento realizado o condición a controlar."
                  rows={3}
                  maxLength={10000}
                />
              </Campo>
            </Grid>
          </Seccion>

          <Seccion
            icono={MapPin}
            titulo="Ubicación y cuidados"
            descripcion="Dónde se aloja, qué signos se tomaron y cuánto cuesta la estadía."
          >
            <Grid
              templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }}
              gap="4"
            >
              <Campo id="hospedaje-sector" etiqueta="Sector">
                <Input
                  id="hospedaje-sector"
                  value={sector}
                  onChange={(evento) => setSector(evento.target.value)}
                  placeholder="Ej.: Internación, consultorio 2"
                  maxLength={80}
                />
              </Campo>

              <Campo id="hospedaje-jaula" etiqueta="Jaula / corral">
                <Input
                  id="hospedaje-jaula"
                  value={jaula}
                  onChange={(evento) => setJaula(evento.target.value)}
                  placeholder="Ej.: J-03"
                  maxLength={40}
                />
              </Campo>

              <Campo
                id="hospedaje-peso"
                etiqueta="Peso al ingreso (kg)"
                ayuda="Snapshot del peso: no reemplaza los controles de la bitácora."
              >
                <Input
                  id="hospedaje-peso"
                  type="number"
                  inputMode="decimal"
                  step="0.001"
                  min="0"
                  value={pesoIngreso}
                  onChange={(evento) => setPesoIngreso(evento.target.value)}
                  placeholder="Ej.: 12,5"
                />
              </Campo>

              <Campo
                id="hospedaje-temperatura"
                etiqueta="Temperatura al ingreso (°C)"
              >
                <Input
                  id="hospedaje-temperatura"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  value={temperaturaIngreso}
                  onChange={(evento) =>
                    setTemperaturaIngreso(evento.target.value)
                  }
                  placeholder="Ej.: 38,5"
                />
              </Campo>

              <Box gridColumn="1 / -1">
                <MoneyInput
                  label="Tarifa diaria"
                  value={tarifaDiaria}
                  onChange={setTarifaDiaria}
                  helperText="Informativa. El cobro se registra como una venta."
                />
              </Box>

              <Box gridColumn="1 / -1">
                <Flex
                  align="center"
                  justify="space-between"
                  gap="4"
                  p="3.5"
                  borderWidth="1px"
                  borderColor={requiereAislamiento ? "orange.300" : "ink.200"}
                  borderRadius="lg"
                  bg={requiereAislamiento ? "orange.50" : "surface"}
                >
                  <Box>
                    <Text fontSize="sm" fontWeight="semibold" color="ink.900">
                      Requiere aislamiento
                    </Text>
                    <Text fontSize="xs" color="ink.600">
                      Se muestra como alerta en el listado y en la ficha.
                    </Text>
                  </Box>
                  <Switch.Root
                    checked={requiereAislamiento}
                    onCheckedChange={(detalle) =>
                      setRequiereAislamiento(detalle.checked)
                    }
                    colorPalette="orange"
                  >
                    <Switch.HiddenInput />
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>
                </Flex>
              </Box>

              {tarifaDiaria != null && (
                <Box
                  gridColumn="1 / -1"
                  p="3.5"
                  borderRadius="lg"
                  bg="brand.subtle"
                  borderWidth="1px"
                  borderColor="brand.emphasized"
                >
                  <Text fontSize="xs" color="brand.fg">
                    Estimado para {dias} {dias === 1 ? "día" : "días"} de
                    estadía:
                  </Text>
                  <Text
                    fontSize="lg"
                    fontWeight="bold"
                    color="brand.900"
                    fontVariantNumeric="tabular-nums"
                  >
                    {formatMoneda(totalEstimado ?? 0)}
                  </Text>
                </Box>
              )}
            </Grid>
          </Seccion>

          <Seccion
            icono={Phone}
            titulo="Contacto y logística"
            descripcion="A quién llamar y qué dejó el dueño al ingresar."
          >
            <Grid
              templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }}
              gap="4"
            >
              <Campo
                id="hospedaje-contacto-nombre"
                etiqueta="Contacto de emergencia"
              >
                <Input
                  id="hospedaje-contacto-nombre"
                  value={contactoNombre}
                  onChange={(evento) => setContactoNombre(evento.target.value)}
                  placeholder="Nombre y parentesco"
                  maxLength={150}
                />
              </Campo>

              <Campo id="hospedaje-contacto-telefono" etiqueta="Teléfono">
                <Input
                  id="hospedaje-contacto-telefono"
                  value={contactoTelefono}
                  onChange={(evento) =>
                    setContactoTelefono(evento.target.value)
                  }
                  placeholder="Ej.: 0981 123 456"
                  maxLength={30}
                />
              </Campo>

              <Campo
                id="hospedaje-autoriza"
                etiqueta="Autorizados a retirar"
                anchoCompleto
              >
                <Textarea
                  id="hospedaje-autoriza"
                  value={autorizaRetiro}
                  onChange={(evento) => setAutorizaRetiro(evento.target.value)}
                  placeholder="Nombres y documentos de las personas que pueden retirar al paciente."
                  rows={2}
                  maxLength={10000}
                />
              </Campo>

              <Campo
                id="hospedaje-pertenencias"
                etiqueta="Pertenencias"
                anchoCompleto
              >
                <Textarea
                  id="hospedaje-pertenencias"
                  value={pertenencias}
                  onChange={(evento) => setPertenencias(evento.target.value)}
                  placeholder="Collar, correa, juguetes, medicamentos propios, ropa."
                  rows={2}
                  maxLength={10000}
                />
              </Campo>

              <Campo
                id="hospedaje-indicaciones"
                etiqueta="Indicaciones de cuidado"
                anchoCompleto
              >
                <Textarea
                  id="hospedaje-indicaciones"
                  value={indicaciones}
                  onChange={(evento) => setIndicaciones(evento.target.value)}
                  placeholder="Alimentación, medicación, frecuencia de controles, restricciones."
                  rows={3}
                  maxLength={10000}
                />
              </Campo>

              <Campo
                id="hospedaje-observaciones"
                etiqueta="Observaciones"
                anchoCompleto
              >
                <Textarea
                  id="hospedaje-observaciones"
                  value={observaciones}
                  onChange={(evento) => setObservaciones(evento.target.value)}
                  placeholder="Cualquier dato operativo adicional."
                  rows={2}
                  maxLength={10000}
                />
              </Campo>
            </Grid>
          </Seccion>
        </Stack>
      </form>
    </FormDialog>
  );
}

function Seccion({
  icono: Icono,
  titulo,
  descripcion,
  children,
}: {
  icono: typeof X;
  titulo: string;
  descripcion: string;
  children: ReactNode;
}) {
  return (
    <chakra.section
      bg="surface"
      borderWidth="1px"
      borderColor="ink.200"
      borderRadius="xl"
      p={{ base: "4", md: "5" }}
    >
      <Flex align="center" gap="3" mb="4">
        <Flex
          align="center"
          justify="center"
          w="9"
          h="9"
          flexShrink={0}
          borderRadius="lg"
          bg="brand.subtle"
          color="brand.fg"
        >
          <Icono size={18} />
        </Flex>
        <Box minW="0" flex="1">
          <Text fontSize="sm" fontWeight="semibold" color="ink.900">
            {titulo}
          </Text>
          <Text fontSize="xs" color="ink.600" mt="0.5">
            {descripcion}
          </Text>
        </Box>
      </Flex>
      {children}
    </chakra.section>
  );
}

function Campo({
  id,
  etiqueta,
  requerido,
  error,
  ayuda,
  anchoCompleto,
  children,
}: {
  id: string;
  etiqueta: string;
  requerido?: boolean;
  error?: string;
  ayuda?: string;
  anchoCompleto?: boolean;
  children: ReactNode;
}) {
  return (
    <Box gridColumn={anchoCompleto ? "1 / -1" : undefined}>
      <Field.Root invalid={!!error} required={requerido} ids={{ control: id }}>
        <Field.Label fontSize="sm" fontWeight="medium" color="ink.800">
          {etiqueta}
          {requerido && <Field.RequiredIndicator />}
        </Field.Label>
        {children}
        {error ? (
          <Field.ErrorText fontSize="xs">{error}</Field.ErrorText>
        ) : ayuda ? (
          <Field.HelperText fontSize="xs" color="ink.500">
            {ayuda}
          </Field.HelperText>
        ) : null}
      </Field.Root>
    </Box>
  );
}
