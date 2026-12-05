import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  Skeleton,
  Text,
} from "@chakra-ui/react";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  PackageSearch,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { ListaDesplazable } from "@/components/data/ListaDesplazable";
import { PageHeader, Panel, PanelHeader } from "@/components/layout/PageHeader";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import {
  fechaCortaAgenda,
  horaActualAgenda,
} from "@/features/agenda/agenda.service";
import {
  formatCantidad,
  formatFecha,
  formatFechaCalendario,
  formatFechaHora,
  formatHora,
  formatMoneda,
  formatMonedaUSD,
  formatTiempoRelativo,
} from "@/lib/formato";
import {
  usePanelDashboard,
  type CajaPanel,
  type CitaPanel,
  type CitasPanel,
  type InventarioPanel,
  type LoteCritico,
  type MontoPanel,
  type ProductoBajoStock,
  type VentaPanel,
  type VentasPanel,
} from "./dashboard.service";

type DatosPanel = NonNullable<ReturnType<typeof usePanelDashboard>["data"]>;

/** El negocio opera en Paraguay: "hoy" se mide con su calendario, no con el UTC. */
const ZONA_HORARIA = "America/Asuncion";

/* ───────────────────────────────── Animaciones ───────────────────────────────── */

const CSS_DASHBOARD = `
@keyframes vs-db-entrada {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes vs-db-latir {
  0%   { box-shadow: 0 0 0 0 var(--vs-db-halo, rgba(34,197,94,.45)); }
  70%  { box-shadow: 0 0 0 7px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}
@keyframes vs-db-ancho {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}
@media (prefers-reduced-motion: reduce) {
  .vs-db-anim { animation: none !important; transition: none !important; }
}
`;

/** Entrada escalonada: cada bloque aparece un poco después del anterior. */
function entrada(indice = 0): CSSProperties {
  return {
    animation: `vs-db-entrada 480ms cubic-bezier(0.22, 1, 0.36, 1) ${indice * 70}ms both`,
  };
}

/** Número que sube suavemente hasta su valor, en vez de cambiar de golpe. */
function NumeroAnimado({
  valor,
  formato,
}: {
  valor: number;
  formato: (numero: number) => string;
}) {
  const [mostrado, setMostrado] = useState(0);
  const previo = useRef(0);

  useEffect(() => {
    const reducir =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducir) {
      previo.current = valor;
      setMostrado(valor);
      return;
    }

    const desde = previo.current;
    const inicio = performance.now();
    const duracionMs = 700;
    let cuadro = 0;

    const paso = (ahora: number) => {
      const avance = Math.min(1, (ahora - inicio) / duracionMs);
      const suave = 1 - Math.pow(1 - avance, 3);
      const actual = desde + (valor - desde) * suave;
      previo.current = actual;
      setMostrado(actual);
      if (avance < 1) cuadro = requestAnimationFrame(paso);
    };

    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);

  return <>{formato(Math.round(mostrado))}</>;
}

/* ───────────────────────────────────── Página ───────────────────────────────────── */

/**
 * Pantalla de inicio.
 *
 * Muestra lo que cambia el trabajo del día: agenda, caja, últimas facturas y
 * alertas de inventario. Arriba, una franja resume lo que requiere atención;
 * cada indicador lleva al módulo correspondiente.
 */
