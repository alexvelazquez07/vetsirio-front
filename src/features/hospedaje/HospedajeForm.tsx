import {
  Accordion,
  Badge,
  Box,
  Button,
  Card,
  Field,
  Flex,
  Grid,
  Input,
  NativeSelect,
  RadioCard,
  Skeleton,
  Stack,
  Stat,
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
  ShieldAlert,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  useEffect,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { FormDialog } from "@/components/data/FormDialog";
import { Alert } from "@/components/ui/alert";
import { SegmentedControl } from "@/components/ui/segmented-control";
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

type SeccionId = "paciente" | "ingreso" | "ubicacion" | "contacto";

/** Secciones abiertas al entrar: lo obligatorio y lo que casi siempre se completa. */
const SECCIONES_INICIALES: SeccionId[] = ["paciente", "ingreso", "ubicacion"];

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

  const [secciones, setSecciones] = useState<string[]>(SECCIONES_INICIALES);

  const [pacienteSeleccionado, setPacienteSeleccionado] =
    useState<PacienteHospedaje | null>(null);
  const [textoPaciente, setTextoPaciente] = useState("");
  const [listaAbierta, setListaAbierta] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(0);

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
    setIndiceActivo(0);

    if (!hospedaje) {
      setSecciones(SECCIONES_INICIALES);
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

    // Al editar, "Contacto y logística" se abre sólo si ya tiene algo cargado.
    const tieneContacto = Boolean(
      hospedaje.contactoEmergenciaNombre ||
        hospedaje.contactoEmergenciaTelefono ||
        hospedaje.autorizaRetiro ||
        hospedaje.pertenencias ||
        hospedaje.indicaciones ||
        hospedaje.observaciones,
    );
    setSecciones(
      tieneContacto ? [...SECCIONES_INICIALES, "contacto"] : SECCIONES_INICIALES,
    );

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

  function teclasBuscador(evento: KeyboardEvent<HTMLInputElement>) {
    if (!mostrarLista) {
      if (evento.key === "ArrowDown") setListaAbierta(true);
      return;
    }
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setIndiceActivo((i) =>
        Math.min(i + 1, Math.max(resultados.length - 1, 0)),
      );
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setIndiceActivo((i) => Math.max(i - 1, 0));
    } else if (evento.key === "Enter") {
      evento.preventDefault();
      const elegido = resultados[indiceActivo];
      if (elegido) elegirPaciente(elegido);
    } else if (evento.key === "Escape") {
      evento.stopPropagation();
      setListaAbierta(false);
    }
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

  /** Si hay un error en una sección plegada, se despliega para que se vea. */
  function abrirSeccionesConError(nuevos: Errores) {
    const necesarias: SeccionId[] = [];
    if (nuevos.pacienteId) necesarias.push("paciente");
    if (nuevos.motivo || nuevos.fechaIngreso || nuevos.altaPrevista) {
      necesarias.push("ingreso");
    }
    if (necesarias.length === 0) return;

    setSecciones((actuales) => [
      ...actuales,
      ...necesarias.filter((id) => !actuales.includes(id)),
    ]);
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
    abrirSeccionesConError(nuevos);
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
      <form id={ID_FORMULARIO} onSubmit={enviar} noValidate>
        <Stack gap="4">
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

          <Accordion.Root
            multiple
            variant="plain"
            value={secciones}
            onValueChange={(cambio) => setSecciones(cambio.value)}
            display="flex"
            flexDirection="column"
            gap="3"
          >
            {/* ── Paciente ─────────────────────────────────────────── */}
            <SeccionForm
              valor="paciente"
              icono={PawPrint}
              titulo="Paciente"
              descripcion="¿Quién queda internado o en hospedaje?"
              conError={Boolean(errores.pacienteId)}
              resumen={pacienteSeleccionado?.nombre}
            >
              {pacienteSeleccionado ? (
                <Card.Root
                  variant="subtle"
                  bg="brand.subtle"
                  borderWidth="1px"
                  borderColor="brand.emphasized"
                >
                  <Card.Body p="3">
                    <Flex align="center" gap="3" wrap="wrap">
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
                  </Card.Body>
                </Card.Root>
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
                        setIndiceActivo(0);
                        setPacienteSeleccionado(null);
                        limpiarError("pacienteId");
                      }}
                      onFocus={() => setListaAbierta(true)}
                      onKeyDown={teclasBuscador}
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
                          resultados.map((paciente, indice) => {
                            const activo = indice === indiceActivo;
                            return (
                              <chakra.button
                                key={paciente.id}
                                type="button"
                                role="option"
                                aria-selected={activo}
                                tabIndex={-1}
                                onMouseDown={(evento: React.MouseEvent) =>
                                  evento.preventDefault()
                                }
                                onMouseEnter={() => setIndiceActivo(indice)}
                                onClick={() => elegirPaciente(paciente)}
                                display="flex"
                                alignItems="center"
                                gap="3"
                                textAlign="left"
                                w="full"
                                px="3"
                                py="2"
                                borderRadius="md"
                                bg={activo ? "brand.subtle" : "transparent"}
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
                            );
                          })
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
            </SeccionForm>

            {/* ── Ingreso ──────────────────────────────────────────── */}
            <SeccionForm
              valor="ingreso"
              icono={ClipboardList}
              titulo="Ingreso"
              descripcion="Motivo, tipo de estadía y responsable clínico."
              conError={Boolean(
                errores.motivo || errores.fechaIngreso || errores.altaPrevista,
              )}
            >
              <Stack gap="4">
                <Campo
                  id="hospedaje-motivo"
                  etiqueta="Motivo del ingreso"
                  requerido
                  error={errores.motivo}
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

                {/* Tipo de estadía: tarjetas seleccionables en vez de un desplegable. */}
                <RadioCard.Root
                  value={tipo}
                  onValueChange={(cambio) => {
                    if (cambio.value) setTipo(cambio.value as TipoHospedaje);
                  }}
                  size="sm"
                  variant="outline"
                  colorPalette="brand"
                >
                  <RadioCard.Label fontSize="sm" fontWeight="medium" color="ink.800">
                    Tipo de estadía
                  </RadioCard.Label>
                  <Grid
                    templateColumns={{
                      base: "repeat(2, minmax(0, 1fr))",
                      md: "repeat(auto-fit, minmax(9rem, 1fr))",
                    }}
                    gap="2"
                    mt="1.5"
                  >
                    {TIPOS_HOSPEDAJE.map((item) => (
                      <RadioCard.Item key={item.valor} value={item.valor}>
                        <RadioCard.ItemHiddenInput />
                        <RadioCard.ItemControl>
                          <RadioCard.ItemContent>
                            <RadioCard.ItemText>{item.etiqueta}</RadioCard.ItemText>
                          </RadioCard.ItemContent>
                          <RadioCard.ItemIndicator />
                        </RadioCard.ItemControl>
                      </RadioCard.Item>
                    ))}
                  </Grid>
                </RadioCard.Root>

                <Grid
                  templateColumns={{ base: "1fr", md: "repeat(2, minmax(0, 1fr))" }}
                  gap="4"
                >
                  <Box>
                    <Text fontSize="sm" fontWeight="medium" color="ink.800" mb="1.5">
                      Estado inicial
                    </Text>
                    {hospedaje ? (
                      <>
                        <Badge
                          colorPalette={estadoInicial === "observacion" ? "orange" : "blue"}
                          size="lg"
                        >
                          {estadoInicial === "observacion"
                            ? "En observación"
                            : "Internado"}
                        </Badge>
                        <Text fontSize="xs" color="ink.500" mt="1.5">
                          Para dar el alta usá el botón de la ficha.
                        </Text>
                      </>
                    ) : (
                      <SegmentedControl
                        size="sm"
                        value={estadoInicial}
                        onValueChange={(detalle) => {
                          const valor = String(detalle.value);
                          if (valor === "internado" || valor === "observacion") {
                            setEstadoInicial(valor);
                          }
                        }}
                        items={[
                          { value: "internado", label: "Internado" },
                          { value: "observacion", label: "En observación" },
                        ]}
                        w="full"
                      />
                    )}
                  </Box>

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
                            {persona.especialidad
                              ? ` · ${persona.especialidad}`
                              : ""}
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
                </Grid>

                <Campo id="hospedaje-diagnostico" etiqueta="Diagnóstico">
                  <Textarea
                    id="hospedaje-diagnostico"
                    value={diagnostico}
                    onChange={(evento) => setDiagnostico(evento.target.value)}
                    placeholder="Diagnóstico de ingreso, procedimiento realizado o condición a controlar."
                    rows={3}
                    maxLength={10000}
                  />
                </Campo>
              </Stack>
            </SeccionForm>

            {/* ── Ubicación y cuidados ─────────────────────────────── */}
            <SeccionForm
              valor="ubicacion"
              icono={MapPin}
              titulo="Ubicación y cuidados"
              descripcion="Dónde se aloja, qué signos se tomaron y cuánto cuesta la estadía."
              resumen={[sector, jaula].filter(Boolean).join(" · ") || undefined}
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

                {tarifaDiaria != null && (
                  <Card.Root
                    gridColumn="1 / -1"
                    variant="subtle"
                    bg="brand.subtle"
                    borderWidth="1px"
                    borderColor="brand.emphasized"
                  >
                    <Card.Body p="3.5">
                      <Stat.Root gap="0.5">
                        <Stat.Label color="brand.fg" fontSize="xs">
                          Estimado para {dias} {dias === 1 ? "día" : "días"} de
                          estadía
                        </Stat.Label>
                        <Stat.ValueText
                          color="brand.fg"
                          fontSize="xl"
                          fontWeight="bold"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatMoneda(totalEstimado ?? 0)}
                        </Stat.ValueText>
                        <Stat.HelpText color="brand.fg" fontSize="xs">
                          {formatMoneda(tarifaDiaria)} por día
                        </Stat.HelpText>
                      </Stat.Root>
                    </Card.Body>
                  </Card.Root>
                )}

                {/* Aislamiento: cambia de color para que no pase desapercibido. */}
                <Card.Root
                  gridColumn="1 / -1"
                  variant="outline"
                  borderColor={
                    requiereAislamiento ? "warning.emphasized" : "ink.200"
                  }
                  bg={requiereAislamiento ? "warning.subtle" : "surface"}
                  transition="background 0.15s ease, border-color 0.15s ease"
                >
                  <Card.Body p="3.5">
                    <Switch.Root
                      checked={requiereAislamiento}
                      onCheckedChange={(detalle) =>
                        setRequiereAislamiento(detalle.checked)
                      }
                      colorPalette="orange"
                      w="full"
                    >
                      <Switch.HiddenInput />
                      <Flex align="center" justify="space-between" gap="4" w="full">
                        <Flex align="center" gap="3">
                          <Flex
                            align="center"
                            justify="center"
                            w="9"
                            h="9"
                            borderRadius="lg"
                            flexShrink={0}
                            bg={requiereAislamiento ? "warning.muted" : "ink.100"}
                            color={requiereAislamiento ? "warning.fg" : "ink.500"}
                          >
                            <ShieldAlert size={17} />
                          </Flex>
                          <Box>
                            <Switch.Label fontSize="sm" fontWeight="semibold" color="ink.900">
                              Requiere aislamiento
                            </Switch.Label>
                            <Text fontSize="xs" color="ink.600">
                              Se muestra como alerta en el listado y en la ficha.
                            </Text>
                          </Box>
                        </Flex>
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Flex>
                    </Switch.Root>
                  </Card.Body>
                </Card.Root>
              </Grid>
            </SeccionForm>

            {/* ── Contacto y logística (opcional) ──────────────────── */}
            <SeccionForm
              valor="contacto"
              icono={Phone}
              titulo="Contacto y logística"
              descripcion="A quién llamar y qué dejó el dueño al ingresar."
              opcional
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
            </SeccionForm>
          </Accordion.Root>
        </Stack>
      </form>
    </FormDialog>
  );
}

