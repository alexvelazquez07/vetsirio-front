import { useSyncExternalStore } from "react";

/**
 * Preferencia de modo de color.
 *
 * Es un store externo mínimo en lugar de un contexto de React por dos motivos:
 * el modo tiene que aplicarse antes del primer render (si no, la app aparece
 * clara y salta a oscura), y cualquier componente tiene que poder leerlo sin
 * depender de un provider. Chakra resuelve `_dark` a partir de la clase `dark`
 * en <html>, que es lo único que este módulo manipula.
 *
 * La preferencia se guarda por navegador, no por cuenta: es un ajuste de la
 * persona frente a esta pantalla, igual que el plegado del sidebar.
 */

export type ModoColor = "claro" | "oscuro";

const CLAVE = "vetsirio:modo-color";
const CONSULTA_OSCURO = "(prefers-color-scheme: dark)";

function esModo(valor: unknown): valor is ModoColor {
  return valor === "claro" || valor === "oscuro";
}

function modoDelSistema(): ModoColor {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "claro";
  }

  return window.matchMedia(CONSULTA_OSCURO).matches ? "oscuro" : "claro";
}

function leerModoGuardado(): ModoColor {
  if (typeof window === "undefined") return "claro";

  try {
    const guardado = window.localStorage.getItem(CLAVE);
    return esModo(guardado) ? guardado : modoDelSistema();
  } catch {
    // localStorage puede estar bloqueado en navegación privada. El modo sigue
    // funcionando durante la sesión; sólo no se recuerda.
    return modoDelSistema();
  }
}

function aplicarModo(modo: ModoColor): void {
  if (typeof document === "undefined") return;

  const raiz = document.documentElement;
  raiz.classList.toggle("dark", modo === "oscuro");
  raiz.dataset.modo = modo;
  raiz.style.colorScheme = modo === "oscuro" ? "dark" : "light";
}

let modoActual: ModoColor = leerModoGuardado();
const oyentes = new Set<() => void>();

function emitir(): void {
  oyentes.forEach((oyente) => oyente());
}

function guardarModo(modo: ModoColor): void {
  try {
    window.localStorage.setItem(CLAVE, modo);
  } catch {
    // Sin almacenamiento, la preferencia vive hasta recargar.
  }
}

function suscribir(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/**
 * Cambia el modo y lo deja aplicado en <html>. La usan tanto el botón de la
 * barra superior como la sincronización entre pestañas.
 */
export function establecerModo(modo: ModoColor): void {
  if (modo === modoActual) return;

  modoActual = modo;
  aplicarModo(modo);
  guardarModo(modo);
  emitir();
}

export function alternarModo(): void {
  establecerModo(modoActual === "oscuro" ? "claro" : "oscuro");
}

export function useModoColor() {
  const modo = useSyncExternalStore(
    suscribir,
    () => modoActual,
    () => modoActual,
  );

  return {
    modo,
    oscuro: modo === "oscuro",
    alternar: alternarModo,
    establecer: establecerModo,
  };
}

// La aplicación inicial corre al importar el módulo, antes de que React
// monte nada: así no hay parpadeo en el primer cuadro.
aplicarModo(modoActual);

if (typeof window !== "undefined") {
  // Otra pestaña cambió la preferencia: se replica sin recargar.
  window.addEventListener("storage", (evento) => {
    if (evento.key !== CLAVE || !esModo(evento.newValue)) return;

    modoActual = evento.newValue;
    aplicarModo(modoActual);
    emitir();
  });
}