export function DashboardPage() {
  const { usuario, veterinaria, estadoSuscripcion, puede } = useAuth();
  const [timestampActual] = useState(Date.now);
  const panel = usePanelDashboard();
  const datos = panel.data;

  const hora = horaActualAgenda(timestampActual);
  const saludo =
    hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";

  // El trial sólo ocupa espacio cuando hay algo que avisar. Un plan vigente no
  // necesita una tarjeta permanente que diga que funciona.
  const mostrarTrial =
    puede("suscripcion.ver") &&
    Boolean(
      estadoSuscripcion &&
      (estadoSuscripcion.enTrial || estadoSuscripcion.enZonaDeAviso),
    );

  const hayLateral = Boolean(datos?.caja || mostrarTrial);
  const hayFilaFacturas = Boolean(datos?.ventas || datos?.inventario);
  const sinDatos = Boolean(
    datos &&
    !datos.citas &&
    !datos.caja &&
    !datos.ventas &&
    !datos.inventario &&
    !mostrarTrial,
  );

  const resumenHoy = datos?.ventas
    ? resumenVentasHoy(datos.ventas, timestampActual)
    : null;

  // `CajaPanel` es una unión: moneda, esperado, ingresos… sólo existen cuando la
  // caja está abierta. Se estrecha una vez acá y se usan valores simples en los
  // closures, donde TypeScript pierde el estrechamiento.
  const caja = datos?.caja ?? null;
  const cajaAbierta = caja && caja.abierta ? caja : null;
  const monedaCaja = cajaAbierta ? cajaAbierta.moneda : "PYG";
  const esperadoCaja = cajaAbierta ? aNumero(cajaAbierta.esperado) : 0;

  return (
    <Box>
      <style>{CSS_DASHBOARD}</style>

      <PageHeader
        titulo={`${saludo}, ${usuario?.nombre ?? ""}`}
        descripcion={
          veterinaria
            ? `${veterinaria.nombreComercial} · ${fechaCortaAgenda(timestampActual)}`
            : undefined
        }
      />

      {panel.isError && (
        <Panel mb="5">
          <Flex align="center" gap="3" p="4" wrap="wrap">
            <AlertTriangle size={20} color="var(--chakra-colors-danger-fg)" />
            <Box flex="1" minW="12rem">
              <Text fontWeight="semibold" color="ink.900" fontSize="sm">
                No se pudo cargar el inicio
              </Text>
              <Text fontSize="xs" color="ink.500" mt="0.5">
                {mensajeDeError(panel.error)}
              </Text>
            </Box>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void panel.refetch()}
            >
              <RefreshCw size={14} />
              Reintentar
            </Button>
          </Flex>
        </Panel>
      )}

      {/* ── Qué requiere atención ─────────────────────────────────────── */}
      {datos && <FranjaAtencion avisos={construirAvisos(datos)} />}

      {/* ── Indicadores del día ───────────────────────────────────────── */}
      <Grid
        templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(4, 1fr)" }}
        gap="4"
        mb="5"
      >
        {panel.isPending ? (
          <EsqueletoIndicadores />
        ) : (
          <>
            {datos?.ventas && resumenHoy && (
              <TarjetaIndicador
                indice={0}
                to="/ventas"
                icono={ReceiptText}
                etiqueta="Ventas de hoy"
                valor={{
                  numero: resumenHoy.principal.total,
                  formato: (numero) => monto(resumenHoy.principal.moneda, numero),
                }}
                detalle={detalleVentasHoy(resumenHoy)}
                color="success"
              />
            )}

            {caja && (
              <TarjetaIndicador
                indice={1}
                to="/caja"
                icono={Banknote}
                etiqueta="Caja"
                valor={
                  cajaAbierta
                    ? {
                        numero: esperadoCaja,
                        formato: (numero) => monto(monedaCaja, numero),
                      }
                    : "Cerrada"
                }
                detalle={
                  cajaAbierta
                    ? "Saldo esperado en efectivo"
                    : "Sin caja abierta"
                }
                color={cajaAbierta ? "success" : "warning"}
              />
            )}

            {datos?.citas && (
              <TarjetaIndicador
                indice={2}
                to="/agenda"
                icono={CalendarDays}
                etiqueta="Agenda de hoy"
                valor={{ numero: datos.citas.total, formato: String }}
                detalle={
                  datos.citas.total === 0
                    ? "Sin citas para hoy"
                    : `${datos.citas.porAtender} por atender`
                }
                color="brand"
              />
            )}

            {datos?.inventario && (
              <TarjetaIndicador
                indice={3}
                to="/productos"
                icono={PackageSearch}
                etiqueta="Por vencer"
                valor={{ numero: datos.inventario.porVencer, formato: String }}
                detalle={`${datos.inventario.vencidos} vencidos · ${datos.inventario.bajoStock} bajo stock`}
                color={datos.inventario.vencidos > 0 ? "red" : "warning"}
              />
            )}
          </>
        )}
      </Grid>

      {panel.isPending ? (
        <EsqueletoPaneles />
      ) : (
        datos && (
          <>
            {(datos.citas || hayLateral) && (
              <Grid
                templateColumns={{
                  base: "1fr",
                  xl: datos.citas && hayLateral ? "3fr 2fr" : "1fr",
                }}
                gap="5"
                mb="5"
              >
                {datos.citas && (
                  <PanelAgenda citas={datos.citas} ahora={timestampActual} />
                )}

                <Flex direction="column" gap="5">
                  {datos.caja && <PanelCaja caja={datos.caja} />}

                  {mostrarTrial && (
                    <Box
                      className="vs-db-anim"
                      style={entrada(3)}
                    >
                      <Panel>
                        <PanelHeader
                          titulo={
                            estadoSuscripcion?.enTrial
                              ? "Tu período de prueba"
                              : "Tu plan"
                          }
                        />
                        <Box p="5">
                          <TrialResumen />
                        </Box>
                      </Panel>
                    </Box>
                  )}
                </Flex>
              </Grid>
            )}

            {hayFilaFacturas && (
              <Grid
                templateColumns={{
                  base: "1fr",
                  xl: datos.ventas && datos.inventario ? "3fr 2fr" : "1fr",
                }}
                gap="5"
              >
                {datos.ventas && <PanelFacturas ventas={datos.ventas} />}
                {datos.inventario && (
                  <PanelInventario inventario={datos.inventario} />
                )}
              </Grid>
            )}

            {sinDatos && (
              <Panel>
                <ListaVacia
                  icono={CalendarDays}
                  titulo="No hay información para mostrar"
                  detalle="Tu rol no tiene acceso a agenda, ventas, caja ni inventario. Entrá a tus módulos desde el menú."
                />
              </Panel>
            )}
          </>
        )
      )}
    </Box>
  );
}

/* ───────────────────────────── Franja de atención ───────────────────────────── */

interface Aviso {
  clave: string;
  texto: string;
  to: string;
  tono: "danger" | "warning" | "info";
  icono: LucideIcon;
}

