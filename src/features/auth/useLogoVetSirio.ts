import logoFondoBlanco from "@/assets/img/02_VetSirio_logo_fondo_blanco.png";
import logoTransparente from "@/assets/img/06_logo_pantalla_login_transparente.png";
import { useModoColor } from "@/theme/color-mode";

/**
 * Logo de VetSirio según el modo de color.
 *
 * El PNG original (`02_..._fondo_blanco`) trae el fondo blanco, así que sólo
 * se puede usar sobre una tarjeta clara. En modo oscuro se cambia por la
 * versión transparente (`06_..._transparente`), pensada para fondos oscuros,
 * y así no aparece un rectángulo blanco sobre el grafito.
 *
 * El panel lateral del login no lo usa: ese panel es oscuro en los dos modos
 * y siempre muestra la versión transparente.
 */
export function useLogoVetSirio(): string {
  const { oscuro } = useModoColor();
  return oscuro ? logoTransparente : logoFondoBlanco;
}