/**
 * Sección plegable del formulario. Muestra un aviso si tiene errores y, cuando
 * está cerrada, un resumen de lo cargado para no tener que abrirla.
 */
function SeccionForm({
  valor,
  icono: Icono,
  titulo,
  descripcion,
  opcional = false,
  conError = false,
  resumen,
  children,
}: {
  valor: SeccionId;
  icono: LucideIcon;
  titulo: string;
  descripcion: string;
  opcional?: boolean;
  conError?: boolean;
  resumen?: string;
  children: ReactNode;
}) {
  return (
    <Accordion.Item
      value={valor}
      borderWidth="1px"
      borderColor={conError ? "danger.emphasized" : "ink.200"}
      borderRadius="xl"
      bg="surface"
      overflow="hidden"
    >
      <Accordion.ItemTrigger px={{ base: "4", md: "5" }} py="3.5" gap="3">
        <Flex
          align="center"
          justify="center"
          w="9"
          h="9"
          flexShrink={0}
          borderRadius="lg"
          bg={conError ? "danger.subtle" : "brand.subtle"}
          color={conError ? "danger.fg" : "brand.fg"}
        >
          <Icono size={18} />
        </Flex>
        <Box minW="0" flex="1" textAlign="left">
          <Flex align="center" gap="2" wrap="wrap">
            <Text fontSize="sm" fontWeight="semibold" color="ink.900">
              {titulo}
            </Text>
            {opcional && (
              <Badge size="xs" variant="subtle" colorPalette="gray">
                Opcional
              </Badge>
            )}
            {conError && (
              <Badge size="xs" variant="subtle" colorPalette="red">
                Revisar
              </Badge>
            )}
          </Flex>
          <Text fontSize="xs" color="ink.600" mt="0.5" truncate>
            {resumen ? `${descripcion} · ${resumen}` : descripcion}
          </Text>
        </Box>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>

      <Accordion.ItemContent>
        <Accordion.ItemBody px={{ base: "4", md: "5" }} pt="1" pb="5">
          {children}
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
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