/** Junta, en un solo lugar, todo lo que conviene mirar primero. */
function construirAvisos(datos: DatosPanel): Aviso[] {
  const avisos: Aviso[] = [];

  if (datos.caja && !datos.caja.abierta) {
    avisos.push({
      clave: "caja",
      texto: "La caja está cerrada",
      to: "/caja",
      tono: "warning",
      icono: Banknote,
    });
  }

  if (datos.inventario) {
    const { vencidos, porVencer, bajoStock } = datos.inventario;
    if (vencidos > 0) {
      avisos.push({
        clave: "vencidos",
        texto: `${vencidos} vencidos en inventario`,
        to: "/productos",
        tono: "danger",
        icono: PackageSearch,
      });
    }
    if (porVencer > 0) {
      avisos.push({
        clave: "por-vencer",
        texto: `${porVencer} por vencer pronto`,
        to: "/productos",
        tono: "warning",
        icono: PackageSearch,
      });
    }
    if (bajoStock > 0) {
      avisos.push({
        clave: "bajo-stock",
        texto: `${bajoStock} con bajo stock`,
        to: "/productos",
        tono: "warning",
        icono: PackageSearch,
      });
    }
  }

  if (datos.citas && datos.citas.porAtender > 0) {
    avisos.push({
      clave: "citas",
      texto: `${datos.citas.porAtender} ${
        datos.citas.porAtender === 1 ? "cita por atender" : "citas por atender"
      }`,
      to: "/agenda",
      tono: "info",
      icono: CalendarDays,
    });
  }

  return avisos;
}

function FranjaAtencion({ avisos }: { avisos: Aviso[] }) {
  if (avisos.length === 0) {
    return (
      <Flex
        className="vs-db-anim"
        align="center"
        gap="2.5"
        mb="5"
        px="4"
        py="3"
        borderRadius="xl"
        bg="success.subtle"
        borderWidth="1px"
        borderColor="success.emphasized"
        color="success.fg"
        fontSize="sm"
        fontWeight="medium"
        style={entrada(0)}
      >
        <CheckCircle2 size={18} />
        Todo en orden: no hay alertas pendientes por ahora.
      </Flex>
    );
  }

  return (
    <Flex
      className="vs-db-anim"
      align="center"
      gap="2"
      wrap="wrap"
      mb="5"
      style={entrada(0)}
    >
      <Text fontSize="xs" fontWeight="semibold" color="ink.500" textTransform="uppercase" letterSpacing="0.05em" mr="1">
        Requiere atención
      </Text>
      {avisos.map((aviso) => {
        const Icono = aviso.icono;
        return (
          <Link key={aviso.clave} to={aviso.to} style={{ display: "inline-flex" }}>
            <Flex
              align="center"
              gap="1.5"
              px="3"
              py="1.5"
              borderRadius="full"
              borderWidth="1px"
              borderColor={`${aviso.tono}.emphasized`}
              bg={`${aviso.tono}.subtle`}
              color={`${aviso.tono}.fg`}
              fontSize="sm"
              fontWeight="medium"
              transition="transform 150ms ease, box-shadow 150ms ease"
              _hover={{ transform: "translateY(-1px)", boxShadow: "sm" }}
            >
              <Icono size={14} />
              {aviso.texto}
              <ArrowRight size={13} />
            </Flex>
          </Link>
        );
      })}
    </Flex>
  );
}

/* ───────────────────────────── Tarjetas de indicadores ───────────────────────────── */

type Tono = "brand" | "success" | "warning" | "red";

type ValorIndicador =
  | string
  | { numero: number; formato: (numero: number) => string };

function TarjetaIndicador({
  icono: Icono,
  etiqueta,
  valor,
  detalle,
  color = "brand",
  to,
  indice = 0,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: ValorIndicador;
  detalle: string;
  color?: Tono;
  to?: string;
  indice?: number;
}) {
  const tarjeta = (
    <Box
      className="vs-db-anim"
      position="relative"
      overflow="hidden"
      h="full"
      bg="surface"
      borderWidth="1px"
      borderColor="ink.200"
      borderRadius="2xl"
      p={{ base: "4", md: "5" }}
      boxShadow="sm"
      transition="transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease"
      _hover={
        to
          ? { transform: "translateY(-3px)", boxShadow: "md", borderColor: `${color}.emphasized` }
          : undefined
      }
      style={entrada(indice)}
    >
      {/* Mancha de color en la esquina: identifica el indicador sin cargar el diseño. */}
      <Box
        aria-hidden="true"
        position="absolute"
        top="-2.75rem"
        right="-2.75rem"
        w="9rem"
        h="9rem"
        borderRadius="full"
        bg={`${color}.subtle`}
      />

      <Flex position="relative" align="flex-start" justify="space-between" gap="3">
        <Box minW="0">
          <Text fontSize="sm" fontWeight="medium" color="ink.600">
            {etiqueta}
          </Text>
          <Text
            mt="1"
            fontSize={{ base: "2xl", md: "3xl" }}
            fontWeight="bold"
            color="ink.900"
            lineHeight="1.1"
            fontVariantNumeric="tabular-nums"
            truncate
          >
            {typeof valor === "string" ? (
              valor
            ) : (
              <NumeroAnimado valor={valor.numero} formato={valor.formato} />
            )}
          </Text>
          <Text mt="1.5" fontSize="xs" color="ink.500">
            {detalle}
          </Text>
        </Box>

        <Flex
          align="center"
          justify="center"
          w="11"
          h="11"
          flexShrink={0}
          borderRadius="xl"
          bg="surface"
          borderWidth="1px"
          borderColor={`${color}.emphasized`}
          color={`${color}.fg`}
          boxShadow="xs"
        >
          <Icono size={21} />
        </Flex>
      </Flex>
    </Box>
  );

  if (!to) return tarjeta;

  return (
    <Link to={to} style={{ display: "block" }} aria-label={`${etiqueta}. Ver detalle`}>
      {tarjeta}
    </Link>
  );
}

