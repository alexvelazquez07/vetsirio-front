import { useEffect } from "react";

/**
 * Mantiene sincronizado el alto visible real con dos variables CSS.
 *
 * En móvil y tablet, `100dvh` mide la ventana completa aunque el teclado en
 * pantalla esté abierto. Un diálogo con esa altura deja el pie y los botones
 * debajo del teclado. `window.visualViewport` sí informa el área que la persona
 * ve: este hook la copia a `--vetsirio-vh` (alto) y `--vetsirio-vt` (desplazamiento
 * superior), y los estilos la usan con `var(--vetsirio-vh, 100dvh)`.
 *
 * Se agrupan los eventos en un `requestAnimationFrame` porque iOS dispara
 * `resize` y `scroll` varias veces por cuadro al abrir el teclado; escribir la
 * variable en cada evento fuerza un recálculo de estilos innecesario.
 */
export function useAltoVisible() {
  useEffect(() => {
    const ventana = window.visualViewport;
    const raiz = document.documentElement;

    if (!ventana) return;

    let cuadro = 0;

    const aplicar = () => {
      cuadro = 0;
      raiz.style.setProperty("--vetsirio-vh", `${ventana.height}px`);
      raiz.style.setProperty("--vetsirio-vt", `${ventana.offsetTop}px`);
    };

    const programar = () => {
      if (cuadro) return;
      cuadro = window.requestAnimationFrame(aplicar);
    };

    aplicar();
    ventana.addEventListener("resize", programar);
    ventana.addEventListener("scroll", programar);
    window.addEventListener("orientationchange", programar);

    return () => {
      if (cuadro) window.cancelAnimationFrame(cuadro);
      ventana.removeEventListener("resize", programar);
      ventana.removeEventListener("scroll", programar);
      window.removeEventListener("orientationchange", programar);
      raiz.style.removeProperty("--vetsirio-vh");
      raiz.style.removeProperty("--vetsirio-vt");
    };
  }, []);
}
