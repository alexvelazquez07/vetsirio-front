import { Badge, Box, Button, Field, Flex, Grid, Input, Text, Textarea } from "@chakra-ui/react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Search,
  Shuffle,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { DataTable } from "@/components/data/DataTable";
import { Paginacion, useBusquedaDiferida } from "@/components/data/Paginacion";
import { PageHeader, Panel, PanelHeader } from "@/components/layout/PageHeader";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { toaster } from "@/components/ui/toaster";
import { useAuth } from "@/features/auth/auth.store";
import { mensajeDeError } from "@/features/clients/clients.service";
import { formatFechaHora } from "@/lib/formato";
import type {
  CandidatoSorteo,
  ParticipanteSorteo,
  SorteoHistorial,
  SorteoRealizado,
} from "@/types/dominio";
import { Ruleta } from "./Ruleta";
import { DialogoGanador, ListaCandidatos, ParticipantesRuleta, PasosSorteo } from "./SorteoAnimado";
import {
  SORTEO_MAX_PARTICIPANTES,
  SORTEOS_POR_PAGINA,
  urlFotoPaciente,
  useCandidatosSorteo,
  useHistorialSorteos,
  useRealizarSorteo,
  type OrdenCandidatosSorteo,
} from "./sorteos.service";

const COLORES_CONFETI = ["#0D9E87", "#F59E0B", "#6366F1", "#EC4899", "#22C55E", "#EF4444", "#3B82F6", "#EAB308"];

function aParticipante(c: CandidatoSorteo): ParticipanteSorteo {
  return {
    pacienteId: c.id,
    nombre: c.nombre,
    fotoUrl: c.fotoUrl,
    especie: c.especie,
    raza: c.raza,
    duenio: c.duenio,
    asistencia: c.asistencia,
    ultimaAsistencia: c.ultimaAsistencia,
  };
}

function Confeti() {
  return (
    <Box position="fixed" inset="0" overflow="hidden" pointerEvents="none" zIndex="2000" aria-hidden="true">
      {Array.from({ length: 46 }, (_, i) => (
        <Box
          key={i}
          position="absolute"
          top="-10vh"
          left={`${(i * 41 + 7) % 100}%`}
          w={`${6 + (i % 4) * 2}px`}
          h={`${10 + (i % 3) * 4}px`}
          bg={COLORES_CONFETI[i % COLORES_CONFETI.length]}
          borderRadius="2px"
          style={{
            animation: `sorteoConfetiCaida ${2.4 + (i % 5) * 0.35}s ease-in ${(i % 9) * 0.12}s forwards`,
          }}
        />
      ))}
    </Box>
  );
}

function Buscador({
  valor, alCambiar, placeholder, disabled,
}: {
  valor: string;
  alCambiar: (v: string) => void;
  placeholder: string;
  disabled?: boolean;
}) {
  return (
    <Box position="relative" flex="1">
      <Box position="absolute" left="2.5" top="50%" transform="translateY(-50%)" color="ink.400" pointerEvents="none" zIndex="1">
        <Search size={15} />
      </Box>
      <Input size="sm" ps="9" value={valor} placeholder={placeholder} disabled={disabled} onChange={(e) => alCambiar(e.target.value)} />
    </Box>
  );
}