/* ───────────────────────────────────── Agenda ───────────────────────────────────── */

function PanelAgenda({ citas, ahora }: { citas: CitasPanel; ahora: number }) {
  // La "siguiente" es la que está en curso o la primera que todavía no empezó.
  const indiceSiguiente = citas.proximas.findIndex(
    (cita) =>
      cita.estado === "en_curso" ||
      (new Date(cita.fechaInicio).getTime() >= ahora &&
        (["pendiente", "confirmada"] as string[]).includes(cita.estado)),
  );

  return (
    <Box className="vs-db-anim" style={entrada(4)}>
      <Panel>
        <PanelHeader
          titulo="Agenda de hoy"
          descripcion={`${citas.total} ${
            citas.total === 1 ? "cita programada" : "citas programadas"
          }`}
          acciones={
            <Link to="/agenda">
              <Button size="sm" variant="ghost" colorPalette="brand">
                Ver agenda
                <ArrowRight size={15} />
              </Button>
            </Link>
          }
        />

        <Box p="5">
          {citas.proximas.length === 0 ? (
            <ListaVacia
              icono={CalendarDays}
              titulo="Todavía no hay citas para hoy"
              detalle="Cuando agendes una cita, aparecerá aquí con la hora, el paciente y el motivo."
            />
          ) : (
            <ListaDesplazable>
              <Flex direction="column" gap="2.5">
                {citas.proximas.map((cita, indice) => {
                  const tono = tonoEstadoCita(cita.estado);
                  const esSiguiente = indice === indiceSiguiente;
                  const enCurso = cita.estado === "en_curso";

                  return (
                    <Flex
                      key={cita.id}
                      align="center"
                      gap="3"
                      p="3"
                      borderRadius="xl"
                      bg={esSiguiente ? "brand.subtle" : "ink.50"}
                      borderWidth="1px"
                      borderColor={esSiguiente ? "brand.emphasized" : "transparent"}
                      borderLeftWidth="4px"
                      borderLeftColor={`${tono}.500`}
                    >
                      <Box minW="3.75rem" textAlign="center">
                        <Text
                          fontSize="md"
                          fontWeight="bold"
                          color={esSiguiente ? "brand.fg" : "ink.900"}
                          lineHeight="1.1"
                          fontVariantNumeric="tabular-nums"
                        >
                          {formatHora(cita.fechaInicio)}
                        </Text>
                        {esSiguiente && (
                          <Text fontSize="2xs" color="brand.fg" fontWeight="medium" mt="0.5">
                            {enCurso
                              ? "ahora"
                              : textoRelativo(
                                  new Date(cita.fechaInicio).getTime() - ahora,
                                )}
                          </Text>
                        )}
                      </Box>

                      <Box minW={0} flex="1">
                        <Flex align="center" gap="2">
                          <Text fontSize="sm" fontWeight="semibold" truncate>
                            {cita.paciente.nombre} ·{" "}
                            {cita.motivoCita?.nombre ?? cita.motivo}
                          </Text>
                          {esSiguiente && (
                            <Badge colorPalette="brand" variant="solid" size="xs" flexShrink={0}>
                              {enCurso ? "En curso" : "Siguiente"}
                            </Badge>
                          )}
                        </Flex>
                        <Text fontSize="xs" color="ink.500" truncate>
                          {nombreDueno(cita)}
                          {cita.veterinario &&
                            ` · ${cita.veterinario.nombre} ${cita.veterinario.apellido}`}
                        </Text>
                      </Box>

                      <Badge
                        colorPalette={tono}
                        variant="subtle"
                        display={{ base: "none", sm: "inline-flex" }}
                      >
                        {etiquetaEstadoCita(cita.estado)}
                      </Badge>
                    </Flex>
                  );
                })}
              </Flex>
            </ListaDesplazable>
          )}
        </Box>
      </Panel>
    </Box>
  );
}

/* ────────────────────────────────────── Caja ────────────────────────────────────── */

