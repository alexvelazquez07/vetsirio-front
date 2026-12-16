import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Input,
  NativeSelect,
  Stack,
  Text,
  Textarea,
  chakra,
} from "@chakra-ui/react";
import { Boxes, Plus, Search, Sparkles, Stethoscope, Trash2 } from "lucide-react";
import { useState } from "react";

import { useBusquedaDiferida } from "@/components/data/Paginacion";
import { MoneyInput } from "@/components/fields/MoneyInput";
import { Alert } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { formatCantidad, formatMoneda } from "@/lib/formato";
import type { Producto, Servicio } from "@/types/dominio";
import {
  useBuscarProductosPromocion,
  useBuscarServiciosPromocion,
  type Promocion,
  type PromocionPayload,
} from "./promociones.service";

/* ──────────────────────────────── Tipos y datos ──────────────────────────────── */

const MAX_DESCRIPCION = 1000;

export interface PromocionFormValues {
  codigo: string;
  nombre: string;
  descripcion: string;
  precio: string;
  porcentajeIva: string;
  vigenteDesde: string;
  vigenteHasta: string;
  activo: boolean;
}

interface ItemFormulario {
  key: string;
  producto: Producto | null;
  servicio: Servicio | null;
  descripcion: string;
  cantidad: string;
}

type Errores = Partial<Record<keyof PromocionFormValues, string>>;

const ID = {
  codigo: "promocion-codigo",
  nombre: "promocion-nombre",
  descripcion: "promocion-descripcion",
  precio: "promocion-precio",
  porcentajeIva: "promocion-iva",
  vigenteDesde: "promocion-vigente-desde",
  vigenteHasta: "promocion-vigente-hasta",
} as const;

const ORDEN_CAMPOS: (keyof Errores & keyof typeof ID)[] = [
  "codigo",
  "nombre",
  "precio",
  "vigenteDesde",
  "vigenteHasta",
];

