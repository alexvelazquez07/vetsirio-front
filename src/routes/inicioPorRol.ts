/**
 * Pantalla de inicio según el rol.
 *
 * No todos los roles trabajan desde el panel general: un peluquero pasa el día
 * en Grooming, recepción en la Agenda y farmacia en Productos. Mandarlos a
 * "Inicio" después del login les agrega un clic que hacen todas las mañanas.
 *
 * La ruta lleva el permiso que la protege. Si el rol perdió ese permiso (o el
 * rol es desconocido), se vuelve al panel general. El menú del sidebar sigue
 * siendo la fuente de verdad de qué puede ver cada rol; esto sólo decide dónde
 * aterriza.
 */

export interface DestinoInicio {
  ruta: string;
  /** Permiso que protege la ruta. Sin permiso, cualquier autenticado entra. */
  permiso?: string;
}

/**
 * Un rol nuevo que no figure acá cae en "/" sin romper nada.
 * `admin` y `veterinario` se quedan en el panel general a propósito.
 */
export const INICIO_POR_ROL: Record<string, DestinoInicio> = {
  superadmin: { ruta: "/admin", permiso: "__superadmin__" },
  admin: { ruta: "/" },
  veterinario: { ruta: "/" },
  recepcionista: { ruta: "/agenda", permiso: "citas.ver" },
  peluquero: { ruta: "/grooming", permiso: "grooming.ver" },
  farmacia: { ruta: "/productos", permiso: "productos.ver" },
};

/**
 * Resuelve a dónde mandar al usuario después de iniciar sesión.
 *
 * `puede` es opcional porque el login no devuelve los permisos del rol (sólo
 * `/auth/me` los trae). Cuando no se pasa, se confía en el reparto del seed; la
 * ruta protegida igual muestra su aviso si el permiso falta.
 */
export function rutaInicio(
  rol: string | null | undefined,
  puede?: (clave: string) => boolean,
): string {
  const destino = rol ? INICIO_POR_ROL[rol] : undefined;

  if (!destino) return "/";

  if (destino.permiso && puede && !puede(destino.permiso)) {
    return "/";
  }

  return destino.ruta;
}