function PanelCaja({ caja }: { caja: CajaPanel }) {
  // Los datos de movimientos sólo existen con la caja abierta: se estrechan una
  // vez y el resto del componente trabaja con valores simples.
  const abierta = caja.abierta ? caja : null;
  const moneda = abierta ? abierta.moneda : "PYG";
  const esperado = abierta ? aNumero(abierta.esperado) : 0;
  const ingresos = abierta ? aNumero(abierta.ingresos) : 0;
  const egresos = abierta ? aNumero(abierta.egresos) : 0;
  const movimiento = ingresos + egresos;
  const porcentajeIngresos = movimiento > 0 ? (ingresos / movimiento) * 100 : 0;

  return (
    <Box className="vs-db-anim" style={entrada(5)}>
      <Panel>
        <PanelHeader
          titulo="Caja"
          acciones={
            <Link to="/caja">
              <Button size="sm" variant="ghost" colorPalette="brand">
                Ver caja
                <ArrowRight size={15} />
              </Button>
            </Link>
          }
        />

        <Box p="5">
          {!abierta ? (
            <ListaVacia
              icono={Banknote}
              titulo="La caja está cerrada"
              detalle="Abrila para registrar cobros y egresos de hoy."
            />
          ) : (
            <Box>
              <Flex align="center" justify="space-between" gap="3">
                <Text fontSize="xs" color="ink.500">
                  Saldo esperado en efectivo
                </Text>
                <Flex
                  align="center"
                  gap="1.5"
                  px="2"
                  py="0.5"
                  borderRadius="full"
                  bg="success.subtle"
                  color="success.fg"
                  fontSize="xs"
                  fontWeight="semibold"
                >
                  <Box
                    className="vs-db-anim"
                    w="1.5"
                    h="1.5"
                    borderRadius="full"
                    bg="success.500"
                    style={{ animation: "vs-db-latir 1.8s ease-out infinite" }}
                  />
                  Abierta
                </Flex>
              </Flex>

              <Heading
                as="p"
                fontSize="3xl"
                fontWeight="bold"
                color="brand.fg"
                lineHeight="1"
                mt="1.5"
                fontVariantNumeric="tabular-nums"
              >
                <NumeroAnimado
                  valor={esperado}
                  formato={(numero) => monto(moneda, numero)}
                />
              </Heading>

              {/* Proporción entre lo que entró y lo que salió. */}
              <Box mt="4">
                <Box
                  h="2"
                  borderRadius="full"
                  overflow="hidden"
                  bg={movimiento > 0 ? "danger.500" : "ink.100"}
                >
                  <Box
                    className="vs-db-anim"
                    h="full"
                    borderRadius="full"
                    bg="success.500"
                    style={{
                      width: `${porcentajeIngresos}%`,
                      transformOrigin: "left",
                      animation: "vs-db-ancho 800ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both",
                    }}
                  />
                </Box>
              </Box>

              <Flex direction="column" gap="2" mt="4">
                <FilaMonto
                  etiqueta="Apertura"
                  valor={monto(moneda, abierta.montoInicial)}
                />
                <FilaMonto
                  etiqueta="Ingresos"
                  valor={`+ ${monto(moneda, abierta.ingresos)}`}
                  color="success.fg"
                />
                <FilaMonto
                  etiqueta="Egresos"
                  valor={`− ${monto(moneda, abierta.egresos)}`}
                  color="danger.fg"
                />
              </Flex>

              <Text fontSize="xs" color="ink.500" mt="4">
                Abierta {formatFechaHora(abierta.fechaApertura)}
              </Text>
            </Box>
          )}
        </Box>
      </Panel>
    </Box>
  );
}

/* ──────────────────────────────────── Facturas ──────────────────────────────────── */

function PanelFacturas({ ventas }: { ventas: VentasPanel }) {
  return (
    <Box className="vs-db-anim" style={entrada(6)}>
      <Panel>
        <PanelHeader
          titulo="Últimas facturas"
          descripcion={`${ventas.hoy.cantidad} ${
            ventas.hoy.cantidad === 1 ? "comprobante hoy" : "comprobantes hoy"
          }`}
          acciones={
            <Link to="/ventas">
              <Button size="sm" variant="ghost" colorPalette="brand">
                Ver ventas
                <ArrowRight size={15} />
              </Button>
            </Link>
          }
        />

        <Box p="5">
          {ventas.recientes.length === 0 ? (
            <ListaVacia
              icono={ReceiptText}
              titulo="Todavía no hay facturas"
              detalle="Las ventas que emitas aparecerán acá con su cliente, monto y estado."
            />
          ) : (
            <ListaDesplazable>
              <Flex direction="column" gap="2">
                {ventas.recientes.map((venta) => {
                  const estado = estadoVenta(venta);

                  return (
                    <Flex
                      key={venta.id}
                      align="center"
                      gap="3"
                      p="3"
                      borderRadius="xl"
                      bg="ink.50"
                    >
                      <Flex
                        align="center"
                        justify="center"
                        w="9"
                        h="9"
                        flexShrink={0}
                        borderRadius="lg"
                        bg={`${estado.tono}.subtle`}
                        color={`${estado.tono}.fg`}
                      >
                        <ReceiptText size={16} />
                      </Flex>

                      <Box minW={0} flex="1">
                        <Text fontSize="sm" fontWeight="semibold" truncate>
                          {venta.numeroComprobante}
                        </Text>
                        <Text fontSize="xs" color="ink.500" truncate>
                          {venta.cliente?.nombreCompleto ?? "Consumidor final"} ·{" "}
                          {formatTiempoRelativo(venta.fecha)}
                        </Text>
                      </Box>

                      <Flex
                        direction="column"
                        align="flex-end"
                        gap="1"
                        flexShrink={0}
                      >
                        <Text
                          fontSize="sm"
                          fontWeight="bold"
                          color="ink.900"
                          fontVariantNumeric="tabular-nums"
                          textDecoration={
                            estado.etiqueta === "Anulada" ? "line-through" : undefined
                          }
                        >
                          {monto(venta.moneda, venta.total)}
                        </Text>
                        <Badge colorPalette={estado.tono} variant="subtle">
                          {estado.etiqueta}
                        </Badge>
                      </Flex>
                    </Flex>
                  );
                })}
              </Flex>
            </ListaDesplazable>
          )}
        </Box>
      </Panel>
    </Box>
  );
}