export function SorteosPage() {
  const { puede } = useAuth();
  const puedeRealizar = puede("sorteos.realizar");

  const [premio, setPremio] = useState("");
  const [descripcionPremio, setDescripcionPremio] = useState("");
  const [errorPremio, setErrorPremio] = useState<string | null>(null);
  const [orden, setOrden] = useState<OrdenCandidatosSorteo>("asistencia");
  const { texto, setTexto, busqueda } = useBusquedaDiferida("");
  const candidatos = useCandidatosSorteo({ busqueda, ordenarPor: orden });
  const [seleccionados, setSeleccionados] = useState<CandidatoSorteo[]>([]);
  const [resultado, setResultado] = useState<SorteoRealizado | null>(null);
  const [girando, setGirando] = useState(false);
  const [mostrarGanador, setMostrarGanador] = useState(false);
  const [modoExpandido, setModoExpandido] = useState(false);

  // En modo presentación se oculta el resto de la app y se bloquea el scroll.
  // Escape sale, igual que en cualquier pantalla completa.
  useEffect(() => {
    if (!modoExpandido) return;

    const manejarTecla = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") setModoExpandido(false);
    };
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", manejarTecla);

    return () => {
      document.body.style.overflow = overflowAnterior;
      window.removeEventListener("keydown", manejarTecla);
    };
  }, [modoExpandido]);
  const realizar = useRealizarSorteo();
  const ocupado = girando || realizar.isPending;
  const participantes = useMemo(() => seleccionados.map(aParticipante), [seleccionados]);

  const {
    texto: textoHistorial,
    setTexto: setTextoHistorial,
    busqueda: busquedaHistorial,
  } = useBusquedaDiferida("");
  const [paginaHistorial, setPaginaHistorial] = useState(1);
  /** El celular del dueño es un dato de contacto: se oculta por defecto. */
  const [mostrarCelulares, setMostrarCelulares] = useState(false);
  const historial = useHistorialSorteos({ busqueda: busquedaHistorial, pagina: paginaHistorial });

  function agregar(candidato: CandidatoSorteo) {
    if (ocupado || seleccionados.some((s) => s.id === candidato.id)) return;
    if (seleccionados.length >= SORTEO_MAX_PARTICIPANTES) {
      toaster.error({
        title: "Límite alcanzado",
        description: `La ruleta admite hasta ${SORTEO_MAX_PARTICIPANTES} mascotas participantes.`,
      });
      return;
    }
    setSeleccionados([...seleccionados, candidato]);
  }

  function quitar(id: number) {
    if (!ocupado) setSeleccionados(seleccionados.filter((s) => s.id !== id));
  }

  function seleccionarMasAsistentes() {
    if (ocupado) return;
    const top = [...(candidatos.data?.items ?? [])]
      .sort((a, b) => b.asistencia - a.asistencia || a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }))
      .slice(0, Math.min(8, SORTEO_MAX_PARTICIPANTES));
    if (top.length < 2) {
      toaster.error({
        title: "No hay suficientes mascotas",
        description: "Necesitás al menos dos mascotas activas para armar la ruleta.",
      });
      return;
    }
    setSeleccionados(top);
  }

  function mezclarOrden() {
    if (ocupado || seleccionados.length < 2) return;
    const copia = [...seleccionados];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    setSeleccionados(copia);
  }

  function girar() {
    if (ocupado) return;
    if (!puedeRealizar) {
      toaster.error({ title: "Sin permiso", description: "Tu rol no puede realizar sorteos." });
      return;
    }
    const premioLimpio = premio.trim();
    if (!premioLimpio) {
      setErrorPremio("Indicá el premio del sorteo.");
      return;
    }
    if (seleccionados.length < 2) {
      toaster.error({ title: "Faltan participantes", description: "Elegí al menos dos mascotas para girar la ruleta." });
      return;
    }

    setErrorPremio(null);
    setMostrarGanador(false);
    setResultado(null);
    setGirando(true);

    realizar.mutate(
      {
        premio: premioLimpio,
        descripcionPremio: descripcionPremio.trim() || null,
        participantesIds: seleccionados.map((s) => s.id),
      },
      {
        onSuccess: (sorteo) => setResultado(sorteo),
        onError: (error) => {
          setGirando(false);
          toaster.error({ title: "No se pudo realizar el sorteo", description: mensajeDeError(error) });
        },
      },
    );
  }

  function finalizarGiro() {
    setGirando(false);
    if (resultado) setMostrarGanador(true);
  }

  const columnas = useMemo<ColumnDef<SorteoHistorial>[]>(
    () => [
      {
        accessorKey: "premio",
        header: "Premio",
        cell: ({ row }) => (
          <Box minW="40">
            <Text fontWeight="semibold" fontSize="sm">{row.original.premio}</Text>
            {row.original.descripcionPremio && (
              <Text fontSize="xs" color="ink.500" lineClamp={2}>{row.original.descripcionPremio}</Text>
            )}
          </Box>
        ),
      },
      {
        id: "ganador",
        header: "Ganador",
        cell: ({ row }) => (
          <Flex align="center" gap="2.5" minW="40">
            <Avatar
              name={row.original.ganador.nombre}
              src={urlFotoPaciente(row.original.ganador.fotoUrl)}
              size="sm"
              colorPalette="orange"
              fallback={<Trophy size={15} />}
            />
            <Box minW="0">
              <Text fontWeight="semibold" fontSize="sm" truncate>{row.original.ganador.nombre}</Text>
              <Text fontSize="xs" color="ink.500" truncate>Dueño: {row.original.ganador.duenio ?? "Sin dato"}</Text>
            </Box>
          </Flex>
        ),
      },
      {
        accessorKey: "participantes",
        header: "Participantes",
        cell: ({ row }) => (
          <Badge colorPalette="brand" variant="subtle">
            {row.original.participantes} {row.original.participantes === 1 ? "mascota" : "mascotas"}
          </Badge>
        ),
      },
      ...(mostrarCelulares
        ? ([
            {
              id: "celular",
              header: "Celular del dueño",
              cell: ({ row }) => (
                <Text fontSize="sm" whiteSpace="nowrap">{row.original.ganador.telefono || "—"}</Text>
              ),
            },
          ] as ColumnDef<SorteoHistorial>[])
        : []),
      {
        accessorKey: "realizadoPor",
        header: "Realizado por",
        cell: ({ row }) => <Text fontSize="sm" color="ink.600">{row.original.realizadoPor || "—"}</Text>,
      },
      {
        accessorKey: "realizadoEn",
        header: "Fecha",
        cell: ({ row }) => (
          <Text fontSize="sm" color="ink.600" whiteSpace="nowrap">{formatFechaHora(row.original.realizadoEn)}</Text>
        ),
      },
    ],
    [mostrarCelulares],
  );

  const items = candidatos.data?.items ?? [];
  const total = candidatos.data?.total ?? items.length;

  return (
    <Box>
      <style>{`
        @keyframes sorteoConfetiCaida {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          100% { transform: translateY(120vh) rotate(720deg); opacity: 0; }
        }
      `}</style>

      <PageHeader
        titulo="Sorteos"
        descripcion="Armá la ruleta con las mascotas que quieras y sorteá el premio en vivo."
        migas={["Sorteos"]}
      />

      {!puedeRealizar && (
        <Alert status="info" mb="5" title="Modo sólo lectura">
          Tu rol puede ver los sorteos y los candidatos, pero no realizar sorteos.
        </Alert>
      )}

      <PasosSorteo premio={premio} cantidad={seleccionados.length} />

      <Grid templateColumns={{ base: "1fr", xl: "minmax(0, 1.05fr) minmax(0, 0.95fr)" }} gap="5" alignItems="start">
        <Panel>
          <PanelHeader
            titulo="Ruleta del sorteo"
            descripcion={premio.trim() || "Completá el premio y elegí las mascotas para empezar."}
            acciones={
              <Button
                size="xs"
                variant="outline"
                colorPalette="brand"
                flexShrink={0}
                onClick={() => setModoExpandido(true)}
              >
                <Maximize2 size={14} />
                Expandir ruleta
              </Button>
            }
          />
          <Box mt="4">
            <Ruleta
              participantes={participantes}
              premio={premio}
              resultado={resultado}
              girando={girando}
              enviando={realizar.isPending}
              puedeGirar={puedeRealizar && !ocupado && premio.trim().length > 0 && seleccionados.length >= 2}
              onGirar={girar}
              onFinGiro={finalizarGiro}
            />
          </Box>

          {descripcionPremio.trim() && (
            <Box mt="4" p="3" borderRadius="md" bg="ink.50">
              <Text fontSize="xs" fontWeight="semibold" color="ink.500" mb="1">DESCRIPCIÓN DEL PREMIO</Text>
              <Text fontSize="sm" whiteSpace="pre-wrap">{descripcionPremio.trim()}</Text>
            </Box>
          )}

          {resultado && !girando && !mostrarGanador && (
            <Flex mt="4" p="3.5" gap="3" align="center" borderRadius="md" borderWidth="1px" borderColor="orange.300" bg="orange.50" _dark={{ bg: "orange.950" }}>
              <Trophy size={20} color="#F59E0B" />
              <Box minW="0" flex="1">
                <Text fontSize="xs" fontWeight="bold" color="orange.700">ÚLTIMO GANADOR</Text>
                <Text fontWeight="semibold" truncate>{resultado.ganador.nombre}</Text>
                <Text fontSize="xs" color="ink.600" truncate>Dueño: {resultado.ganador.duenio} · {resultado.premio}</Text>
              </Box>
              <Button size="xs" variant="ghost" onClick={() => setMostrarGanador(true)}>Ver</Button>
            </Flex>
          )}

          <ParticipantesRuleta
            seleccionados={seleccionados}
            maximo={SORTEO_MAX_PARTICIPANTES}
            bloqueado={ocupado}
            onQuitar={quitar}
          />
        </Panel>

        <Flex direction="column" gap="5">
          <Panel>
            <PanelHeader titulo="Premio" descripcion="Lo que se lleva la mascota ganadora." />
            <Flex mt="4" direction="column" gap="4">
              <Field.Root required invalid={Boolean(errorPremio)}>
                <Field.Label>Premio</Field.Label>
                <Input
                  value={premio}
                  onChange={(e) => {
                    setPremio(e.target.value);
                    setErrorPremio(null);
                  }}
                  placeholder="Ej.: Baño y corte de uñas gratis"
                  maxLength={200}
                  disabled={ocupado}
                />
                {errorPremio && <Field.ErrorText>{errorPremio}</Field.ErrorText>}
              </Field.Root>
              <Field.Root>
                <Field.Label>Descripción del premio</Field.Label>
                <Textarea
                  value={descripcionPremio}
                  onChange={(e) => setDescripcionPremio(e.target.value)}
                  placeholder="Detalles, condiciones o vigencia del premio (opcional)."
                  rows={2}
                  maxLength={1000}
                  disabled={ocupado}
                />
              </Field.Root>
            </Flex>
          </Panel>

          <Panel>
            <PanelHeader
              titulo="Mascotas participantes"
              descripcion="Marcá quiénes entran a la ruleta."
              acciones={
                <Badge colorPalette={seleccionados.length >= 2 ? "brand" : "gray"} variant="subtle">
                  {seleccionados.length}/{SORTEO_MAX_PARTICIPANTES}
                </Badge>
              }
            />
            <Flex gap="2" mt="4" direction={{ base: "column", md: "row" }}>
              <Buscador valor={texto} alCambiar={setTexto} placeholder="Buscar por mascota o dueño..." disabled={ocupado} />
              <Flex gap="2" flexShrink={0}>
                <Button size="sm" variant={orden === "asistencia" ? "solid" : "outline"} colorPalette="brand" onClick={() => setOrden("asistencia")}>
                  <TrendingUp size={15} />
                  Más asistentes
                </Button>
                <Button size="sm" variant={orden === "nombre" ? "solid" : "outline"} colorPalette="brand" onClick={() => setOrden("nombre")}>
                  Nombre
                </Button>
              </Flex>
            </Flex>

            <Flex mt="3" gap="2" wrap="wrap">
              <Button
                size="xs"
                variant="outline"
                colorPalette="brand"
                onClick={seleccionarMasAsistentes}
                disabled={ocupado || !puedeRealizar || candidatos.isLoading || items.length < 2}
              >
                <Sparkles size={14} />
                Top 8 más asistentes
              </Button>
              <Button size="xs" variant="ghost" onClick={mezclarOrden} disabled={ocupado || seleccionados.length < 2}>
                <Shuffle size={14} />
                Mezclar orden
              </Button>
              {seleccionados.length > 0 && (
                <Button size="xs" variant="ghost" colorPalette="red" onClick={() => setSeleccionados([])} disabled={ocupado}>
                  Limpiar selección
                </Button>
              )}
            </Flex>

            <ListaCandidatos
              items={items}
              seleccionados={seleccionados}
              cargando={candidatos.isLoading}
              ocupado={ocupado}
              maximo={SORTEO_MAX_PARTICIPANTES}
              hayBusqueda={Boolean(busqueda)}
              onAgregar={agregar}
              onQuitar={quitar}
            />

            <Text fontSize="xs" color="ink.500" mt="2">
              Mostrando {items.length} de {total} {total === 1 ? "mascota activa" : "mascotas activas"} · ordenadas por{" "}
              {orden === "asistencia" ? "mayor asistencia" : "nombre"}.
            </Text>
          </Panel>
        </Flex>
      </Grid>

      <Panel flush mt="6">
        <PanelHeader
          titulo="Historial de sorteos"
          descripcion="Cada sorteo guarda el premio, el ganador y los participantes. El celular del dueño se muestra sólo si lo activás."
          acciones={
            <Button size="xs" variant={mostrarCelulares ? "solid" : "outline"} colorPalette="brand" onClick={() => setMostrarCelulares((v) => !v)}>
              {mostrarCelulares ? <EyeOff size={14} /> : <Eye size={14} />}
              {mostrarCelulares ? "Ocultar celulares" : "Mostrar celulares"}
            </Button>
          }
        />
        <Flex px={{ base: "4", md: "5" }} pt="4" maxW="md">
          <Buscador
            valor={textoHistorial}
            alCambiar={(v) => {
              setTextoHistorial(v);
              setPaginaHistorial(1);
            }}
            placeholder="Buscar por premio, ganador o dueño..."
          />
        </Flex>

        <Box mt="4">
          <DataTable
            data={historial.data?.items ?? []}
            columns={columnas}
            cargando={historial.isLoading || historial.isFetching}
            claveFila={(fila) => fila.id}
            hayBusqueda={Boolean(busquedaHistorial)}
            vacioTitulo="Todavía no se realizó ningún sorteo"
            vacioDetalle="Cuando gires la ruleta por primera vez, el resultado va a quedar guardado acá."
          />
        </Box>

        {historial.data && (
          <Box px={{ base: "4", md: "5" }} pb="4">
            <Paginacion
              pagina={historial.data.pagina}
              totalPaginas={historial.data.totalPaginas}
              total={historial.data.total}
              porPagina={SORTEOS_POR_PAGINA}
              onCambioPagina={setPaginaHistorial}
              singular="sorteo"
              plural="sorteos"
            />
          </Box>
        )}
      </Panel>

      {/* ── Modo presentación: sólo la ruleta, sin paneles laterales ────── */}
      {modoExpandido && (
        <Box
          position="fixed"
          inset="0"
          zIndex="1300"
          role="dialog"
          aria-modal="true"
          aria-label="Ruleta en pantalla completa"
          bg="ink.50"
          overflowY="auto"
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          px={{ base: "3", md: "6" }}
          py={{ base: "14", md: "8" }}
        >
          <Button
            position="fixed"
            top={{ base: "3", md: "5" }}
            right={{ base: "3", md: "5" }}
            zIndex="2"
            size="sm"
            variant="surface"
            colorPalette="gray"
            boxShadow="sm"
            onClick={() => setModoExpandido(false)}
          >
            <Minimize2 size={16} />
            Salir de pantalla completa
          </Button>

          {premio.trim() && (
            <Box textAlign="center" mb="3" maxW="900px" px="2">
              <Text
                fontSize={{ base: "xl", md: "3xl" }}
                fontWeight="extrabold"
                color="ink.900"
                lineHeight="1.15"
              >
                {premio.trim()}
              </Text>
              {descripcionPremio.trim() && (
                <Text fontSize={{ base: "sm", md: "md" }} color="ink.600" mt="1" lineClamp={2}>
                  {descripcionPremio.trim()}
                </Text>
              )}
            </Box>
          )}

          <Box w="100%" maxW="900px">
            <Ruleta
              participantes={participantes}
              premio={premio}
              resultado={resultado}
              girando={girando}
              enviando={realizar.isPending}
              puedeGirar={puedeRealizar && !ocupado && premio.trim().length > 0 && seleccionados.length >= 2}
              expandida
              onGirar={girar}
              onFinGiro={finalizarGiro}
            />
          </Box>
        </Box>
      )}

      {mostrarGanador && resultado && <Confeti />}
      <DialogoGanador abierto={mostrarGanador} resultado={resultado} onCerrar={() => setMostrarGanador(false)} />
    </Box>
  );
}