function hoyCalendario(): string {
  const ahora = new Date();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${ahora.getFullYear()}-${mes}-${dia}`;
}

function soloFecha(valor?: string | null): string {
  return valor ? valor.slice(0, 10) : "";
}

function valoresDesdePromocion(
  promocion?: Promocion | null,
): PromocionFormValues {
  return {
    codigo: promocion?.codigo ?? "",
    nombre: promocion?.nombre ?? "",
    descripcion: promocion?.descripcion ?? "",
    precio: promocion ? String(Number(promocion.precio) || "") : "",
    porcentajeIva: String(promocion?.porcentajeIva ?? 10),
    vigenteDesde: soloFecha(promocion?.vigenteDesde) || hoyCalendario(),
    vigenteHasta: soloFecha(promocion?.vigenteHasta),
    activo: promocion?.activo ?? true,
  };
}

function itemsDesdePromocion(promocion?: Promocion | null): ItemFormulario[] {
  if (!promocion) return [];

  return promocion.items.map((item) => ({
    key: `item-${item.id}`,
    producto: item.producto
      ? ({
          id: item.producto.id,
          codigo: item.producto.codigo,
          nombre: item.producto.nombre,
          unidadMedida: item.producto.unidadMedida,
          stockActual: item.producto.stockActual,
          porcentajeIva: 10,
          requiereLote: false,
          requiereVencimiento: false,
          esMedicamento: false,
          esControlado: false,
          requiereReceta: false,
          precioVenta: 0,
          precioCosto: 0,
          stockMinimo: 0,
          activo: item.producto.activo,
        } as Producto)
      : null,
    servicio: item.servicio
      ? ({
          id: item.servicio.id,
          codigo: item.servicio.codigo,
          nombre: item.servicio.nombre,
          descripcion: null,
          precio: item.servicio.precio,
          duracionMin: 0,
          requiereVeterinario: false,
          consumeInsumos: false,
          precioPersonalizado: true,
          activo: item.servicio.activo,
        } as Servicio)
      : null,
    descripcion: item.descripcion ?? "",
    cantidad: String(Number(item.cantidad) || 1),
  }));
}

function aNumero(valor: string): number {
  const numero = Number(valor.replace(",", "."));
  return Number.isFinite(numero) ? numero : 0;
}

function nombreItem(item: ItemFormulario): string {
  return (
    item.producto?.nombre ??
    item.servicio?.nombre ??
    item.descripcion ??
    "componente"
  );
}

/* ─────────────────────────────────── Campos ─────────────────────────────────── */

function Campo({
  id,
  etiqueta,
  requerido,
  error,
  ayuda,
  children,
}: {
  id?: string;
  etiqueta: string;
  requerido?: boolean;
  error?: string;
  ayuda?: string;
  children: React.ReactNode;
}) {
  return (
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
  );
}

/* ───────────────────────────── Alta de componentes ───────────────────────────── */

type TipoComponente = "producto" | "servicio" | "libre";

/**
 * Selector de componentes.
 *
 * Vive separado del formulario para que cada búsqueda tenga sus propios hooks y
 * no se disparen consultas por cada fila ya cargada.
 */
function AgregarComponente({
  onAgregar,
}: {
  onAgregar: (item: ItemFormulario) => void;
}) {
  const [tipo, setTipo] = useState<TipoComponente>("producto");
  const [libre, setLibre] = useState("");
  const { texto, setTexto, busqueda } = useBusquedaDiferida("", 200);

  const productos = useBuscarProductosPromocion(
    busqueda,
    tipo === "producto" && busqueda.trim().length > 1,
  );
  const servicios = useBuscarServiciosPromocion(
    busqueda,
    tipo === "servicio",
  );

  function agregarProducto(producto: Producto) {
    onAgregar({
      key: crypto.randomUUID(),
      producto,
      servicio: null,
      descripcion: "",
      cantidad: "1",
    });
    setTexto("");
  }

  function agregarServicio(servicio: Servicio) {
    onAgregar({
      key: crypto.randomUUID(),
      producto: null,
      servicio,
      descripcion: "",
      cantidad: "1",
    });
    setTexto("");
  }

  function agregarLibre() {
    const descripcion = libre.trim();
    if (!descripcion) return;
    onAgregar({
      key: crypto.randomUUID(),
      producto: null,
      servicio: null,
      descripcion,
      cantidad: "1",
    });
    setLibre("");
  }

  const lista =
    tipo === "producto" ? (productos.data?.items ?? []) : (servicios.data?.items ?? []);

  return (
    <Box borderWidth="1px" borderColor="ink.200" borderRadius="md" p="3" bg="ink.50">
      <Flex gap="2" align="center" wrap="wrap" mb="2">
        <NativeSelect.Root size="sm" w={{ base: "full", sm: "11rem" }}>
          <NativeSelect.Field
            value={tipo}
            onChange={(evento) => {
              setTipo(evento.target.value as TipoComponente);
              setTexto("");
            }}
            aria-label="Tipo de componente"
            bg="surface"
          >
            <option value="producto">Producto</option>
            <option value="servicio">Servicio</option>
            <option value="libre">Ítem libre</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>

        {tipo === "libre" ? (
          <Flex gap="2" flex="1" minW={{ base: "full", sm: "12rem" }}>
            <Input
              size="sm"
              value={libre}
              onChange={(evento) => setLibre(evento.target.value)}
              onKeyDown={(evento) => {
                if (evento.key === "Enter") {
                  evento.preventDefault();
                  agregarLibre();
                }
              }}
              placeholder="Ej.: Baño de cortesía"
              bg="surface"
              maxLength={255}
            />
            <Button size="sm" variant="subtle" colorPalette="brand" onClick={agregarLibre}>
              <Plus size={14} /> Agregar
            </Button>
          </Flex>
        ) : (
          <Box position="relative" flex="1" minW={{ base: "full", sm: "12rem" }}>
            <chakra.input
              value={texto}
              onChange={(evento: React.ChangeEvent<HTMLInputElement>) =>
                setTexto(evento.target.value)
              }
              placeholder={
                tipo === "producto"
                  ? "Buscar producto por nombre o código…"
                  : "Buscar servicio por nombre…"
              }
              h="9"
              w="full"
              ps="8"
              bg="surface"
              borderWidth="1px"
              borderColor="ink.200"
              borderRadius="md"
              fontSize="sm"
            />
            <Box
              position="absolute"
              left="2.5"
              top="50%"
              transform="translateY(-50%)"
              color="ink.400"
              pointerEvents="none"
            >
              <Search size={14} />
            </Box>
          </Box>
        )}
      </Flex>

      {tipo !== "libre" && texto.trim().length > 1 && (
        <Stack gap="0.5" maxH="11rem" overflowY="auto">
          {lista.length === 0 ? (
            <Text fontSize="xs" color="ink.500" px="2" py="1.5">
              Sin coincidencias.
            </Text>
          ) : (
            lista.map((elemento) => {
              const esProducto = tipo === "producto";
              const nombre = elemento.nombre;
              const detalle = esProducto
                ? (elemento as Producto).codigo
                : ((elemento as Servicio).codigo ?? "Servicio");

              return (
                <chakra.button
                  key={`${tipo}-${elemento.id}`}
                  type="button"
                  onClick={() =>
                    esProducto
                      ? agregarProducto(elemento as Producto)
                      : agregarServicio(elemento as Servicio)
                  }
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  gap="2"
                  w="full"
                  textAlign="left"
                  px="2"
                  py="1.5"
                  borderRadius="sm"
                  _hover={{ bg: "brand.subtle" }}
                >
                  <Flex align="center" gap="2" minW="0">
                    {esProducto ? <Boxes size={13} /> : <Stethoscope size={13} />}
                    <Text fontSize="sm" color="ink.900" truncate>
                      {nombre}
                    </Text>
                    <Text fontSize="2xs" color="ink.500" fontFamily="mono" truncate>
                      {detalle}
                    </Text>
                  </Flex>
                  {esProducto && (
                    <Text fontSize="2xs" color="ink.500" flexShrink={0}>
                      Stock {formatCantidad((elemento as Producto).stockActual)}
                    </Text>
                  )}
                </chakra.button>
              );
            })
          )}
        </Stack>
      )}
    </Box>
  );
}

/* ─────────────────────────────────── Formulario ─────────────────────────────────── */

export function PromocionForm({
  promocion,
  onGuardar,
  errorGeneral,
  erroresServidor,
  detallesServidor,
}: {
  promocion?: Promocion | null;
  onGuardar: (datos: PromocionPayload) => void;
  errorGeneral?: string | null;
  erroresServidor?: Partial<Record<string, string | undefined>>;
  detallesServidor?: string[];
}) {
  const [valores, setValores] = useState<PromocionFormValues>(() =>
    valoresDesdePromocion(promocion),
  );
  const [items, setItems] = useState<ItemFormulario[]>(() =>
    itemsDesdePromocion(promocion),
  );
  const [errores, setErrores] = useState<Errores>({});
  const [errorItems, setErrorItems] = useState<string | null>(null);

  function cambiar<K extends keyof PromocionFormValues>(
    campo: K,
    nuevo: PromocionFormValues[K],
  ) {
    setValores((previo) => ({ ...previo, [campo]: nuevo }));
    setErrores((previo) => ({ ...previo, [campo]: undefined }));
  }

  function agregarItem(item: ItemFormulario) {
    setItems((previos) => {
      const existente = previos.find(
        (actual) =>
          (item.producto && actual.producto?.id === item.producto.id) ||
          (item.servicio && actual.servicio?.id === item.servicio.id),
      );
      if (existente) {
        return previos.map((actual) =>
          actual.key === existente.key
            ? {
                ...actual,
                cantidad: String(aNumero(actual.cantidad) + aNumero(item.cantidad)),
              }
            : actual,
        );
      }
      return [...previos, item];
    });
    setErrorItems(null);
  }

  function cambiarItem(key: string, cambios: Partial<ItemFormulario>) {
    setItems((previos) =>
      previos.map((item) => (item.key === key ? { ...item, ...cambios } : item)),
    );
    setErrorItems(null);
  }

  function quitarItem(key: string) {
    setItems((previos) => previos.filter((item) => item.key !== key));
  }

  function validar(): Errores {
    const nuevos: Errores = {};
    const codigo = valores.codigo.trim().toUpperCase();

    if (!codigo) {
      nuevos.codigo = "Indicá el código o SKU de la promoción.";
    } else if (codigo.length < 2) {
      nuevos.codigo = "El código debe tener al menos 2 caracteres.";
    } else if (!/^[A-Z0-9._-]+$/.test(codigo)) {
      nuevos.codigo = "Sólo letras, números, punto, guion y guion bajo.";
    }

    if (valores.nombre.trim().length < 2) {
      nuevos.nombre = "Indicá un nombre de al menos 2 caracteres.";
    }
    if (aNumero(valores.precio) <= 0) {
      nuevos.precio = "Indicá un precio de venta mayor a cero.";
    }
    if (!valores.vigenteDesde) {
      nuevos.vigenteDesde = "Indicá desde cuándo se puede vender.";
    }
    if (
      valores.vigenteDesde &&
      valores.vigenteHasta &&
      valores.vigenteHasta < valores.vigenteDesde
    ) {
      nuevos.vigenteHasta = "No puede terminar antes de empezar.";
    }

    setErrores(nuevos);

    if (!items.length) {
      setErrorItems("Agregá al menos un producto, servicio o ítem libre.");
    } else if (items.some((item) => aNumero(item.cantidad) <= 0)) {
      setErrorItems("Todas las cantidades deben ser mayores a cero.");
    } else {
      setErrorItems(null);
    }

    return nuevos;
  }

  function enviar(evento: React.FormEvent) {
    evento.preventDefault();
    const nuevos = validar();
    const primero = ORDEN_CAMPOS.find((campo) => nuevos[campo]);
    if (primero) {
      document.getElementById(ID[primero])?.focus();
      return;
    }
    if (!items.length || items.some((item) => aNumero(item.cantidad) <= 0)) {
      return;
    }

    onGuardar({
      codigo: valores.codigo.trim().toUpperCase(),
      nombre: valores.nombre.trim(),
      ...(valores.descripcion.trim()
        ? { descripcion: valores.descripcion.trim() }
        : {}),
      precio: aNumero(valores.precio),
      porcentajeIva: Number(valores.porcentajeIva),
      vigenteDesde: valores.vigenteDesde,
      ...(valores.vigenteHasta ? { vigenteHasta: valores.vigenteHasta } : {}),
      activo: valores.activo,
      items: items.map((item) => ({
        ...(item.producto ? { productoId: item.producto.id } : {}),
        ...(item.servicio ? { servicioId: item.servicio.id } : {}),
        ...(!item.producto && !item.servicio
          ? { descripcion: item.descripcion.trim() }
          : {}),
        cantidad: aNumero(item.cantidad),
      })),
    });
  }

  const error = (campo: keyof PromocionFormValues) =>
    campo in errores ? errores[campo] : erroresServidor?.[campo];

  return (
    <chakra.form id="promocion-form" onSubmit={enviar} noValidate>
      <Stack gap="5">
        {errorGeneral && (
          <Alert status="error" title="No se pudo guardar la promoción">
            {errorGeneral}
          </Alert>
        )}
        {detallesServidor?.length ? (
          <Alert status="warning" title="Revisá estos datos">
            <Stack gap="1">
              {detallesServidor.map((detalle) => (
                <Text key={detalle} fontSize="xs">
                  {detalle}
                </Text>
              ))}
            </Stack>
          </Alert>
        ) : null}

        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
          <Campo
            id={ID.codigo}
            etiqueta="Código / SKU"
            requerido
            error={error("codigo")}
            ayuda="Único en la veterinaria. Se usa para escanearlo en Ventas."
          >
            <Input
              id={ID.codigo}
              value={valores.codigo}
              onChange={(evento) =>
                cambiar("codigo", evento.target.value.toUpperCase())
              }
              placeholder="Ej.: COMBO-GATO-01"
              fontFamily="mono"
              autoComplete="off"
              maxLength={50}
            />
          </Campo>

          <Campo
            id={ID.nombre}
            etiqueta="Nombre"
            requerido
            error={error("nombre")}
          >
            <Input
              id={ID.nombre}
              value={valores.nombre}
              onChange={(evento) => cambiar("nombre", evento.target.value)}
              placeholder="Ej.: Combo antipulgas + baño"
              maxLength={200}
            />
          </Campo>
        </Grid>

        <Campo
          id={ID.descripcion}
          etiqueta="Descripción"
          error={error("descripcion")}
          ayuda={`${valores.descripcion.length} / ${MAX_DESCRIPCION} caracteres`}
        >
          <Textarea
            id={ID.descripcion}
            value={valores.descripcion}
            onChange={(evento) => cambiar("descripcion", evento.target.value)}
            placeholder="Qué incluye la promoción, condiciones o vigencia."
            rows={2}
            maxLength={MAX_DESCRIPCION}
          />
        </Campo>

        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr 1fr" }} gap="4" alignItems="start">
          <Campo id={ID.precio} etiqueta="Precio de venta" requerido error={error("precio")}>
            <MoneyInput
              id={ID.precio}
              value={valores.precio === "" ? null : aNumero(valores.precio)}
              onChange={(valor) =>
                cambiar("precio", valor === null ? "" : String(valor))
              }
              placeholder="0"
            />
          </Campo>

          <Campo id={ID.porcentajeIva} etiqueta="IVA">
            <NativeSelect.Root>
              <NativeSelect.Field
                id={ID.porcentajeIva}
                value={valores.porcentajeIva}
                onChange={(evento) => cambiar("porcentajeIva", evento.target.value)}
              >
                <option value="10">10 %</option>
                <option value="5">5 %</option>
                <option value="0">Exento</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Campo>

          <Campo etiqueta="Estado">
            <Flex align="center" gap="2" h="10">
              <Switch
                checked={valores.activo}
                onCheckedChange={(detalle) => cambiar("activo", detalle.checked)}
                colorPalette="success"
                aria-label="Promoción activa"
              />
              <Text fontSize="sm" color="ink.700">
                {valores.activo ? "Disponible para vender" : "Desactivada"}
              </Text>
            </Flex>
          </Campo>
        </Grid>

        <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap="4">
          <Campo
            id={ID.vigenteDesde}
            etiqueta="Vigente desde"
            requerido
            error={error("vigenteDesde")}
          >
            <Input
              id={ID.vigenteDesde}
              type="date"
              value={valores.vigenteDesde}
              onChange={(evento) => cambiar("vigenteDesde", evento.target.value)}
            />
          </Campo>

          <Campo
            id={ID.vigenteHasta}
            etiqueta="Vigente hasta"
            error={error("vigenteHasta")}
            ayuda="Opcional. Sin fecha, no vence."
          >
            <Input
              id={ID.vigenteHasta}
              type="date"
              value={valores.vigenteHasta}
              min={valores.vigenteDesde || undefined}
              onChange={(evento) => cambiar("vigenteHasta", evento.target.value)}
            />
          </Campo>
        </Grid>

        <Box>
          <Flex align="center" justify="space-between" gap="2" mb="2">
            <Flex align="center" gap="2">
              <Sparkles size={15} />
              <Text fontSize="sm" fontWeight="semibold" color="ink.900">
                Componentes
              </Text>
              <Badge colorPalette="brand" variant="subtle" size="sm">
                {items.length}
              </Badge>
            </Flex>
            <Text fontSize="2xs" color="ink.500">
              Las cantidades son por cada combo vendido.
            </Text>
          </Flex>

          {errorItems && (
            <Text fontSize="xs" color="danger.fg" fontWeight="medium" mb="2" role="alert">
              {errorItems}
            </Text>
          )}

          <Stack gap="2" mb="3">
            {items.length === 0 ? (
              <Text fontSize="sm" color="ink.500">
                Todavía no cargaste componentes.
              </Text>
            ) : (
              items.map((item) => (
                <Flex
                  key={item.key}
                  align="center"
                  gap="3"
                  px="3"
                  py="2"
                  borderWidth="1px"
                  borderColor="ink.200"
                  borderRadius="md"
                  bg="surface"
                  wrap={{ base: "wrap", sm: "nowrap" }}
                >
                  <Flex align="center" gap="2" flex="1" minW="0">
                    {item.producto ? (
                      <Boxes size={14} />
                    ) : item.servicio ? (
                      <Stethoscope size={14} />
                    ) : (
                      <Sparkles size={14} />
                    )}
                    <Box minW="0">
                      <Text fontSize="sm" fontWeight="medium" color="ink.900" truncate>
                        {nombreItem(item)}
                      </Text>
                      <Text fontSize="2xs" color="ink.500" fontFamily="mono" truncate>
                        {item.producto?.codigo ??
                          item.servicio?.codigo ??
                          (item.producto ? "Producto" : item.servicio ? "Servicio" : "Ítem libre")}
                      </Text>
                    </Box>
                    <Badge
                      colorPalette={
                        item.producto ? "brand" : item.servicio ? "teal" : "gray"
                      }
                      variant="subtle"
                      size="xs"
                      flexShrink={0}
                    >
                      {item.producto ? "Stock" : item.servicio ? "Servicio" : "Libre"}
                    </Badge>
                  </Flex>

                  <Flex align="center" gap="1" flexShrink={0}>
                    <Text fontSize="2xs" color="ink.500">
                      Cant.
                    </Text>
                    <Input
                      size="xs"
                      type="number"
                      min="0.0001"
                      step="0.0001"
                      w="5.5rem"
                      value={item.cantidad}
                      onChange={(evento) =>
                        cambiarItem(item.key, { cantidad: evento.target.value })
                      }
                      aria-label={`Cantidad de ${nombreItem(item)}`}
                    />
                  </Flex>

                  <Text fontSize="2xs" color="ink.500" flexShrink={0}>
                    {item.producto
                      ? `Stock ${formatCantidad(item.producto.stockActual)}`
                      : item.servicio
                        ? formatMoneda(item.servicio.precio)
                        : ""}
                  </Text>

                  <Button
                    type="button"
                    size="2xs"
                    variant="ghost"
                    colorPalette="red"
                    aria-label={`Quitar ${nombreItem(item)}`}
                    onClick={() => quitarItem(item.key)}
                  >
                    <Trash2 size={13} />
                  </Button>
                </Flex>
              ))
            )}
          </Stack>

          <AgregarComponente onAgregar={agregarItem} />
        </Box>
      </Stack>
    </chakra.form>
  );
}