/* ─────────────────────────────────── Inventario ─────────────────────────────────── */

function PanelInventario({ inventario }: { inventario: InventarioPanel }) {
  const sinAlertas =
    inventario.lotesCriticos.length === 0 &&
    inventario.productosBajoStock.length === 0;

  return (
    <Box className="vs-db-anim" style={entrada(7)}>
      <Panel>
        <PanelHeader
          titulo="Inventario por vencer"
          descripcion={`${inventario.porVencer} por vencer · ${inventario.vencidos} vencidos`}
          acciones={
            <Link to="/productos">
              <Button size="sm" variant="ghost" colorPalette="brand">
                Ver productos
                <ArrowRight size={15} />
              </Button>
            </Link>
          }
        />

        <Box p="5">
          {sinAlertas ? (
            <ListaVacia
              icono={PackageSearch}
              titulo="Sin alertas de inventario"
              detalle="Acá vas a ver los lotes próximos a vencer y los productos con bajo stock."
            />
          ) : (
            <ListaDesplazable>
              <Flex direction="column" gap="3">
                {inventario.lotesCriticos.length > 0 && (
                  <Flex direction="column" gap="2">
                    {inventario.lotesCriticos.map((lote) => (
                      <FilaLote key={lote.id} lote={lote} />
                    ))}
                  </Flex>
                )}

                {inventario.productosBajoStock.length > 0 && (
                  <Box
                    borderTopWidth={
                      inventario.lotesCriticos.length > 0 ? "1px" : "0"
                    }
                    borderColor="ink.200"
                    pt={inventario.lotesCriticos.length > 0 ? "3" : "0"}
                  >
                    <Text
                      fontSize="xs"
                      fontWeight="semibold"
                      color="ink.600"
                      mb="2.5"
                    >
                      Bajo stock
                    </Text>
                    <Flex direction="column" gap="3">
                      {inventario.productosBajoStock.map((producto) => (
                        <FilaStock key={producto.id} producto={producto} />
                      ))}
                    </Flex>
                  </Box>
                )}
              </Flex>
            </ListaDesplazable>
          )}
        </Box>
      </Panel>
    </Box>
  );
}

function FilaLote({ lote }: { lote: LoteCritico }) {
  const tono = lote.vencido ? "danger" : lote.diasRestantes <= 7 ? "warning" : "info";

  return (
    <Flex
      align="center"
      gap="3"
      p="3"
      borderRadius="xl"
      bg={lote.vencido ? "danger.subtle" : "ink.50"}
      borderLeftWidth="4px"
      borderLeftColor={`${tono}.500`}
    >
      <Box minW={0} flex="1">
        <Text fontSize="sm" fontWeight="semibold" truncate>
          {lote.producto.nombre}
        </Text>
        <Text fontSize="xs" color="ink.500" truncate>
          Lote {lote.codigoLote} · {formatCantidad(lote.cantidadActual)}{" "}
          {lote.producto.unidadMedida}
        </Text>
      </Box>

      <Box textAlign="right" flexShrink={0}>
        <Text fontSize="sm" fontWeight="medium" color="ink.900">
          {formatFechaCalendario(lote.fechaVencimiento)}
        </Text>
        <Text fontSize="xs" fontWeight="medium" color={colorVencimiento(lote.diasRestantes)}>
          {textoVencimiento(lote.diasRestantes)}
        </Text>
      </Box>
    </Flex>
  );
}

function FilaStock({ producto }: { producto: ProductoBajoStock }) {
  const actual = aNumero(producto.stockActual);
  const minimo = aNumero(producto.stockMinimo);
  const agotado = actual <= 0;
  const porcentaje = minimo > 0 ? Math.min(100, Math.max(0, (actual / minimo) * 100)) : 0;

  return (
    <Box>
      <Flex align="center" gap="3">
        <Box minW={0} flex="1">
          <Text fontSize="sm" fontWeight="medium" color="ink.800" truncate>
            {producto.nombre}
          </Text>
          <Text fontSize="xs" color="ink.500" truncate>
            {producto.codigo}
          </Text>
        </Box>

        <Badge colorPalette={agotado ? "red" : "orange"} variant="subtle">
          {agotado
            ? "Agotado"
            : `${formatCantidad(producto.stockActual)} / ${formatCantidad(producto.stockMinimo)} ${producto.unidadMedida}`}
        </Badge>
      </Flex>

      {/* Cuánto del stock mínimo queda. */}
      <Box mt="1.5" h="1.5" borderRadius="full" bg="ink.100" overflow="hidden">
        <Box
          className="vs-db-anim"
          h="full"
          borderRadius="full"
          bg={agotado ? "danger.500" : porcentaje < 50 ? "warning.500" : "success.500"}
          style={{
            width: `${porcentaje}%`,
            transformOrigin: "left",
            animation: "vs-db-ancho 700ms cubic-bezier(0.22, 1, 0.36, 1) 250ms both",
          }}
        />
      </Box>
    </Box>
  );
}

function FilaMonto({
  etiqueta,
  valor,
  color = "ink.900",
}: {
  etiqueta: string;
  valor: string;
  color?: string;
}) {
  return (
    <Flex align="center" justify="space-between" gap="3">
      <Text fontSize="xs" color="ink.500">
        {etiqueta}
      </Text>
      <Text
        fontSize="sm"
        fontWeight="medium"
        color={color}
        fontVariantNumeric="tabular-nums"
      >
        {valor}
      </Text>
    </Flex>
  );
}

