import type { EstadoSugerencia, TipoSugerencia } from "./sugerencias.service";

/**
 * Etiquetas y colores compartidos por la pantalla del usuario y la bandeja del
 * SuperAdmin. Si se agrega un tipo o un estado, se cambia una sola vez.
 */
export const TIPO_META: Record<
  TipoSugerencia,
  { etiqueta: string; color: string }
> = {
  sugerencia: { etiqueta: "Sugerencia", color: "brand" },
  mejora: { etiqueta: "Mejora", color: "purple" },
  problema: { etiqueta: "Problema", color: "red" },
  otro: { etiqueta: "Otro", color: "gray" },
};

export const ESTADO_META: Record<
  EstadoSugerencia,
  { etiqueta: string; color: string }
> = {
  nueva: { etiqueta: "Nueva", color: "orange" },
  leida: { etiqueta: "Leída", color: "blue" },
  respondida: { etiqueta: "Respondida", color: "green" },
  archivada: { etiqueta: "Archivada", color: "gray" },
};

export const TIPOS: { valor: TipoSugerencia; etiqueta: string }[] = [
  { valor: "sugerencia", etiqueta: "Sugerencia" },
  { valor: "mejora", etiqueta: "Mejora" },
  { valor: "problema", etiqueta: "Problema" },
  { valor: "otro", etiqueta: "Otro" },
];

export const ESTADOS_FILTRO: {
  valor: EstadoSugerencia | "todas";
  etiqueta: string;
}[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "nueva", etiqueta: "Nuevas" },
  { valor: "leida", etiqueta: "Leídas" },
  { valor: "respondida", etiqueta: "Respondidas" },
  { valor: "archivada", etiqueta: "Archivadas" },
];
