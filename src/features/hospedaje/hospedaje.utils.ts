import { formatFecha, formatFechaCalendario, formatFechaHora } from "@/lib/formato";
import type { PacienteHospedaje } from "./hospedaje.service";

export function nombreResponsable(
  paciente: Pick<PacienteHospedaje, "cliente"> | null | undefined,
) {
  const cliente = paciente?.cliente;
  if (!cliente) return "Responsable sin registrar";
  return (
    [cliente.nombres, cliente.apellidos].filter(Boolean).join(" ") ||
    cliente.razonSocial ||
    cliente.documento ||
    "Responsable sin registrar"
  );
}

function pad(valor: number) {
  return String(valor).padStart(2, "0");
}

export function paraInputFechaHora(fecha: Date | string | null | undefined) {
  if (!fecha) return "";
  const valor = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(valor.getTime())) return "";
  return `${valor.getFullYear()}-${pad(valor.getMonth() + 1)}-${pad(valor.getDate())}T${pad(valor.getHours())}:${pad(valor.getMinutes())}`;
}

export function desdeISOFechaHora(iso: string | null | undefined) {
  return paraInputFechaHora(iso);
}

export function paraInputFecha(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

/** Fecha y hora locales para la ficha y la bitácora. */
export function fechaHora(valor: string | null | undefined) {
  return formatFechaHora(valor) || "Sin fecha";
}

/** Columnas @db.Date: se leen sin convertir de zona horaria. */
export function fechaCalendario(valor: string | null | undefined) {
  return formatFechaCalendario(valor) || "Sin fecha";
}

export function fechaDia(valor: string | null | undefined) {
  return formatFecha(valor) || "Sin fecha";
}

export function textoEstadia(dias: number) {
  return dias === 1 ? "1 día" : `${dias} días`;
}