function EsqueletoIndicadores() {
  return (
    <>
      {Array.from({ length: 4 }, (_, indice) => (
        <Skeleton key={indice} h="7.5rem" borderRadius="2xl" />
      ))}
    </>
  );
}

function EsqueletoPaneles() {
  return (
    <Grid templateColumns={{ base: "1fr", xl: "3fr 2fr" }} gap="5" mb="5">
      <Skeleton h="22rem" borderRadius="lg" />
      <Skeleton h="22rem" borderRadius="lg" />
    </Grid>
  );
}

/* ─────────────────────────────────── Utilidades ─────────────────────────────────── */

function aNumero(valor: MontoPanel | number | string | null | undefined): number {
  const numero = Number(valor ?? 0);
  return Number.isFinite(numero) ? numero : 0;
}

function monto(
  moneda: string,
  valor: MontoPanel | number | string | null | undefined,
): string {
  return moneda === "USD" ? formatMonedaUSD(valor) : formatMoneda(valor);
}

/** Día calendario (AAAA-MM-DD) en la zona horaria del negocio. */
function claveDia(fecha: string | number | Date): string {
  return new Date(fecha).toLocaleDateString("en-CA", { timeZone: ZONA_HORARIA });
}

/**
 * Día calendario (AAAA-MM-DD) de una columna que guarda sólo la fecha.
 *
 * `Venta.fecha` llega como medianoche UTC del día de emisión. Pasarla por la
 * zona de Asunción la correría un día atrás (00:00Z = 21:00 del día anterior),
 * así que acá se lee en UTC.
 */
function claveDiaCalendario(fecha: string | number | Date): string {
  return new Date(fecha).toISOString().slice(0, 10);
}

interface ResumenHoy {
  principal: { moneda: string; total: number };
  dolares: number | null;
  cantidad: number;
  /** `true` cuando el total sale de las últimas facturas y no del acumulado del servidor. */
  aproximado: boolean;
}

/**
 * Total de ventas de hoy.
 *
 * Se usa el acumulado que informa el servidor. Si éste llega en cero pero entre
 * las últimas facturas hay ventas emitidas hoy (calendario de Paraguay), se
 * muestran esas: un 0 con facturas del día a la vista es siempre un dato falso.
 * Las anuladas y las pendientes no cuentan, porque todavía no son ingreso.
 */
function resumenVentasHoy(ventas: VentasPanel, ahora: number): ResumenHoy {
  const delServidor = ventas.hoy.totales.map((item) => ({
    moneda: item.moneda,
    total: aNumero(item.total),
  }));
  const totalServidor = delServidor.reduce((suma, item) => suma + item.total, 0);

  let totales = delServidor;
  let cantidad = ventas.hoy.cantidad;
  let aproximado = false;

  if (totalServidor <= 0 && cantidad <= 0) {
    const hoy = claveDia(ahora);
    const delDia = ventas.recientes.filter(
      (venta) =>
        !venta.anulada &&
        venta.estado !== "ANULADA" &&
        venta.estado !== "PENDIENTE" &&
        claveDiaCalendario(venta.fecha) === hoy,
    );

    if (delDia.length > 0) {
      const porMoneda = new Map<string, number>();
      for (const venta of delDia) {
        porMoneda.set(
          venta.moneda,
          (porMoneda.get(venta.moneda) ?? 0) + aNumero(venta.total),
        );
      }
      totales = Array.from(porMoneda, ([moneda, total]) => ({ moneda, total }));
      cantidad = delDia.length;
      aproximado = true;
    }
  }

  const principal =
    totales.find((item) => item.moneda === "PYG") ??
    totales[0] ?? { moneda: "PYG", total: 0 };
  const dolares = totales.find((item) => item.moneda === "USD")?.total ?? null;

  return { principal, dolares, cantidad, aproximado };
}

function detalleVentasHoy(resumen: ResumenHoy): string {
  const comprobantes = `${resumen.cantidad} ${
    resumen.cantidad === 1 ? "comprobante" : "comprobantes"
  } hoy`;
  const conDolares =
    resumen.dolares !== null && resumen.principal.moneda !== "USD"
      ? `${comprobantes} · ${formatMonedaUSD(resumen.dolares)}`
      : comprobantes;

  return resumen.aproximado
    ? `${conDolares} · según últimas facturas`
    : conDolares;
}

/** "en 25 min", "hace 10 min", "en 1 h 30 min". */
function textoRelativo(milisegundos: number): string {
  const minutos = Math.round(milisegundos / 60_000);
  if (minutos === 0) return "ahora";

  const abs = Math.abs(minutos);
  const texto =
    abs < 60
      ? `${abs} min`
      : `${Math.floor(abs / 60)} h${abs % 60 ? ` ${abs % 60} min` : ""}`;

  return minutos > 0 ? `en ${texto}` : `hace ${texto}`;
}

function nombreDueno(cita: CitaPanel): string {
  const cliente = cita.paciente.cliente;

  if (!cliente) return "Sin cliente";

  return (
    cliente.razonSocial ??
    (`${cliente.nombres ?? ""} ${cliente.apellidos ?? ""}`.trim() ||
      "Sin cliente")
  );
}

