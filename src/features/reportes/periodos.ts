import { formatFechaCalendario } from "@/lib/formato";

/**
 * Períodos predefinidos de los reportes.
 *
 * El backend trabaja con fechas calendario `YYYY-MM-DD` en America/Asuncion y
 * devuelve el rango resuelto. Acá sólo se arma el rango que el usuario elige;
 * la validación final (formato, orden y máximo de 3 años) la hace el servidor.
 *
 * Toda la aritmética se hace en UTC sobre la fecha calendario, nunca sobre el
 * instante local: si se sumara con `new Date()` del navegador, un equipo en otra
 * zona horaria podría calcular "hoy" como el día anterior.
 */

export type PeriodoPreset =
  | "hoy"
  | "ayer"
  | "ultimos7"
  | "ultimos30"
  | "mes"
  | "mesAnterior"
  | "anio"
  | "personalizado";

export interface RangoPeriodo {
  desde: string;
  hasta: string;
}

export const PRESETS_PERIODO: { valor: PeriodoPreset; etiqueta: string }[] = [
  { valor: "hoy", etiqueta: "Hoy" },
  { valor: "ayer", etiqueta: "Ayer" },
  { valor: "ultimos7", etiqueta: "Últimos 7 días" },
  { valor: "ultimos30", etiqueta: "Últimos 30 días" },
  { valor: "mes", etiqueta: "Este mes" },
  { valor: "mesAnterior", etiqueta: "Mes anterior" },
  { valor: "anio", etiqueta: "Año en curso" },
  { valor: "personalizado", etiqueta: "Personalizado" },
];

const FORMATO_FECHA = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Asuncion",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const MS_POR_DIA = 86_400_000;

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, "0");
}

/** Fecha de hoy en la zona de la veterinaria. */
export function hoyCalendario(referencia: Date = new Date()): string {
  const partes = FORMATO_FECHA.formatToParts(referencia);
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";

  return `${valor("year")}-${valor("month")}-${valor("day")}`;
}

/** Suma días calendario a una fecha `YYYY-MM-DD`. */
export function sumarDias(iso: string, dias: number): string {
  const [anio, mes, dia] = iso.split("-").map(Number);
  const base = new Date(Date.UTC(anio, mes - 1, dia, 12));
  base.setUTCDate(base.getUTCDate() + dias);

  return `${base.getUTCFullYear()}-${dosDigitos(
    base.getUTCMonth() + 1,
  )}-${dosDigitos(base.getUTCDate())}`;
}

function ultimoDiaDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0, 12)).getUTCDate();
}

function mesDe(iso: string): RangoPeriodo {
  const [anio, mes] = iso.split("-").map(Number);

  return {
    desde: `${anio}-${dosDigitos(mes)}-01`,
    hasta: `${anio}-${dosDigitos(mes)}-${dosDigitos(
      ultimoDiaDelMes(anio, mes),
    )}`,
  };
}

/**
 * Resuelve el rango de un preset.
 *
 * "Últimos 7 días" incluye hoy y los seis anteriores: son siete días con
 * movimiento posible, no ocho. "Año en curso" arranca el 1 de enero y cierra
 * hoy, porque un rango que llega a diciembre llena la serie de meses futuros en
 * cero.
 */
export function rangoDePeriodo(
  preset: Exclude<PeriodoPreset, "personalizado">,
  referencia: Date = new Date(),
): RangoPeriodo {
  const hoy = hoyCalendario(referencia);

  switch (preset) {
    case "hoy":
      return { desde: hoy, hasta: hoy };
    case "ayer": {
      const ayer = sumarDias(hoy, -1);
      return { desde: ayer, hasta: ayer };
    }
    case "ultimos7":
      return { desde: sumarDias(hoy, -6), hasta: hoy };
    case "ultimos30":
      return { desde: sumarDias(hoy, -29), hasta: hoy };
    case "mes":
      return mesDe(hoy);
    case "mesAnterior": {
      const [anio, mes] = hoy.split("-").map(Number);
      const anterior = mes === 1 ? `${anio - 1}-12-01` : `${anio}-${dosDigitos(mes - 1)}-01`;
      return mesDe(anterior);
    }
    case "anio":
      return { desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy };
  }
}

/** Cantidad de días calendario del rango, contando ambos extremos. */
export function diasEntre(desde: string, hasta: string): number {
  if (!desde || !hasta) return 0;

  const inicio = Date.parse(`${desde}T00:00:00.000Z`);
  const fin = Date.parse(`${hasta}T00:00:00.000Z`);

  if (!Number.isFinite(inicio) || !Number.isFinite(fin)) return 0;

  return Math.max(0, Math.round((fin - inicio) / MS_POR_DIA) + 1);
}

/** Texto legible del rango: "01/11/2026 – 29/11/2026". */
export function etiquetaRango(desde: string, hasta: string): string {
  if (!desde && !hasta) return "Sin período";
  if (desde === hasta) return formatFechaCalendario(desde);

  return `${formatFechaCalendario(desde)} – ${formatFechaCalendario(hasta)}`;
}