function etiquetaEstadoCita(estado: CitaPanel["estado"]): string {
  if (estado === "en_curso") return "En curso";
  if (estado === "no_asistio") return "No asistió";
  return estado.charAt(0).toUpperCase() + estado.slice(1);
}

function tonoEstadoCita(
  estado: CitaPanel["estado"],
): "success" | "warning" | "info" | "gray" | "red" {
  if (estado === "confirmada") return "success";
  if (estado === "pendiente") return "warning";
  if (estado === "en_curso") return "info";
  if (estado === "atendida") return "success";
  if (estado === "no_asistio") return "red";
  return "gray";
}

function estadoVenta(venta: VentaPanel): {
  etiqueta: string;
  tono: "success" | "warning" | "red";
} {
  if (venta.anulada || venta.estado === "ANULADA") {
    return { etiqueta: "Anulada", tono: "red" };
  }
  if (venta.estado === "PENDIENTE") {
    return { etiqueta: "Pendiente", tono: "warning" };
  }
  return { etiqueta: "Activa", tono: "success" };
}

function textoVencimiento(dias: number): string {
  if (dias < 0) {
    const diasVencido = Math.abs(dias);
    return `Vencido hace ${diasVencido} ${diasVencido === 1 ? "día" : "días"}`;
  }
  if (dias === 0) return "Vence hoy";
  return `Vence en ${dias} ${dias === 1 ? "día" : "días"}`;
}

function colorVencimiento(dias: number): string {
  if (dias < 0) return "danger.fg";
  if (dias <= 7) return "warning.fg";
  return "ink.500";
}

function TrialResumen() {
  const { estadoSuscripcion } = useAuth();

  if (!estadoSuscripcion) return null;

  const { enTrial, diasRestantes, plan, venceEn, enZonaDeAviso } =
    estadoSuscripcion;

  if (!enTrial) {
    return (
      <Box>
        <Text fontSize="sm" color="ink.600" lineHeight="1.6">
          Tu plan está activo. Volveremos a avisarte antes de que venza.
        </Text>

        <Flex
          align="center"
          justify="space-between"
          mt="4"
          pt="4"
          borderTopWidth="1px"
          borderColor="ink.200"
        >
          <Text fontSize="xs" color="ink.500">
            Plan
          </Text>
          <Text
            fontSize="sm"
            fontWeight="semibold"
            color="ink.900"
            style={{ textTransform: "capitalize" }}
          >
            {plan}
          </Text>
        </Flex>

        <Flex align="center" justify="space-between" mt="2">
          <Text fontSize="xs" color="ink.500">
            Vence
          </Text>
          <Text fontSize="sm" fontWeight="medium" color="ink.800">
            {venceEn ? formatFecha(venceEn) : "Sin vencimiento"}
          </Text>
        </Flex>
      </Box>
    );
  }

  // No se dibuja una barra de progreso porque el frontend no conoce la
  // duración total del trial: el SuperAdmin puede haber cambiado ese valor
  // entre el registro de esta clínica y hoy. Inventar un porcentaje sería
  // mostrar un dato falso.
  return (
    <Box>
      <Flex align="baseline" gap="2">
        <Heading
          as="span"
          fontSize="4xl"
          fontWeight="bold"
          color={enZonaDeAviso ? "warning.600" : "brand.fg"}
          lineHeight="1"
        >
          {diasRestantes ?? 0}
        </Heading>
        <Text fontSize="sm" color="ink.600">
          {diasRestantes === 1 ? "día restante" : "días restantes"}
        </Text>
      </Flex>

      <Text fontSize="xs" color="ink.500" mt="1.5">
        El período de prueba termina el {venceEn ? formatFecha(venceEn) : "—"}.
      </Text>

      {enZonaDeAviso && (
        <Box
          mt="4"
          px="3"
          py="2.5"
          bg="warning.subtle"
          borderRadius="md"
          borderLeftWidth="3px"
          borderColor="warning.500"
        >
          <Text
            fontSize="xs"
            color="warning.fg"
            lineHeight="1.6"
            fontWeight="medium"
          >
            Activá un plan antes de que termine para no perder el acceso.
          </Text>
        </Box>
      )}

      <Text fontSize="xs" color="ink.600" lineHeight="1.6" mt="4">
        Todo lo que cargues ahora queda guardado: al activar un plan no tenés
        que volver a cargarlo.
      </Text>

      <Link to="/suscripcion">
        <Button size="sm" colorPalette="brand" variant="solid" w="full" mt="4">
          Conocer planes
        </Button>
      </Link>
    </Box>
  );
}

function ListaVacia({
  icono: Icono,
  titulo,
  detalle,
}: {
  icono: LucideIcon;
  titulo: string;
  detalle: string;
}) {
  return (
    <Flex direction="column" align="center" textAlign="center" py="8">
      <Flex
        align="center"
        justify="center"
        w="12"
        h="12"
        borderRadius="full"
        bg="ink.100"
        color="ink.400"
        mb="3"
      >
        <Icono size={22} />
      </Flex>

      <Text fontWeight="semibold" color="ink.800" fontSize="sm">
        {titulo}
      </Text>
      <Text fontSize="xs" color="ink.500" mt="1" maxW="22rem" lineHeight="1.6">
        {detalle}
      </Text>
    </Flex>
  );
}